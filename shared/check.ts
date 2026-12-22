// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { sameEnglish } from './english.ts'
import { getLanguage } from './languages.ts'
import { editDistance, foldAccents, graphemes, hiragana, isWithin, normalize, slip, typoUnits } from './text.ts'

export type VerdictKind =
  | 'exact' | 'usage' | 'form' | 'typo' | 'accent' | 'article' | 'appeal'
  | 'wrong' | 'wrong-article' | 'other-word' | 'real-word'
export interface Verdict {
  ok: boolean
  kind: VerdictKind
  /** The accepted answer closest to what was typed, as the user wrote it in the list. */
  best: string
}

/**
 * What a word list knows about the words of an answer. The phone has no word list, so the server
 * sends this along with the exercise. Keys and values are normalised single words.
 */
export interface Hints {
  /** Other forms of the same word: accepted, with a note. */
  forms: Record<string, string[]>
  /** Different real words that would otherwise pass for a typo. */
  near: Record<string, string[]>
}

const PARENS = /\s*[(（]([^)）]*)[)）]\s*/g
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u

// Dictionaries write "скучать по кому-то" or "look forward to sth": the placeholder explains how
// the word is used and is not part of what has to be remembered.
const PLACEHOLDER: Record<string, RegExp> = {
  ru: /(?:(?:^|\s)(?:в|во|на|о|об|обо|от|по|под|при|про|с|со|у|к|ко|за|из|до|для|над|перед|через|без))?(?:^|\s)(?:кто|кого|кому|кем|ком|что|чего|чему|чем|чём|какой|каком|куда|где)-(?:то|либо|нибудь|л|н)\.?(?=\s|$)/giu,
  en: /(?:^|\s)(?:something|someone|somebody|sth|smth|sb|smb|sb's|one's)\.?(?=\s|$)/giu,
  de: /^sich(?=\s)|(?:^|\s)(?:etwas|jemand|jemanden|jemandem|etw|jmd|jmdn|jmdm|jdn|jdm)\.?(?=\s|$)/giu,
  es: /(?:(?:^|\s)a)?(?:^|\s)(?:algo|alguien|alg)\.?(?=\s|$)/giu,
  fr: /^(?:se\s|s['’])|(?:^|\s)(?:quelque chose|quelqu['’]un|qqch|qch|qqn|qn)\.?(?=\s|$)/giu,
  it: /(?:^|\s)(?:qualcosa|qualcuno|qc|qn|qcn|qlcu|qlco)\.?(?=\s|$)/giu,
  pt: /(?:(?:^|\s)a)?(?:^|\s)(?:algo|alguém|alguma coisa)\.?(?=\s|$)/giu,
  ar: /(?:^|\s)(?:شيئا|شيئًا|شيء ما|شخصا|شخصًا|شخص ما|أحدا|أحدًا|أحدهم)(?=\s|$)|\s(?:بـ|لـ|بِ|لِ|ب|ل|في|على|إلى|عن|من)$/gu,
  zh: /某(?:人|事|物|地)|[〜～~…]+/gu,
  ja: /(?:(?:誰か|何か|[〜～~…]+)(?:を|に|が|と|の|から|へ|で)?)/gu,
}
/** The answer without its placeholders, or null when there are none or nothing would be left. */
export function withoutPlaceholder(answer: string, lang: string): string | null {
  const re = PLACEHOLDER[lang]
  if (!re) return null
  const out = answer.replace(re, ' ').replace(/\s+/g, ' ').trim()
  return out && out !== answer.trim() && out.length >= 2 ? out : null
}

/**
 * "лук (оружие)" is answered by "лук" as well as by "лук оружие".
 * For Chinese and Japanese the brackets usually hold the reading, so "犬 (いぬ)" also accepts "いぬ".
 */
export function variants(answer: string): string[] {
  const out = [answer]
  if (/[(（]/.test(answer)) {
    const bare = answer.replace(PARENS, ' ').trim()
    if (bare) out.push(bare)
    if (bare && CJK.test(bare)) for (const m of answer.matchAll(PARENS)) if (m[1]?.trim()) out.push(m[1].trim())
  }
  return out
}

const compact = (s: string) => s.replace(/ /g, '')

/** "cœur" is typed as "coeur" wherever the keyboard has no œ. */
const apart = (s: string) => s.replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ĳ/g, 'ij')
/** Two ways to seat a hamza, both in use: "مسؤول" and "مسئول". */
const hamza = (s: string) => s.replace(/[ؤئ]/g, 'ء')
const KANA_ONLY = /^[\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u
/** 食べます for 食べる and 書きます for 書く. Without a dictionary both ways to say it of a る-verb count. */
function polite(verb: string): string[] {
  const I: Record<string, string> = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' }
  if (/する$/.test(verb)) return [verb.replace(/する$/, 'します')]
  const end = verb.at(-1)!
  const stem = verb.slice(0, -1)
  return !I[end] || !stem ? [] : [`${stem}${I[end]}ます`, ...(end === 'る' ? [`${stem}ます`] : [])]
}
/** What an adjective or a verb made of a noun carries at its end: 静かな, 勉強する, 便宜的. */
const TAIL: Record<string, RegExp> = { ja: /(?<=[\p{Script=Han}\p{Script=Katakana}ー].*)(?:な|だ|の|する)$/u, zh: /(?<=.)[的地]$/u }
function sameEastern(want: string, got: string, lang: string): 'same' | 'form' | null {
  const bare = (s: string) => s.replace(TAIL[lang]!, '')
  if (lang === 'ja' && KANA_ONLY.test(want) && KANA_ONLY.test(got) && hiragana(want) === hiragana(got)) return 'same'
  // 目的 is no 目: the ending goes only where the other text has none.
  if (want !== got && (bare(want) === got || bare(got) === want) && !/^[目标標]的$/u.test(want) && !/^[目标標]的$/u.test(got)) return 'same'
  return lang === 'ja' && (polite(want).includes(got) || polite(got).includes(want)) ? 'form' : null
}

/** German typists write "ueber" and "strasse" for "über" and "Straße"; both spellings are correct. */
const germanAscii = (s: string) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')

/** Like `normalize`, but keeps "l'eau" apart as two words, so that the article can be judged. */
export function normAnswer(s: string, lang: string): string {
  const { elided } = getLanguage(lang)
  if (elided) s = s.replace(new RegExp(`(?<![\\p{L}\\p{M}])(${elided.join('|')})['’ʼ]\\s*(?=\\p{L})`, 'giu'), '$1 ')
  return normalize(s, lang)
}

function splitArticle(s: string, articles: string[]): [string, string] {
  const i = s.indexOf(' ')
  if (i > 0 && articles.includes(s.slice(0, i))) return [s.slice(0, i), s.slice(i + 1)]
  return ['', s]
}
const sameGender = (a: string, b: string, genders: Record<string, string> = {}) =>
  a === b || [...(genders[a] ?? '')].some((g) => (genders[b] ?? '').includes(g))

const digits = (s: string) => s.replace(/\P{Nd}/gu, '')

/** Prefixes that turn a word into another one, often into its opposite. One-letter ones are left to the word list. */
const PREFIXES: Record<string, string[]> = {
  ru: ['не', 'ни', 'без', 'бес', 'вы', 'за', 'на', 'по', 'под', 'при', 'про', 'пере', 'раз', 'рас', 'от', 'об', 'до', 'из', 'ис', 'воз', 'вос', 'анти'],
  uk: ['не', 'без', 'ви', 'за', 'на', 'по', 'під', 'при', 'про', 'пере', 'роз', 'від', 'об', 'до'],
  be: ['не', 'ня', 'без', 'вы', 'за', 'на', 'па', 'пад', 'пры', 'пра', 'пера', 'раз'],
  bg: ['не', 'без', 'из', 'за', 'на', 'по', 'под', 'при', 'про', 'пре', 'раз', 'от', 'до'],
  en: ['un', 'dis', 'in', 'im', 'il', 'ir', 're', 'non', 'mis', 'de', 'pre', 'over', 'under', 'out', 'anti'],
  de: ['un', 'ent', 'ver', 'be', 'er', 'zer', 'miss', 'aus', 'an', 'ab', 'auf', 'ein', 'vor', 'zu', 'um', 'mit', 'nach'],
  nl: ['on', 'ont', 'ver', 'be', 'her', 'uit', 'aan', 'af', 'op', 'in', 'om', 'mis'],
  fr: ['dé', 'dés', 'in', 'im', 'ir', 'il', 'mal', 'mé', 're', 'ré', 'pré', 'sur', 'sous', 'non', 'anti', 'en', 'em', 'par', 'con', 'com'],
  es: ['des', 'in', 'im', 'ir', 'anti', 're', 'pre', 'sub', 'sobre', 'contra', 'mal', 'en', 'em', 'con', 'ex', 'dis'],
  it: ['dis', 'in', 'im', 'ir', 'il', 'anti', 'ri', 're', 'pre', 'stra', 'sotto', 'sopra', 'mal', 'non', 'con', 'ex'],
  sv: ['o', 'miss', 'van', 'av', 'an', 'be', 'för', 'in', 'ut', 'upp'],
  pl: ['nie', 'bez', 'wy', 'za', 'na', 'po', 'pod', 'przy', 'prze', 'roz', 'od', 'do'],
  cs: ['ne', 'bez', 'vy', 'za', 'na', 'po', 'pod', 'při', 'pře', 'roz', 'od', 'do'],
  sk: ['ne', 'bez', 'vy', 'za', 'na', 'po', 'pod', 'pri', 'pre', 'roz', 'od', 'do'],
}
const COMMON_PREFIXES = ['un', 'in', 'im', 'ir', 'dis', 'des', 're', 'non', 'ne', 'anti', 'mé', 'mal', 'pre']
/** One of the two words is the other one with a prefix: "счастье" and "несчастье". */
export function differByPrefix(a: string, b: string, lang: string): boolean {
  const [short, long] = a.length < b.length ? [a, b] : [b, a]
  if (short.length < 2 || !long.endsWith(short)) return false
  const extra = long.slice(0, long.length - short.length)
  return (PREFIXES[lang] ?? COMMON_PREFIXES).includes(extra)
}

/**
 * Judges a typed answer the way a kind but honest teacher would.
 * @param accepted every answer that counts as right
 * @param others   answers that belong to other words of the course; a typo that lands on one of them is a mistake
 * @param hints    what a word list knows about the accepted answers, when there is one
 */
export function checkAnswer(input: string, accepted: string[], lang: string, others: string[] = [], hints?: Hints): Verdict {
  const first = accepted[0] ?? ''
  const given = normAnswer(input, lang)
  if (!given) return { ok: false, kind: 'wrong', best: first }

  const whole = judge(given, accepted, lang, others, hints)
  if (whole.ok) return whole
  // "dog, hound" is fine when every listed part is right.
  const parts = input.split(/[,;/،、，]/).map((p) => p.trim()).filter(Boolean)
  if (parts.length > 1) {
    const verdicts = parts.map((p) => judge(normAnswer(p, lang), accepted, lang, others, hints))
    if (verdicts.every((v) => v.ok)) return verdicts.find((v) => v.kind !== 'exact') ?? verdicts[0]!
  }
  return whole
}

type Token = 'same' | 'accent' | 'form' | 'real' | 'wrong' | { typos: number }

/** Compares one word of the answer with the word expected in its place. */
function compareWord(want: string, got: string, lang: string, hints?: Hints): Token {
  if (want === got || (lang === 'de' && germanAscii(want) === germanAscii(got)) || apart(want) === apart(got)) return 'same'
  if (lang === 'ja' || lang === 'zh') { const r = sameEastern(want, got, lang); if (r) return r }
  if (lang === 'ar' && hamza(want) === hamza(got)) return 'accent'
  const forms = hints?.forms[want]
  if (forms?.includes(got) || (lang === 'ja' && forms?.some((f) => hiragana(f) === hiragana(got)))) return 'form'
  // "the" is a part of the word in Arabic: "الكتاب" is "كتاب".
  if (lang === 'ar' && want.length > 1 && got.length > 1 && (got === `ال${want}` || want === `ال${got}`)) return 'form'
  if (hints?.near[want]?.includes(got)) return 'real'
  if (foldAccents(want) === foldAccents(got)) return 'accent'
  if (differByPrefix(want, got, lang)) return 'real'
  if (digits(want) !== digits(got)) return 'wrong'
  const known = !!hints?.near[want]
  const typos = [slip(want, got, known), slip(foldAccents(want), foldAccents(got), known)].filter((x) => x !== null)
  return typos.length ? { typos: Math.min(...typos) } : 'wrong'
}

interface Compared { kind: 'exact' | 'accent' | 'form' | 'typo' | 'real' | 'wrong'; typos: number }
function compare(want: string, got: string, lang: string, hints?: Hints): Compared {
  const a = want.split(' ')
  const b = got.split(' ')
  if (a.length !== b.length) {
    if (foldAccents(compact(want)) === foldAccents(compact(got))) return { kind: 'accent', typos: 0 }
    // A missing word is a mistake; a missing or extra space is not.
    const inside = (x: string[], y: string[]) => { let i = 0; for (const w of y) if (w === x[i]) i++; return i === x.length }
    if (inside(a, b) || inside(b, a) || digits(want) !== digits(got)) return { kind: 'wrong', typos: 0 }
    const d = slip(compact(want), compact(got))
    return d === null ? { kind: 'wrong', typos: 0 } : { kind: 'typo', typos: Math.max(1, d) }
  }
  let typos = 0
  let kind: Compared['kind'] = 'exact'
  for (let i = 0; i < a.length; i++) {
    const t = compareWord(a[i]!, b[i]!, lang, hints)
    if (t === 'real' || t === 'wrong') return { kind: t, typos: 0 }
    if (typeof t === 'object') { typos += t.typos; kind = 'typo' } else if (t === 'form' && kind !== 'typo') kind = 'form'
    else if (t === 'accent' && kind === 'exact') kind = 'accent'
  }
  return typos > 2 ? { kind: 'wrong', typos } : { kind, typos }
}

interface Candidate { show: string; norm: string; usage?: boolean }

function judge(given: string, accepted: string[], lang: string, others: string[], hints?: Hints): Verdict {
  const { articles = [], genderedArticles = false, genders } = getLanguage(lang)
  const candidates: Candidate[] = accepted.flatMap((a) => variants(a).flatMap((v) => {
    const short = withoutPlaceholder(v, lang)
    return [{ show: a, norm: normAnswer(v, lang) }, ...(short ? [{ show: a, norm: normAnswer(short, lang), usage: true }] : [])]
  })).filter((c) => c.norm)
  const best = candidates[0]?.show ?? ''
  const right = (c: Candidate): Verdict => ({ ok: true, kind: c.usage ? 'usage' : 'exact', best: c.show })

  for (const c of candidates) {
    if (c.norm === given || compact(c.norm) === compact(given)) return right(c)
    if (lang === 'de' && germanAscii(c.norm) === germanAscii(given)) return right(c)
    if (lang === 'en' && sameEnglish(c.norm) === sameEnglish(given)) return right(c)
  }

  const otherNorms = new Set<string>()
  for (const o of others) for (const v of variants(o)) {
    const n = normAnswer(v, lang)
    if (n) { otherNorms.add(n); otherNorms.add(splitArticle(n, articles)[1]) }
  }
  for (const c of candidates) { otherNorms.delete(c.norm); otherNorms.delete(splitArticle(c.norm, articles)[1]) }

  const [givenArticle, givenBody] = splitArticle(given, articles)
  if (otherNorms.has(given) || otherNorms.has(givenBody)) {
    return { ok: false, kind: 'other-word', best: closest(given, candidates) ?? best }
  }

  let typo: { show: string; dist: number } | null = null
  let accent: string | null = null
  let form: string | null = null
  let real: string | null = null
  for (const c of candidates) {
    const [article, body] = splitArticle(c.norm, articles)
    const r = compare(body, givenBody, lang, hints)
    const same = r.kind === 'exact' || (lang === 'en' && sameEnglish(body) === sameEnglish(givenBody))
    if (genderedArticles && article && givenArticle && !sameGender(article, givenArticle, genders)) {
      if (same) return { ok: false, kind: 'wrong-article', best: c.show }
      continue
    }
    // A left-out gendered article is forgiven but mentioned; "the", "a" and "to" are never required.
    if (same) return genderedArticles && article && !givenArticle ? { ok: true, kind: 'article', best: c.show } : right(c)
    if (r.kind === 'accent') accent ??= c.show
    else if (r.kind === 'form') form ??= c.show
    else if (r.kind === 'real') real ??= c.show
    else if (r.kind === 'typo' && (!typo || r.typos < typo.dist)) typo = { show: c.show, dist: r.typos }
  }
  if (form) return { ok: true, kind: 'form', best: form }
  if (accent) return { ok: true, kind: 'accent', best: accent }
  // A real word next to one accepted answer is never a typo of another one.
  if (real) return { ok: false, kind: 'real-word', best: real }
  if (typo) return { ok: true, kind: 'typo', best: typo.show }
  return { ok: false, kind: 'wrong', best: closest(given, candidates) ?? best }
}

function closest(given: string, candidates: { show: string; norm: string }[]): string | null {
  let out: string | null = null
  let min = Infinity
  for (const c of candidates) {
    const d = editDistance(typoUnits(given).units, typoUnits(c.norm).units)
    // Prefer the first listed answer unless another one is clearly what the user was going for.
    if (d < min && (out === null || d <= 2)) { min = d; out = c.show }
  }
  return out
}

/** Keeps only those other answers that a forgiven typo could possibly reach. */
export function nearbyOthers(accepted: string[], others: string[], lang: string): string[] {
  // Every change of a letter changes at most two marks, so most words are out at a glance.
  const marks = (u: string[]) => { let m = 0; for (const c of u) m |= 1 << (c.codePointAt(0)! & 31); return m }
  const far = (x: number) => { let n = 0; for (; x; x &= x - 1) n++; return n > 8 }
  const acc = accepted.flatMap((a) => variants(a)).map((a) => [...foldAccents(normalize(a, lang))]).map((u) => ({ u, m: marks(u) }))
  const accSet = new Set(accepted.flatMap((a) => variants(a)).map((a) => normalize(a, lang)))
  const out = new Set<string>()
  let work = 0
  for (const o of others) for (const v of variants(o)) {
    const n = normalize(v, lang)
    if (!n || accSet.has(n)) continue
    const u = [...foldAccents(n)]
    // Enough for five thousand ordinary words with a handful of answers; a list of long sentences has no near misses.
    if ((work += u.length * acc.length) > 2_000_000) return [...out]
    const m = marks(u)
    if (acc.some((a) => !far(a.m ^ m) && isWithin(a.u, u, 4))) out.add(v)
  }
  return [...out]
}

/** The single words of all accepted answers, for which hints are worth having. */
export function answerWords(accepted: string[], lang: string): string[] {
  const { articles = [] } = getLanguage(lang)
  const out = new Set<string>()
  for (const a of accepted) for (const v of variants(a)) for (const w of splitArticle(normAnswer(v, lang), articles)[1].split(' ')) if (graphemes(w).length >= (lang === 'ja' ? 1 : 2)) out.add(w)
  return [...out]
}
