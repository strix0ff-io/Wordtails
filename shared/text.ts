// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { getLanguage, type Script } from './languages.ts'

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

/**
 * Keeps what has been worked out. One lesson compares its words with the whole course, so the same
 * few thousand texts are asked for hundreds of times, and everybody else would wait meanwhile.
 */
function remembered<T extends string | string[]>(make: (s: string) => T): (s: string) => T {
  const known = new Map<string, T>()
  let size = 0
  return (s) => {
    // Whole messages are asked for once.
    if (s.length > 130) return make(s)
    let r = known.get(s)
    if (r === undefined) {
      r = make(s)
      // Counted in letters: a single one can stand for eighteen.
      size += 20 + s.length + r.length * 2
      if (size > 6_000_000) { known.clear(); size = 0 }
      known.set(s, r)
    }
    return r
  }
}

/** Splits into user-perceived characters, so that combined letters never break apart. The list is shared: copy it before changing it. */
export const graphemes: (s: string) => string[] = remembered((s) => Array.from(segmenter.segment(s), (x) => x.segment))

export const ARABIC_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g
const HEBREW_POINTS = /[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g
const APOSTROPHES = /['’‘ʼʻ`´′]/g
const INVISIBLE = /[\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g

/** Case, spaces, punctuation and "ё" never decide whether an answer is right. */
export const normalize = (input: string, lang: string): string => (lang === 'tr' || lang === 'az' ? dotted : plain)(input)
const dotted = remembered((s) => normalized(s, 'tr'))
const plain = remembered((s) => normalized(s))
function normalized(input: string, locale?: string): string {
  // A single sign can stand for eighteen letters. Nobody writes a text of such signs, except to make work.
  let s = input.normalize('NFKC').slice(0, input.length * 2 + 40).replace(INVISIBLE, '').toLocaleLowerCase(locale)
  // "٥" is typed on an Arabic keyboard and "5" on the others.
  s = s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) & 15)).replace(/ё/g, 'е').replace(ARABIC_MARKS, '').replace(HEBREW_POINTS, '').replace(APOSTROPHES, '')
  // Keep Japanese long vowel mark and middle-dot words intact; \p{P} does not cover "ー".
  const stripped = s.replace(/[\p{P}\u00A0]+/gu, ' ').replace(/\s+/g, ' ').trim()
  return (stripped || s.trim()).normalize('NFC')
}

const LETTER_FOLDS: Record<string, string> = {
  ß: 'ss', ø: 'o', ł: 'l', đ: 'd', ð: 'd', ı: 'i', æ: 'ae', œ: 'oe', þ: 'th', ə: 'e',
  أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ى: 'ي', ی: 'ي', ک: 'ك', ة: 'ه', ؤ: 'و', ئ: 'ي',
}

/** Removes accents where leaving them out is a slip of the keyboard and not a different letter. */
export const foldAccents = remembered((normalized) => {
  let out = ''
  for (const ch of normalized.normalize('NFC')) {
    if (LETTER_FOLDS[ch]) out += LETTER_FOLDS[ch]
    else if (/[\p{Script=Latin}\p{Script=Greek}]/u.test(ch)) out += ch.normalize('NFD').replace(/\p{Mn}/gu, '')
    else out += ch
  }
  return out
})

/** Hiragana for katakana: which of the two was typed says nothing about what is meant. */
export const hiragana = (s: string): string => s.replace(/[\u30A1-\u30F6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
/** For looking things up: "cafe" finds "café", "احمد" finds "أحمد", "ネコ" finds "ねこ". */
export const searchable = (s: string, lang: string): string => hiragana(foldAccents(normalize(s, lang)))

/** Optimal string alignment distance (insert, delete, replace, swap neighbours). */
export function editDistance(a: string[], b: string[]): number {
  if (Math.abs(a.length - b.length) > 4) return Math.abs(a.length - b.length)
  const w = b.length + 1
  const d = new Array<number>((a.length + 1) * w).fill(0)
  for (let i = 0; i <= a.length; i++) d[i * w] = i
  for (let j = 0; j <= b.length; j++) d[j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min(d[(i - 1) * w + j]! + 1, d[i * w + j - 1]! + 1, d[(i - 1) * w + j - 1]! + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[(i - 2) * w + j - 2]! + 1)
      d[i * w + j] = v
    }
  }
  return d[a.length * w + b.length]!
}

let rows = [0, 1, 2].map(() => new Uint8Array(512))
/**
 * Whether `editDistance` is at most `max`, which has to be small. A lesson asks this some hundred
 * thousand times, so it looks only at what can still matter and makes no lists of its own.
 */
export function isWithin(a: string[], b: string[], max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false
  // What both have in common at the ends decides nothing.
  let s = 0
  let [x, y] = [a.length, b.length]
  while (s < x && s < y && a[s] === b[s]) s++
  while (x > s && y > s && a[x - 1] === b[y - 1]) { x--; y-- }
  x -= s
  y -= s
  if (Math.max(x, y) <= max) return true
  if (y + 2 > rows[0]!.length) rows = rows.map(() => new Uint8Array(y * 2))
  const far = max + 1
  let [before, last, row] = rows as [Uint8Array, Uint8Array, Uint8Array]
  for (let j = 0; j <= Math.min(far, y); j++) last[j] = j
  let least = 0
  for (let i = 1; i <= x; i++) {
    const from = Math.max(1, i - max)
    const to = Math.min(y, i + max)
    const c = a[s + i - 1]
    const c1 = a[s + i - 2]
    let left = from === 1 ? Math.min(i, far) : far
    row[from - 1] = left
    let here = left
    for (let j = from; j <= to; j++) {
      const d = b[s + j - 1]
      let v = last[j - 1]! + (c === d ? 0 : 1)
      if (last[j]! + 1 < v) v = last[j]! + 1
      if (left + 1 < v) v = left + 1
      if (i > 1 && j > 1 && c === b[s + j - 2] && c1 === d && before[j - 2]! + 1 < v) v = before[j - 2]! + 1
      if (v > far) v = far
      row[j] = left = v
      if (v < here) here = v
    }
    row[to + 1] = far
    // Two rows, because swapped neighbours reach back over one.
    if (here > max && least > max) return false
    least = here
    const free = before
    before = last
    last = row
    row = free
  }
  return last[y]! <= max
}

export const scriptOf = (lang: string): Script => getLanguage(lang).script

const HAN = /\p{Script=Han}/u
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u
const HANGUL = /\p{Script=Hangul}/u

/**
 * Units in which typos are counted, and how many are forgiven for an answer of that length.
 * Short words are a letter away from too many others, so `swapOnly` forgives nothing but two
 * neighbours that changed places. A word list that can tell a real word from a typo allows more.
 */
export function typoUnits(normalized: string, wordList = false): { units: string[]; allowed: number; swapOnly?: boolean } {
  if (HAN.test(normalized)) return { units: graphemes(normalized), allowed: 0 }
  if (KANA.test(normalized)) {
    const units = graphemes(normalized.replace(/ /g, ''))
    return { units, allowed: units.length >= 5 ? 1 : 0 }
  }
  if (HANGUL.test(normalized)) {
    const units = [...normalized.replace(/ /g, '').normalize('NFD')]
    return { units, allowed: units.length >= 6 ? 1 : 0 }
  }
  const units = graphemes(normalized)
  const n = units.filter((c) => c !== ' ').length
  if (n <= 3) return { units, allowed: 0 }
  // In Arabic and Hebrew two letters that changed places are another word: "كتاب" is a book, "كاتب" a writer.
  if (n <= 5 && !wordList && /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(normalized)) return { units, allowed: 0 }
  if (n <= (wordList ? 4 : 5)) return { units, allowed: 1, swapOnly: true }
  return { units, allowed: n <= 7 ? 1 : 2 }
}

/** Whether `typed` is close enough to be a slip of the finger, and how far away it is. */
export function slip(target: string, typed: string, wordList = false): number | null {
  const a = typoUnits(target, wordList)
  if (!a.allowed) return null
  const b = typoUnits(typed)
  const d = editDistance(a.units, b.units)
  if (d > a.allowed || (a.swapOnly && a.units.length !== b.units.length)) return null
  if (a.swapOnly && [...a.units].sort().join() !== [...b.units].sort().join()) return null
  return d
}

const ENDS = /[.!?…。！？؟۔]["»”)」』）\u200E\u200F\u2069]*$/
/**
 * "awkward: неловкий"; after "How are you?" a colon would be one mark too many. `colon` is written
 * the way the language of the sentence does it: " : " in French, "：" in Chinese.
 */
export const asPair = (term: string, translation: string, colon = ': '): string => `${term}${ENDS.test(term) ? ' - ' : colon}${translation}`
/** Ends with exactly one mark. */
export const asSentence = (s: string, stop = '.'): string => (ENDS.test(s) ? s : `${s}${stop}`)

const RTL_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}]/u
const LTR_LETTER = /(?![\p{Script=Arabic}\p{Script=Hebrew}])\p{L}/u
export const isRtlText = (s: string): boolean => RTL_LETTER.test(s)
/**
 * A word written in the other direction than the sentence around it would turn the marks next to it
 * as well: "كتاب (1)". Invisible signs keep it apart, also in Telegram's messages.
 */
export const isolate = (value: string, rtl: boolean): string => (value.includes('\n') || !(rtl ? LTR_LETTER : RTL_LETTER).test(value) ? value : `\u2068${value}\u2069`)

const COMMAS: Record<string, string> = { ja: '、', zh: '，', ar: '، ', fa: '، ', ur: '، ' }
/** Several words of one language in a row: "dog, hound", "狗，犬". `splitTranslations` takes them apart again. */
export const commaOf = (lang: string): string => COMMAS[lang] ?? ', '
export const joinWords = (words: string[], lang: string): string => words.join(commaOf(lang))
/** Between a number and its word, where the two are written apart. Japanese leaves no space. */
export const afterNumber = (lang: string): string => (lang === 'ja' ? '' : ' ')
/** A space between a label and what follows, unless a full-width mark already leaves room for it. */
export const gapAfter = (label: string): string => (/[：。，、！？]$/u.test(label) ? '' : ' ')
/** The mark after a question, with the space French puts in front of it. */
export const questionMark = (lang: string): string => ({ fr: '\u202F?', ar: '؟', zh: '？', ja: '？' } as Record<string, string>)[lang] ?? '?'
/** Short texts without a full stop of their own, one after the other. Empty ones are left out. */
export const joinSentences = (list: string[], lang: string): string => list.filter(Boolean).join(lang === 'ja' || lang === 'zh' ? '。' : '. ')

/** Splits user input such as "dog, hound; pooch" into separate translations. */
export function splitTranslations(s: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (const ch of s) {
    if (ch === '(' || ch === '（') depth++
    if (ch === ')' || ch === '）') depth = Math.max(0, depth - 1)
    if (depth === 0 && /[,;/，、؛،；]/.test(ch)) { out.push(cur); cur = '' } else cur += ch
  }
  out.push(cur)
  const seen = new Set<string>()
  return out.map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => {
    const k = x.toLowerCase()
    if (!x || seen.has(k)) return false
    seen.add(k)
    return true
  })
}
