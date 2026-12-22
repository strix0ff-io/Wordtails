// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { answerWords, nearbyOthers, variants, type Hints } from './check.ts'
import { CONCEPT_POS, conceptRow, guessPos, teachingOf, type Pos } from './fallback.ts'
import { getLanguage } from './languages.ts'
import { READING_IS_ANSWER } from './reading.ts'
import { editDistance, foldAccents, graphemes, joinWords, normalize } from './text.ts'
import { SCENARIO_HOST, type Exercise, type ExType, type LessonKind, type Scenario, type Who, type WordSource } from './types.ts'

/** Forgotten this often, a word needs another approach instead of more of the same. */
export const STUBBORN = 4

export type Rng = () => number

/** Small seedable generator, so that lessons can be reproduced in tests. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function shuffle<T>(arr: readonly T[], rng: Rng): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

// ---------------------------------------------------------------- choosing words

export interface Candidate extends WordSource {
  due: boolean
  /** Probability of remembering right now; 0 for new words. */
  recall: number
  createdAt: number
  /** Introduced in the unit a checkpoint belongs to. */
  inUnit: boolean
  /** Added within the last days. */
  recent?: boolean
  /** The user asked to learn it next. */
  nextUp?: boolean
  /** Put aside for a month by the user. */
  snoozed?: boolean
  /** Wrong answers so far. */
  missed?: number
}

/**
 * New words for the next lesson: the ones asked for, then half from the last few days, so that a
 * word from yesterday's film does not wait behind a pasted list of three hundred, half from the stock.
 */
export function pickFresh(all: Candidate[], count: number): Candidate[] {
  const oldest = all.filter((w) => w.strength === 0).sort((a, b) => a.createdAt - b.createdAt || a.id - b.id)
  const newest = oldest.filter((w) => w.recent).sort((a, b) => b.createdAt - a.createdAt || a.id - b.id)
  const out = oldest.filter((w) => w.nextUp).slice(0, count)
  const take = (list: Candidate[], max: number) => { for (const w of list) if (out.length < max && !out.includes(w)) out.push(w) }
  take(newest, out.length + Math.ceil((count - out.length) / 2))
  take(oldest, count)
  return out
}

const weakestFirst = (a: Candidate, b: Candidate) => a.recall - b.recall || a.strength - b.strength

export function selectWords(list: Candidate[], kind: LessonKind): { kind: LessonKind; words: Candidate[] } {
  const all = list.filter((w) => !w.snoozed)
  const known = all.filter((w) => w.strength > 0)
  const due = known.filter((w) => w.due).sort(weakestFirst)
  const rest = known.filter((w) => !w.due).sort(weakestFirst)
  const unit = known.filter((w) => w.inUnit).sort(weakestFirst)

  // Special lessons need words that have been met before.
  if (kind === 'sprint' && known.length < 4) kind = 'learn'
  if (kind === 'checkpoint' && known.length < 3) kind = 'learn'
  if ((kind === 'review' || kind === 'practice') && known.length === 0) kind = 'learn'

  // After a long absence: the strongest words first, so that the first lesson back is a success.
  if (kind === 'welcome') return { kind: known.length ? kind : 'learn', words: known.length ? [...known].sort((a, b) => b.recall - a.recall).slice(0, 5) : pickFresh(all, 4) }
  if (kind === 'sprint') return { kind, words: [...due, ...rest].slice(0, 10) }
  if (kind === 'checkpoint') return { kind, words: [...new Set([...unit, ...due, ...rest])].slice(0, 9) }
  if (kind === 'review' || kind === 'practice') {
    const words = due.slice(0, 8)
    return { kind, words: words.concat(rest.slice(0, Math.max(0, 5 - words.length))) }
  }
  // A long review queue comes before new material.
  const maxNew = due.length > 20 ? 1 : due.length > 10 ? 2 : 4
  const old = due.slice(0, 5)
  const added = pickFresh(all, Math.min(maxNew, 7 - old.length))
  const words = [...added, ...old]
  return { kind, words: words.concat(rest.slice(0, Math.max(0, 5 - words.length))) }
}

// ---------------------------------------------------------------- wrong options

interface Course {
  lang: string
  base: string
  all: WordSource[]
  rng: Rng
  /** Real words that look like this one. */
  similar?: (word: string) => string[]
  /** Some expressions of so many words. */
  phrasal?: (words: number, side: 'term' | 'translation') => string[]
}

const meaningsOf = new WeakMap<WordSource, { base: string; set: Set<string> }>()
/** Asked for the whole course with every exercise, so each word is worked out once per lesson. */
function trNorms(w: WordSource, base: string): Set<string> {
  let m = meaningsOf.get(w)
  if (m?.base !== base) meaningsOf.set(w, m = { base, set: new Set(w.translations.flatMap(variants).map((t) => normalize(t, base))) })
  return m.set
}
const overlaps = (a: Set<string>, b: Set<string>) => { for (const x of a) if (b.has(x)) return true; return false }

/** Words that mean the same, and are therefore never offered as a wrong option. */
export function synonyms(word: WordSource, c: Course): WordSource[] {
  const mine = trNorms(word, c.base)
  const term = normalize(word.term, c.lang)
  return c.all.filter((w) => w.id !== word.id && (overlaps(mine, trNorms(w, c.base)) || normalize(w.term, c.lang) === term))
}

const isUpper = (s: string) => { const f = s.charAt(0); return f !== f.toLowerCase() }
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const wordCount = (s: string) => s.trim().split(/\s+/).length

/** 0 for nothing in common, 1 for the same letters: "ship" and "sheep" come out close. */
export function likeness(a: string, b: string): number {
  // The beginning is enough to tell whole sentences apart.
  const x = graphemes(foldAccents(a)).slice(0, 40)
  const y = graphemes(foldAccents(b)).slice(0, 40)
  const longest = Math.max(x.length, y.length)
  return longest ? 1 - Math.min(longest, editDistance(x, y)) / longest : 0
}

/** "to read" and "el perro" without the part that says nothing about which word it is. */
export function stripLead(term: string, lang: string): string {
  const { articles = [] } = getLanguage(lang)
  const i = term.indexOf(' ')
  return i > 0 && articles.includes(term.slice(0, i).toLowerCase()) ? term.slice(i + 1) : term
}

/**
 * Wrong options that cannot be told from the right one by their looks: similar in spelling,
 * number of words and part of speech, and first of all those the user has mixed up before.
 */
export function wrongOptions(word: WordSource, side: 'term' | 'translation', count: number, c: Course, byEar = false): string[] {
  const { lang, base, rng } = c
  const same = synonyms(word, c)
  const group = [word, ...same]
  const meanings = new Set(group.flatMap((w) => [...trNorms(w, base)]))
  const terms = new Set(group.flatMap((w) => [w.term, ...(w.alts ?? [])].flatMap(variants)).map((t) => normalize(t, lang)))
  const target = side === 'term' ? stripLead(bare(word.term), lang) : stripLead(word.translations[0]!, base)
  const locale = side === 'term' ? lang : base
  const banned = new Set([...(side === 'term' ? terms : meanings)].flatMap((t) => [t, normalize(stripLead(t, locale), locale)]))
  const pos = guessPos(word.translations[0]!, base)
  const skip = new Set(same.map((w) => w.id).concat(word.id))
  const confused = new Set(word.confused ?? [])
  const size = graphemes(target).length
  const count0 = wordCount(target)

  const pool: { text: string; score: number; similar: boolean }[] = []
  const add = (text: string, p: Pos | null, bonus: number, similar = false) => {
    const plain = stripLead(text, locale)
    const close = likeness(target, plain)
    pool.push({
      text, similar,
      score: bonus + (p === pos ? 2 : 0) - Math.min(2, Math.abs(graphemes(plain).length - size) / 5) - Math.min(3, Math.abs(wordCount(plain) - count0) * 1.5)
        + (side === 'term' ? close * (byEar ? 6 : 3) : close) + (confused.has(normalize(plain, locale)) ? 5 : 0) + rng() * 1.6,
    })
  }
  for (const w of c.all) {
    if (skip.has(w.id)) continue
    const mixedUp = confused.has(normalize(stripLead(w.term, lang), lang)) || w.translations.some((t) => confused.has(normalize(t, base)))
    add(side === 'term' ? bare(w.term) : w.translations[0]!, guessPos(w.translations[0]!, base), (w.strength > 0 ? 1.8 : 1.2) + (mixedUp ? 5 : 0))
  }
  // Real words that look or sound alike, from the word list. A word just met gets easier company.
  if (side === 'term' && word.strength > 0) for (const t of c.similar?.(target) ?? []) add(t, null, 1.6, true)
  if (count0 > 1) for (const t of c.phrasal?.(count0, side) ?? []) add(t, null, 1.2)
  const baseRow = conceptRow(base)
  conceptRow(lang).forEach((term, i) => {
    const tr = baseRow[i]
    if (!tr || meanings.has(normalize(tr, base)) || terms.has(normalize(term, lang))) return
    add(side === 'term' ? term : tr, CONCEPT_POS[i]!, 0)
  })
  if (side === 'translation') {
    const extra = teachingOf(base)?.options
    if (extra) for (const p of ['n', 'a', 'v'] as const) for (const t of extra[p]) add(t, p, 0.2)
  }

  const seen = new Set(banned)
  const out: string[] = []
  let lookalikes = 0
  for (const o of pool.sort((a, b) => b.score - a.score)) {
    const n = normalize(stripLead(o.text, locale), locale)
    if (!n || seen.has(n) || (o.similar && lookalikes >= (byEar ? 2 : 1))) continue
    seen.add(n)
    if (o.similar) lookalikes++
    // A capital letter must not give the answer away.
    out.push(isUpper(target) ? capital(o.text) : o.text)
    if (out.length === count) break
  }
  return out
}

/** All options with their article or "to", or all without. */
export function evenOut(right: string, wrong: string[], lang: string): { right: string; wrong: string[] } {
  const has = (s: string) => stripLead(s, lang) !== s
  if ([right, ...wrong].every(has)) return { right, wrong }
  return { right: stripLead(right, lang), wrong: wrong.map((w) => stripLead(w, lang)) }
}

// ---------------------------------------------------------------- building exercises

/** Brackets hold a reading or a remark; in a list of options they would only attract attention. */
const bare = (term: string) => variants(term)[1] ?? term

function withOptions(right: string, wrong: string[], rng: Rng, lang?: string): { options: string[]; correct: number } {
  if (lang) ({ right, wrong } = evenOut(right, wrong, lang))
  const options = shuffle([right, ...wrong], rng)
  return { options, correct: options.indexOf(right) }
}

const LETTER = /[\p{L}\p{N}]/u
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Finds the word in its example sentence, also in a slightly inflected form. */
export function findGap(term: string, example: string, lang: string): { before: string; answer: string; after: string } | null {
  if (!example) return null
  const { articles = [], script } = getLanguage(lang)
  const forms = variants(term).sort((a, b) => b.length - a.length)
  // The article stays in the sentence: only the word itself is asked for.
  for (const f of [...forms]) {
    const i = f.indexOf(' ')
    if (i > 0 && articles.includes(f.slice(0, i).toLowerCase())) forms.unshift(f.slice(i + 1))
  }
  const spaced = !['han', 'japanese', 'thai'].includes(script)
  const cut = (index: number, length: number) => {
    const before = example.slice(0, index)
    const after = example.slice(index + length)
    // The sentence has to leave some context around the gap.
    if (!LETTER.test(before + after)) return null
    return { before, answer: example.slice(index, index + length), after }
  }
  for (const f of forms) {
    const body = escapeRe(f)
    const m = new RegExp(spaced ? `(?<![\\p{L}\\p{M}])${body}(?![\\p{L}\\p{M}])` : body, 'iu').exec(example)
    if (m) { const r = cut(m.index, m[0].length); if (r) return r }
  }
  if (spaced) {
    for (const f of forms) {
      const g = graphemes(f)
      if (g.length < 4 || f.includes(' ')) continue
      const stem = escapeRe(g.slice(0, Math.max(3, g.length - (g.length > 5 ? 2 : 1))).join(''))
      const m = new RegExp(`(?<![\\p{L}\\p{M}])${stem}[\\p{L}\\p{M}]{0,${g.length > 5 ? 3 : 2}}(?![\\p{L}\\p{M}])`, 'iu').exec(example)
      if (m) { const r = cut(m.index, m[0].length); if (r) return r }
    }
  }
  return null
}

const letterTiles = (s: string) => graphemes(s.normalize('NFC')).filter((g) => LETTER.test(g))

function makeTiles(word: WordSource, c: Course): { tiles: string[]; joiner: '' | ' ' } | null {
  const { rng } = c
  const plain = variants(word.term).at(1) ?? word.term
  const parts = plain.split(/\s+/).filter((p) => LETTER.test(p))
  const letters = letterTiles(plain)
  const wrong = wrongOptions(word, 'term', 4, c)
  if (parts.length >= 3 || (parts.length === 2 && letters.length > 12)) {
    const have = new Set(parts.map((p) => normalize(p, c.lang)))
    const spare = shuffle(wrong.flatMap((w) => w.split(/\s+/)).filter((p) => !have.has(normalize(p, c.lang))), rng)
    return { tiles: shuffle([...parts, ...spare.slice(0, 3)], rng), joiner: ' ' }
  }
  if (letters.length < 2 || letters.length > 14) return null
  const want = letters.length <= 3 ? 4 : letters.length <= 8 ? 3 : 1
  const spare = shuffle([...new Set(wrong.flatMap(letterTiles).map((g) => (isUpper(g) && getLanguage(c.lang).script !== 'latin' ? g : g.toLowerCase())))].filter((g) => !letters.includes(g)), rng)
  return { tiles: shuffle([...letters, ...spare.slice(0, want)], rng), joiner: '' }
}

/** Letters offered above the keyboard, or instead of it when the script is foreign. */
export function letterKeys(word: WordSource, c: Course): string[] {
  const { script, extra = '' } = getLanguage(c.lang)
  const sameAlphabet = script === 'latin' || script === getLanguage(c.base).script
  if (sameAlphabet) return graphemes(extra)
  const own = new Set(letterTiles(word.term.toLowerCase()))
  const spare = new Set(wrongOptions(word, 'term', 6, c).flatMap((w) => letterTiles(w.toLowerCase())).filter((g) => !own.has(g)))
  const keys = shuffle([...own, ...shuffle([...spare], c.rng).slice(0, Math.max(4, 12 - own.size))], c.rng)
  return /\s/.test(bare(word.term).trim()) ? [...keys, ' '] : keys
}

const WHO: Record<ExType, Who> = {
  intro: 'dog', fix: 'cat', chooseTr: 'dog', trueFalse: 'fox', chooseTerm: 'dog', match: 'fox', speed: 'fox', tiles: 'hedgehog',
  listenChoose: 'hedgehog', listenType: 'hedgehog', gap: 'cat', typeTerm: 'cat', typeTr: 'cat',
}

const promptOf = (w: WordSource, base: string) => joinWords(w.translations.slice(0, 3), base)

/**
 * Other ways in which somebody writes a translation in their own language, where that says nothing
 * about knowing the word: "(sich) erinnern", "美丽(的)", "いぬ" for "犬".
 */
export function alsoWritten(t: string, base: string, read?: (word: string, lang: string) => string | null): string[] {
  if (base === 'de') return /^sich\s+\S/.test(t) ? [t.replace(/^sich\s+/, '')] : []
  if (base === 'fr') return /^(?:se\s+|s['’])\S/.test(t) ? [t.replace(/^(?:se\s+|s['’])/, '')] : []
  if (base === 'zh') return /..的$/.test(t) ? [t.slice(0, -1)] : /^[\p{Script=Han}]{2,}$/u.test(t) ? [`${t}的`] : []
  if (base === 'ja') {
    const kana = read?.(t, 'ja')
    const all = kana ? [t, kana] : [t]
    return [...all.slice(1), ...all.flatMap((x) => (/..(?:する|な|だ)$/.test(x) ? [x.replace(/(?:する|な|だ)$/, '')] : []))]
  }
  // "أكل" and "يأكل": a dictionary may give a verb in the past or in the present.
  if (base === 'ar') return /^ي\p{L}{3,5}$/u.test(t) ? [t.slice(1)] : /^(?!ال)\p{L}{3,5}$/u.test(t) ? [`ي${t}`] : []
  return []
}

export interface BuildInput {
  lang: string
  base: string
  kind: LessonKind
  /** Words of this lesson. */
  words: WordSource[]
  /** The whole course, for wrong options and for recognising other words. */
  all: WordSource[]
  listening: boolean
  rng: Rng
  scenario?: Scenario
  /** Looks words up in a word list, when there is one for the language. */
  hints?: (words: string[], lang: string) => Hints | undefined
  similar?: (word: string) => string[]
  phrasal?: (words: number, side: 'term' | 'translation') => string[]
  /** The reading of a word, when a dictionary has it. */
  read?: (word: string, lang: string) => string | null
}

/** Everything that answers "how do you say it". */
const termsOf = (w: WordSource): string[] => [w.term, ...(w.alts ?? [])]
/** Other words of the list with the same meaning. A list in which hundreds mean the same is no list for learning. */
const alsoRight = (w: WordSource, c: Course): string[] => synonyms(w, c).slice(0, 40).flatMap(termsOf)

export function makeExercise(type: ExType, w: WordSource, input: BuildInput): Exercise | null {
  const c: Course = input
  const { lang, base, rng } = input
  const head = { id: '', wordIds: [w.id], who: WHO[type] }
  const nOptions = w.strength === 0 ? 2 : 3
  switch (type) {
    case 'intro':
      return { ...head, type, term: w.term, translations: w.translations, example: w.example, exampleTr: w.exampleTr ?? '', reading: w.reading ?? '', note: w.note ?? '', audio: w.audio }
    case 'chooseTr': {
      const wrong = wrongOptions(w, 'translation', nOptions, c)
      return wrong.length ? { ...head, type, term: w.term, audio: w.audio, ...withOptions(w.translations[0]!, wrong, rng, base) } : null
    }
    case 'chooseTerm': {
      const wrong = wrongOptions(w, 'term', nOptions, c)
      return wrong.length
        ? { ...head, type, translation: promptOf(w, base), term: w.term, audio: w.audio, ...withOptions(bare(w.term), wrong, rng, lang) }
        : null
    }
    case 'trueFalse': {
      const truth = rng() < 0.5
      const wrong = wrongOptions(w, 'translation', 3, c)
      if (!wrong.length) return null
      return { ...head, type, term: w.term, truth, audio: w.audio, translation: w.translations[0]!, shown: truth ? w.translations[0]! : wrong[Math.floor(rng() * wrong.length)]! }
    }
    case 'tiles': {
      const t = makeTiles(w, c)
      if (!t) return null
      const accept = [...termsOf(w), ...alsoRight(w, c)]
      // The same list as for writing exercises: some prefer their keyboard to the letters.
      if (w.reading && READING_IS_ANSWER.includes(lang)) accept.push(w.reading)
      const others = nearbyOthers(accept, [...input.all.map((x) => x.term), ...conceptRow(lang)], lang)
      return { ...head, type, translation: promptOf(w, base), term: w.term, accept, audio: w.audio, ...t, others, hints: input.hints?.(answerWords(accept, lang), lang) }
    }
    case 'typeTerm':
    case 'listenType': {
      if (graphemes(w.term).length > 45) return null
      if (type === 'listenType' && !(w.audio && input.listening)) return null
      // "большой" may mean either of two listed words, and both are right unless one was heard.
      const accept = type === 'typeTerm' ? [...termsOf(w), ...alsoRight(w, c)] : termsOf(w)
      if (w.reading && READING_IS_ANSWER.includes(lang)) accept.push(w.reading)
      const others = nearbyOthers(accept, [...input.all.map((x) => x.term), ...conceptRow(lang)], lang)
      const common = { ...head, term: w.term, translation: promptOf(w, base), accept, others, hints: input.hints?.(answerWords(accept, lang), lang), keys: letterKeys(w, c) }
      return type === 'typeTerm' ? { ...common, type, audio: w.audio } : { ...common, type }
    }
    case 'typeTr': {
      if (graphemes(w.translations[0]!).length > 45) return null
      const term = normalize(w.term, lang)
      const twins = input.all.filter((x) => x.id !== w.id && normalize(x.term, lang) === term)
      const listed = [...w.translations, ...twins.flatMap((x) => x.translations)]
      const accept = [...new Set([...listed, ...listed.flatMap((x) => alsoWritten(x, base, input.read))])]
      const others = nearbyOthers(accept, [...input.all.flatMap((x) => x.translations), ...conceptRow(base)], base)
      return { ...head, type, term: w.term, accept, others, hints: input.hints?.(answerWords(accept, base), base), audio: w.audio }
    }
    case 'listenChoose': {
      if (!(w.audio && input.listening)) return null
      const wrong = wrongOptions(w, 'term', nOptions, c, true)
      return wrong.length
        ? { ...head, type, term: w.term, translation: promptOf(w, base), ...withOptions(bare(w.term), wrong, rng, lang) }
        : null
    }
    case 'gap': {
      const gap = findGap(w.term, w.example, lang)
      if (!gap) return null
      const wrong = wrongOptions(w, 'term', 3, c)
      if (!wrong.length) return null
      const keepCase = lang === 'de' || isUpper(w.term)
      const plain = stripLead(bare(w.term), lang)
      // "книгу" among base forms would give itself away, so it is offered as "книга" too.
      const inflected = normalize(stripLead(gap.answer, lang), lang) !== normalize(plain, lang)
      const right = inflected ? plain : keepCase ? gap.answer : gap.answer.charAt(0).toLocaleLowerCase(lang) + gap.answer.slice(1)
      const opts = withOptions(stripLead(right, lang), wrong.map((o) => stripLead(o, lang)).filter((o) => normalize(o, lang) !== normalize(stripLead(right, lang), lang)), rng)
      return { ...head, type, ...gap, translation: promptOf(w, base), term: w.term, audio: w.audio, ...opts }
    }
    case 'fix': return makeFix(w, input)
    case 'match':
    case 'speed':
      return null
  }
}

/** A believable misspelling: two letters swapped, one doubled, dropped or replaced by its neighbour in sound. */
export function misspell(word: string, rng: Rng): string | null {
  const g = graphemes(word)
  if (g.length < 4) return null
  const vowels: Record<string, string> = { a: 'o', o: 'a', e: 'i', i: 'e', u: 'o', y: 'i', а: 'о', о: 'а', е: 'и', и: 'е', я: 'е', ы: 'и', ä: 'e', ö: 'o', ü: 'u' }
  for (const way of shuffle([0, 1, 2, 3], rng)) {
    const at = 1 + Math.floor(rng() * (g.length - 2))
    const out = [...g]
    if (way === 0 && at + 1 < g.length) [out[at], out[at + 1]] = [out[at + 1]!, out[at]!]
    else if (way === 1) out.splice(at, 0, g[at]!)
    else if (way === 2) out.splice(at, 1)
    else { const v = g.findIndex((c, i) => i > 0 && vowels[c]); if (v > 0) out[v] = vowels[g[v]!]! }
    const s = out.join('')
    if (normalize(s, 'en') !== normalize(word, 'en')) return s
  }
  return null
}

/** "We sat on the bnak of the river." Needs an example sentence and a script with spaces. */
function makeFix(w: WordSource, input: BuildInput): Exercise | null {
  const { lang, base, rng } = input
  const gap = findGap(w.term, w.example, lang)
  if (!gap || ['han', 'japanese', 'thai'].includes(getLanguage(lang).script) || /\s/.test(gap.answer)) return null
  const lookalike = input.similar?.(stripLead(bare(w.term), lang))[0]
  const bad = lookalike && rng() < 0.4 ? lookalike : misspell(gap.answer.toLocaleLowerCase(lang), rng)
  if (!bad || normalize(bad, lang) === normalize(gap.answer, lang)) return null
  const shown = isUpper(gap.answer) ? capital(bad) : bad
  const before = gap.before.split(/\s+/).filter(Boolean)
  const after = gap.after.split(/\s+/).filter(Boolean)
  const glued = { left: /\s$/.test(gap.before) || !gap.before ? '' : before.pop() ?? '', right: /^\s/.test(gap.after) || !gap.after ? '' : after.shift() ?? '' }
  const words = [...before, glued.left + shown + glued.right, ...after]
  if (words.length < 3) return null
  const accept = [gap.answer, ...termsOf(w)]
  return {
    id: '', wordIds: [w.id], who: WHO.fix, type: 'fix', words, wrong: before.length, answer: gap.answer, term: w.term, translation: w.exampleTr || promptOf(w, base), accept,
    others: nearbyOthers(accept, input.all.filter((x) => x.id !== w.id).map((x) => x.term), lang), hints: input.hints?.(answerWords(accept, lang), lang), keys: letterKeys(w, input), audio: w.audio,
  }
}

/** Picks words whose terms and meanings are all different, so that every pair has one solution. */
export function distinctWords(words: WordSource[], input: { lang: string; base: string }, max: number): WordSource[] {
  const out: WordSource[] = []
  const terms = new Set<string>()
  const meanings = new Set<string>()
  for (const w of words) {
    const t = normalize(w.term, input.lang)
    const m = trNorms(w, input.base)
    if (terms.has(t) || overlaps(m, meanings)) continue
    terms.add(t)
    for (const x of m) meanings.add(x)
    out.push(w)
    if (out.length === max) break
  }
  return out
}

export function makeMatch(words: WordSource[], input: BuildInput): Exercise | null {
  const picked = distinctWords(words, input, 5)
  if (picked.length < 3) return null
  return {
    id: '', type: 'match', who: WHO.match, wordIds: picked.map((w) => w.id),
    pairs: picked.map((w) => ({ wordId: w.id, term: w.term, translation: w.translations[0]!, audio: w.audio && input.listening })),
  }
}

export function makeSpeed(words: WordSource[], input: BuildInput, termFirst: boolean): Exercise | null {
  const picked = distinctWords(shuffle(words, input.rng), input, 10)
  if (picked.length < 4) return null
  // Short lists go round twice, once in each direction.
  const rounds = [...picked.map((w) => ({ w, dir: termFirst })), ...picked.map((w) => ({ w, dir: !termFirst }))].slice(0, Math.max(8, picked.length))
  const items = rounds.flatMap(({ w, dir }) => {
    const wrong = wrongOptions(w, dir ? 'translation' : 'term', 1, input)[0]
    if (!wrong) return []
    const even = dir ? evenOut(w.translations[0]!, [wrong], input.base) : evenOut(bare(w.term), [wrong], input.lang)
    const right = even.right
    const correct: 0 | 1 = input.rng() < 0.5 ? 0 : 1
    return [{ wordId: w.id, prompt: dir ? w.term : w.translations[0]!, promptIsTerm: dir, options: (correct ? [even.wrong[0]!, right] : [right, even.wrong[0]!]) as [string, string], correct }]
  })
  if (items.length < 4) return null
  return { id: '', type: 'speed', who: WHO.speed, wordIds: picked.map((w) => w.id), items, seconds: Math.round(items.length * 4) }
}

/** "I know this word" is believed only after it has been written. */
function withCheck(card: Exercise | null, w: WordSource, input: BuildInput): Exercise | null {
  if (card?.type !== 'intro') return card
  const check = makeExercise('typeTerm', w, input)
  return check?.type === 'typeTerm' ? { ...card, check } : card
}

type Tier = 'easy' | 'mid' | 'hard'
const TIERS: Record<Tier, ExType[]> = {
  easy: ['chooseTr', 'trueFalse', 'listenChoose'],
  mid: ['chooseTerm', 'tiles', 'gap', 'listenChoose'],
  hard: ['typeTerm', 'typeTr', 'listenType'],
}
const FALLBACK: Record<Tier, Tier[]> = { easy: ['easy', 'mid', 'hard'], mid: ['mid', 'hard', 'easy'], hard: ['hard', 'mid', 'easy'] }

function tiersFor(strength: number, lessonSize: number, kind: LessonKind): Tier[] {
  if (kind === 'checkpoint') return strength <= 1 ? ['mid', 'hard'] : lessonSize <= 5 ? ['hard', 'hard'] : ['hard']
  const t: Tier[] =
    strength === 0 ? ['easy', 'mid'] :
    strength === 1 ? ['mid', 'hard'] :
    strength === 2 ? ['mid', 'hard'] : ['hard']
  // With few words every one of them gets more attention.
  if (lessonSize <= 6 && strength >= 3) t.push('hard')
  if (lessonSize <= 4) t.push(strength === 0 ? 'mid' : 'hard')
  if (lessonSize <= 3) t.push('hard')
  return t
}

/** Which stories can be told with these words. */
export function possibleScenarios(words: WordSource[], lang: string, listening: boolean): Scenario[] {
  const out: Scenario[] = ['haggle']
  if (words.length >= 3) out.push('route')
  if (listening && words.filter((w) => w.audio).length >= 4) out.push('radio')
  if (words.filter((w) => w.strength > 0 && makeFix(w, { lang, base: 'ru', kind: 'review', words, all: words, listening, rng: seeded(1) })).length >= 2) out.push('edit')
  return out
}

/** Three exercises per house, one after another: each word is met, recognised and recalled at its door. */
function buildRoute(input: BuildInput): Exercise[] {
  const { rng } = input
  const stops = [...input.words.filter((w) => w.strength === 0).slice(0, 3), ...input.words.filter((w) => w.strength > 0)].slice(0, 4)
  const out: Exercise[] = []
  shuffle(stops, rng).forEach((w, house) => {
    const card = w.strength === 0 || w.stubborn ? withCheck(makeExercise('intro', w, input), w, input) : null
    if (card) out.push({ ...card, house })
    const steps: ExType[][] = [['chooseTr', 'listenChoose', 'trueFalse'], ['tiles', 'gap', 'chooseTerm'], w.strength === 0 ? ['typeTerm', 'typeTr'] : ['typeTerm', 'typeTr', 'listenType']]
    for (const types of steps) for (const type of shuffle(types, rng)) {
      const ex = makeExercise(type, w, input)
      if (ex) { out.push({ ...ex, house }); break }
    }
  })
  return out
}

/** Everything by ear: first choosing, then pairs of sounds, then writing down. */
function buildRadio(input: BuildInput): Exercise[] {
  const { rng } = input
  const words = input.words.filter((w) => w.audio).slice(0, 6)
  const out: Exercise[] = []
  for (const w of words.filter((x) => x.strength === 0)) { const c = withCheck(makeExercise('intro', w, input), w, input); if (c) out.push(c) }
  const round = (type: ExType, list: WordSource[]) => { for (const w of shuffle(list, rng)) { const ex = makeExercise(type, w, input); if (ex) out.push(ex) } }
  round('listenChoose', words)
  const pairs = makeMatch(shuffle(words, rng), input)
  if (pairs?.type === 'match') out.push({ ...pairs, byEar: true })
  round('listenType', words)
  return out
}

/** One minute with five everyday words, before the app has asked for anything. Nothing of it is saved. */
export function buildTrial(words: WordSource[], input: BuildInput): Exercise[] {
  const [a, b, c, d, e] = words as [WordSource, WordSource, WordSource, WordSource, WordSource]
  const card = (w: WordSource) => makeExercise('intro', w, input)
  const ask = (w: WordSource, ...types: ExType[]) => { for (const t of types) { const ex = makeExercise(t, w, input); if (ex) return ex } return null }
  const list = [card(a), card(b), ask(a, 'chooseTr'), ask(b, 'listenChoose', 'trueFalse'), card(c), card(d), card(e), makeMatch([a, b, c, d, e], input), ask(c, 'tiles', 'chooseTerm')]
  return finish(list.filter((x) => x !== null))
}

/** Every exercise gets somebody to present it; in a story it is always the same one. */
function cast(list: Exercise[], scenario: Scenario | undefined, rng: Rng): Exercise[] {
  let last: Who | null = null
  return list.map((ex) => {
    const free = ['chooseTr', 'chooseTerm', 'tiles', 'gap', 'typeTerm', 'typeTr'].includes(ex.type)
    const who: Who = scenario ? SCENARIO_HOST[scenario] : free ? shuffle((['dog', 'cat', 'fox', 'hedgehog'] as const).filter((w) => w !== last), rng)[0]! : ex.who
    last = who
    return { ...ex, who }
  })
}

export function buildLesson(input: BuildInput): Exercise[] {
  const { words, rng, kind, scenario } = input
  if (!words.length) return []
  if (scenario === 'route') return finish(cast(buildRoute(input), scenario, rng))
  if (scenario === 'radio') return finish(cast(buildRadio(input), scenario, rng))
  const used = new Map<ExType, number>()
  const perWord = new Map<number, Set<ExType>>()

  const pick = (w: WordSource, tier: Tier): Exercise | null => {
    const done = perWord.get(w.id) ?? new Set<ExType>()
    perWord.set(w.id, done)
    for (const t of FALLBACK[tier]) {
      // Least used types first keeps the lesson varied; ties are broken at random.
      const order = shuffle(TIERS[t], rng).filter((x) => !done.has(x)).sort((a, b) => (used.get(a) ?? 0) - (used.get(b) ?? 0))
      for (const type of order) {
        const ex = makeExercise(type, w, input)
        if (!ex) continue
        done.add(type)
        used.set(type, (used.get(type) ?? 0) + 1)
        return ex
      }
    }
    return null
  }

  const lessonIds = new Set(words.map((w) => w.id))
  const familiar = input.all.filter((w) => w.strength > 0 && !lessonIds.has(w.id))
  const out: Exercise[] = []
  const push = (ex: Exercise | null) => { if (ex) out.push(ex) }

  if (kind === 'sprint') {
    push(makeSpeed(words, input, true))
    push(makeMatch(shuffle(words, rng), input))
    for (const w of shuffle(words, rng).slice(0, 4)) push(pick(w, w.strength >= 2 ? 'hard' : 'mid'))
    push(makeSpeed(words, input, false))
    return finish(cast(out, undefined, rng))
  }

  const plans = words.map((w) => ({ w, tiers: kind === 'welcome' ? ['easy', 'mid'] as Tier[] : tiersFor(w.strength, words.length, kind) }))
  if (scenario === 'edit') for (const p of plans) {
    const ex = p.w.strength > 0 ? makeFix(p.w, input) : null
    if (ex) { out.push(ex); p.tiers.splice(-1, 1) }
  }
  // Opening: new words are introduced two at a time and checked straight away.
  const fresh = plans.filter((p) => p.w.strength === 0)
  for (let i = 0; i < fresh.length; i += 2) {
    const pair = fresh.slice(i, i + 2)
    for (const p of pair) push(withCheck(makeExercise('intro', p.w, input), p.w, input))
    for (const p of pair) push(pick(p.w, p.tiers.shift()!))
  }
  // A word that keeps slipping away is shown once more, with everything that may help, before it is asked.
  for (const p of plans.filter((x) => x.w.stubborn && x.w.strength > 0).slice(0, 2)) {
    const card = makeExercise('intro', p.w, input)
    if (card?.type !== 'intro') continue
    push({ ...card, again: true, who: 'hedgehog' })
    push(pick(p.w, 'easy'))
  }
  push(makeMatch([...shuffle(words, rng), ...shuffle(familiar, rng)], input))

  let last = out.at(-1)
  while (plans.some((p) => p.tiers.length)) {
    for (const p of shuffle(plans.filter((x) => x.tiers.length), rng)) {
      const ex = pick(p.w, p.tiers.shift()!)
      if (!ex) continue
      // The same word twice in a row is too easy: slip it in one step earlier.
      if (last && last.type !== 'match' && last.type !== 'intro' && last.wordIds[0] === p.w.id && out.length > 2) {
        const prev = out.at(-2)!
        if (prev.type !== 'intro' && prev.wordIds[0] !== p.w.id) { out.splice(-1, 0, ex); continue }
      }
      out.push(ex)
      last = ex
    }
  }
  const pool = [...words, ...familiar]
  if (kind !== 'checkpoint' && kind !== 'welcome' && !scenario && pool.length >= 6 && rng() < 0.5) {
    out.splice(Math.max(1, out.length - 3), 0, ...[makeSpeed(pool, input, true)].filter((x) => x !== null))
  }
  return finish(cast(out, scenario, rng))
}

const finish = (list: Exercise[]) => list.map((ex, i): Exercise => {
  const id = `e${i + 1}`
  return ex.type === 'intro' && ex.check ? { ...ex, id, check: { ...ex.check, id: `${id}k` } } : { ...ex, id }
})
