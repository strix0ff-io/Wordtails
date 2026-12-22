// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import fs from 'node:fs'
import path from 'node:path'
import { differByPrefix, type Hints } from '../shared/check.ts'
import { editDistance, foldAccents, graphemes, normalize, slip } from '../shared/text.ts'
import { log } from './config.ts'

// Word lists prepared by scripts/fetch-data.ts. They answer three questions: is this a real word,
// is it a form of that other word, and which word was probably meant.

/**
 * One language. The text of the file stays as it is, outside the JavaScript heap, with number
 * tables next to it: a quarter of a million separate strings took ten times the memory, and
 * cleaning up after them stopped the server for a fifth of a second at a time.
 */
interface List {
  lemmas: boolean
  n: number
  data: Buffer
  /** Where the line of each word starts; one more entry marks the end. */
  start: Uint32Array
  /** Bytes of the word itself, in front of its dictionary forms. */
  size: Uint16Array
  /** Letters and length of the word without accents, to skip most of the list at a glance. */
  masks: Uint32Array
  lengths: Uint8Array
  /** Hash table of words: number of the line plus one, 0 for an empty place. */
  table: Int32Array
  /** For every dictionary form the lines that name it, as chains. */
  heads: Int32Array
  pairLine: Int32Array
  pairNext: Int32Array
}
const wordAt = (l: List, i: number): string => l.data.toString('utf8', l.start[i]!, l.start[i]! + l.size[i]!)
/** " bank = " style: dictionary forms with a space on both sides, or an empty string. */
const basesAt = (l: List, i: number): string => { const from = l.start[i]! + l.size[i]!; const to = l.start[i + 1]! - 1; return to > from ? l.data.toString('utf8', from, to) + ' ' : '' }
const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h ^ (h >>> 15)) >>> 0 }
function find(l: List, word: string): number {
  const mask = l.table.length - 1
  for (let at = hash(word) & mask; ; at = (at + 1) & mask) {
    const i = l.table[at]! - 1
    if (i < 0 || wordAt(l, i) === word) return i
  }
}
/** Lines whose word is a form of `base`. */
function formsOf(l: List, base: string): number[] {
  const out: number[] = []
  const key = ` ${base} `
  for (let p = l.heads[hash(base) & (l.heads.length - 1)]!; p; p = l.pairNext[p]!) if (basesAt(l, l.pairLine[p]!).includes(key)) out.push(l.pairLine[p]!)
  return out.reverse()
}

/**
 * "وكتابه" is "and his book": Arabic writes small words together with their neighbours. No list
 * holds all of these, so the parts are taken off until a word is left that it knows.
 */
const BEFORE = [/^(?=.)/u, /^[وف](?=.{2,})/u, /^ال(?=.{2,})/u, /^[بلكس](?=.{2,})/u, /^(?:لل|[بك]ال)(?=.{2,})/u, /^[وف](?:لل|[بك]?ال|[بلكس])(?=.{2,})/u]
const AFTER = /(?<=.{2,})(?:هما|كما|هم|هن|كم|نا|ني|ها|ه|ك|ي)$/u
function lineOf(l: List, word: string, lang: string): number {
  const i = find(l, word)
  if (i >= 0 || lang !== 'ar') return i
  for (const re of BEFORE) {
    const front = word.replace(re, '')
    const stem = front.replace(AFTER, '')
    // "مدرستنا" is "our school": the ta marbuta opens in front of an ending.
    for (const w of [front, stem, stem.replace(/ت$/, 'ة')]) { const k = w === word ? -1 : find(l, w); if (k >= 0) return k }
  }
  return -1
}

/** Nothing to fold in these. */
const PLAIN = /^[a-zа-я]+$/
const fold = (w: string) => (PLAIN.test(w) ? w : foldAccents(w))
const maskOf = (w: string) => { let m = 0; for (const c of w) m |= 1 << (c.codePointAt(0)! & 31); return m >>> 0 }
const bits = (x: number) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24 }

/** Whether two words are at most `max` slips apart. Runs over whole lists, so it works on plain strings. */
function close(a: string, b: string, max: number): boolean {
  let start = 0
  let x = a.length
  let y = b.length
  while (start < x && start < y && a.charCodeAt(start) === b.charCodeAt(start)) start++
  while (x > start && y > start && a.charCodeAt(x - 1) === b.charCodeAt(y - 1)) { x--; y-- }
  const rest = Math.max(x, y) - start
  if (rest <= max) return true
  // What is left has to be short: two slips can still be far apart, as in "recieve a lettre".
  return Math.abs(x - y) <= max && editDistance([...a.slice(start, x)], [...b.slice(start, y)]) <= max
}

/** Goes through the file and pauses every few thousand lines. */
function* parse(data: Buffer): Generator<void, List, void> {
  const head = data.indexOf(10)
  if (data[data.length - 1] !== 10) data = Buffer.concat([data, Buffer.from('\n')])
  let n = 0
  let pairs = 1
  for (let i = head + 1; i < data.length; i++) { if (data[i] === 10) n++; else if (data[i] === 32) pairs++; if (i % 2_000_000 === 0) yield }
  const places = 2 ** Math.ceil(Math.log2(n * 1.6 + 8))
  const l: List = {
    lemmas: data.toString('utf8', 0, head) === '#lemmas', n, data, start: new Uint32Array(n + 1), size: new Uint16Array(n), masks: new Uint32Array(n), lengths: new Uint8Array(n),
    table: new Int32Array(places), heads: new Int32Array(places), pairLine: new Int32Array(pairs), pairNext: new Int32Array(pairs),
  }
  let at = head + 1
  let pair = 1
  for (let i = 0; i < n; i++) {
    const end = data.indexOf(10, at)
    const space = data.indexOf(32, at)
    const stop = space < 0 || space > end ? end : space
    l.start[i] = at
    l.size[i] = stop - at
    const w = data.toString('utf8', at, stop)
    let place = hash(w) & (places - 1)
    while (l.table[place]) place = (place + 1) & (places - 1)
    l.table[place] = i + 1
    if (stop < end) for (const b of data.toString('utf8', stop + 1, end).split(' ')) {
      if (b === '=' || !b) continue
      const h = hash(b) & (places - 1)
      l.pairLine[pair] = i
      l.pairNext[pair] = l.heads[h]!
      l.heads[h] = pair++
    }
    const f = fold(w)
    l.masks[i] = maskOf(f)
    l.lengths[i] = f.length
    at = end + 1
    if (i % 3000 === 2999) yield
  }
  l.start[n] = at
  return l
}

const MAX_LOADED = 12
const MAX_FORMS = 60

export class Lexicon {
  private dir: string
  private lists = new Map<string, List | null>()
  private cache = new Map<string, { forms: string[]; near: string[] }>()
  private minimum: number
  private keep: number
  private loading = new Map<string, Promise<void>>()
  constructor(dir: string, minimum = 60_000, keep = MAX_LOADED) { this.dir = path.join(dir, 'lexicon'); this.minimum = minimum; this.keep = keep }

  has(lang: string): boolean { return this.list(lang) !== null }

  private list(lang: string): List | null {
    const known = this.lists.get(lang)
    if (known !== undefined) {
      this.lists.delete(lang)
      this.lists.set(lang, known)
      return known
    }
    let out: List | null = null
    try {
      const job = parse(fs.readFileSync(this.file(lang)))
      for (let r = job.next(); ; r = job.next()) if (r.done) { out = r.value; break }
    } catch (e) { this.trouble(lang, e) }
    return this.remember(lang, out)
  }
  private file(lang: string) { return path.join(this.dir, `${lang}.txt`) }
  private trouble(lang: string, e: unknown) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') log('lexicon', lang, e instanceof Error ? e.message : String(e)) }
  private remember(lang: string, l: List | null): List | null {
    this.lists.set(lang, l)
    if (this.lists.size > this.keep) this.lists.delete(this.lists.keys().next().value!)
    return l
  }

  /**
   * Reads the lists of these languages ahead of their first use, in small steps: a whole list
   * takes the better part of a second, and nobody else should have to wait for it.
   */
  async prepare(...langs: string[]): Promise<void> {
    for (const lang of new Set(langs)) if (!this.lists.has(lang)) await (this.loading.get(lang) ?? this.load(lang))
  }
  private load(lang: string): Promise<void> {
    const job = (async () => {
      let out: List | null = null
      try {
        const steps = parse(await fs.promises.readFile(this.file(lang)))
        for (let r = steps.next(); ; r = steps.next()) { if (r.done) { out = r.value; break } await new Promise((go) => setImmediate(go)) }
      } catch (e) { this.trouble(lang, e) }
      if (!this.lists.has(lang)) this.remember(lang, out)
      this.loading.delete(lang)
    })()
    this.loading.set(lang, job)
    return job
  }

  /** The word itself is a dictionary form, and not only the form of another word. */
  private basesOf(l: List, word: string): string[] {
    const i = find(l, word)
    const own = i < 0 ? [] : basesAt(l, i).trim().split(' ').filter(Boolean)
    // "saw" is a tool first: the forms of "to see" would accept too much.
    return own.includes('=') || !own.length ? [word] : own
  }

  /** The word itself, the verb it is the past of, and what it is a form of when it is nothing on its own: "كتاب" is a book first, and only then a plural of "كاتب". */
  private arabicBases(l: List, word: string): string[] {
    const i = find(l, word)
    const own = i < 0 ? [] : basesAt(l, i).trim().split(' ').filter(Boolean)
    return own.includes('=') ? [word, ...own.filter((b) => /^ي/.test(b))] : [word, ...own]
  }
  private lookUp(lang: string, l: List, word: string): { forms: string[]; near: string[] } {
    const key = `${lang}|${word}`
    const hit = this.cache.get(key)
    if (hit) return hit
    // Without vowel signs one Arabic word is many: "كتب" is "he wrote" and "books", and its forms are those of both.
    const bases = !l.lemmas ? [] : lang === 'ar' ? this.arabicBases(l, word) : this.basesOf(l, word)
    const same = new Set(bases.flatMap((b) => [find(l, b), ...formsOf(l, b)]))
    const forms = [...same].filter((i) => i >= 0).sort((a, b) => a - b).map((i) => wordAt(l, i)).filter((w) => w !== word).slice(0, MAX_FORMS)
    const near: string[] = []
    const plain = fold(word)
    const mask = maskOf(plain)
    const size = plain.length
    const letters = graphemes(word)
    const max = letters.length >= 8 ? 2 : 1
    for (let i = 0; i < l.n; i++) {
      const gap = l.lengths[i]! - size
      if (gap > max || gap < -max || bits(l.masks[i]! ^ mask) > max * 2) continue
      if (same.has(i)) continue
      const w = wordAt(l, i)
      const f = fold(w)
      // Hamza, final ya and ta marbuta are written in several ways: "علي" is as often meant as "على".
      if (lang === 'ar' && f === plain) continue
      // "coeur" stands in the list next to "cœur".
      if (f === plain && /[œæ]/.test(word + w)) continue
      if (w === word || !close(plain, f, max) || (f !== plain && slip(word, w, true) === null && slip(plain, f, true) === null)) continue
      // Without a list of forms the ending is the only sign of one: "Hause" for "Haus".
      if (!l.lemmas && letters.length >= 5 && !differByPrefix(word, w, lang) && sameStem(letters, graphemes(w))) continue
      near.push(w)
    }
    const out = { forms, near }
    if (this.cache.size > 20_000) this.cache.clear()
    this.cache.set(key, out)
    return out
  }

  /** For the words of an answer; undefined when there is no list for the language. */
  hints(words: string[], lang: string): Hints | undefined {
    const l = this.list(lang)
    if (!l) return undefined
    const out: Hints = { forms: {}, near: {} }
    for (const w of words) {
      const r = this.lookUp(lang, l, w)
      if (r.forms.length) out.forms[w] = r.forms
      out.near[w] = r.near
    }
    return out
  }

  isWord(word: string, lang: string): boolean | null {
    const l = this.list(lang)
    return l ? lineOf(l, normalize(word, lang), lang) >= 0 : null
  }
  /** Both are forms of one word. */
  related(a: string, b: string, lang: string): boolean {
    if (a === b) return true
    const l = this.list(lang)
    if (!l?.lemmas) return false
    const bases = (w: string) => { const i = find(l, w); return i < 0 ? [w] : basesAt(l, i).trim().split(' ').map((x) => (x === '=' || !x ? w : x)) }
    const x = bases(a)
    return bases(b).some((y) => x.includes(y))
  }
  /** Dictionary forms of a word, the word itself when it is one. */
  lemmas(word: string, lang: string): string[] {
    const l = this.list(lang)
    const bases = l ? basesAt(l, find(l, word)) : ''
    return !bases ? [word] : bases.trim().split(' ').map((x) => (x === '=' ? word : x))
  }
  /** Place in the frequency list, 0 being the most common word. */
  rank(word: string, lang: string): number { const l = this.list(lang); const i = l ? lineOf(l, normalize(word, lang), lang) : -1; return i < 0 ? Infinity : i }

  /** Common words that are easy to mistake for this one: "ship" gives "sheep", "shop", "chip". */
  lookalikes(text: string, lang: string): string[] {
    const l = this.list(lang)
    const word = normalize(text, lang)
    if (!l || word.includes(' ') || word.length < 3) return []
    const { forms } = this.lookUp(lang, l, word)
    const plain = fold(word)
    const mask = maskOf(plain)
    const max = word.length <= 3 ? 1 : 2
    const out: { w: string; score: number }[] = []
    for (let i = 0; i < Math.min(9000, l.n); i++) {
      if (Math.abs(l.lengths[i]! - plain.length) > max || l.lengths[i]! < 3 || bits(l.masks[i]! ^ mask) > max * 2) continue
      const w = wordAt(l, i)
      const f = fold(w)
      const bases = basesAt(l, i)
      if (f === plain || !close(plain, f, max) || forms.includes(w) || (l.lemmas && bases && !bases.includes('='))) continue
      // The same beginning or the same end is what makes two words easy to confuse.
      const d = editDistance([...plain], [...f])
      out.push({ w, score: d + (plain[0] === f[0] ? 0 : 0.6) + i / 6000 })
    }
    return out.sort((a, b) => a.score - b.score).slice(0, 6).map((x) => x.w)
  }
  /** Some common word, for picking at random. */
  anyWord(lang: string, random: number): string | null { const l = this.list(lang); return l ? wordAt(l, Math.floor(random * Math.min(6000, l.n))) : null }

  /** "recieve" gives "receive"; null when the text looks fine or nobody can tell. */
  correct(text: string, lang: string): string | null {
    const l = this.list(lang)
    // A short list knows too few words to call the others misspelled.
    if (!l || l.n < this.minimum) return null
    let changed = false
    const out = text.trim().split(/\s+/).map((part) => {
      const word = normalize(part, lang)
      // Names and abbreviations are missing from word lists for good reasons.
      const name = part.charAt(0) !== part.charAt(0).toLowerCase() && lang !== 'de'
      if (graphemes(word).length < 4 || word.includes(' ') || name || lineOf(l, word, lang) >= 0) return part
      const best = this.closest(l, word)
      if (!best) return part
      changed = true
      return part.charAt(0) !== part.charAt(0).toLowerCase() ? best.charAt(0).toUpperCase() + best.slice(1) : best
    })
    return changed ? out.join(' ') : null
  }
  private closest(l: List, word: string): string | null {
    const a = graphemes(word)
    const plain = fold(word)
    const mask = maskOf(plain)
    const limit = a.length >= 8 ? 2 : 1
    let best: string | null = null
    let score = Infinity
    // Rare words are no likelier than the typo itself.
    for (let i = 0; i < Math.min(60_000, l.n); i++) {
      if (Math.abs(l.lengths[i]! - plain.length) > limit || bits(l.masks[i]! ^ mask) > limit * 2) continue
      const w = wordAt(l, i)
      const f = fold(w)
      if (!close(plain, f, limit)) continue
      const d = f === plain ? 0 : editDistance(a, graphemes(w))
      const s = d * 4 + Math.log10(i + 10)
      if (d <= limit && s < score) { score = s; best = w }
    }
    return best
  }
}

function sameStem(a: string[], b: string[]): boolean {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return i >= Math.max(4, Math.max(a.length, b.length) - 3)
}
