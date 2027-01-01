// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { INTERFACE } from './i18n/list.ts'
import { getLanguage, type Script } from './languages.ts'
import { repairLetters } from './lookalikes.ts'
import { splitTranslations } from './text.ts'

export interface ParsedLine {
  term: string
  translations: string[]
  example: string
  reading: string
  /** The line could be read in another way, so the user should have a look. */
  doubt: boolean
  /** What separated the word from its translation; empty when there is none. */
  by: '' | 'table' | 'strong' | 'script' | 'comma' | 'loose'
  /** Number of the line in the pasted text, for corrections. */
  line: number
}

const INVISIBLE = /[\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g
const LETTERS: Record<Script, RegExp> = {
  latin: /\p{Script=Latin}/u, cyrillic: /\p{Script=Cyrillic}/u, greek: /\p{Script=Greek}/u, arabic: /\p{Script=Arabic}/u, hebrew: /\p{Script=Hebrew}/u,
  devanagari: /\p{Script=Devanagari}/u, bengali: /\p{Script=Bengali}/u, tamil: /\p{Script=Tamil}/u, thai: /\p{Script=Thai}/u, georgian: /\p{Script=Georgian}/u,
  armenian: /\p{Script=Armenian}/u, hangul: /\p{Script=Hangul}/u, japanese: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/u, han: /\p{Script=Han}/u,
}
/** How many letters of the text belong to the script. */
const share = (s: string, re: RegExp) => {
  const all = [...s].filter((c) => /\p{L}/u.test(c))
  return all.length ? all.filter((c) => re.test(c)).length / all.length : 0
}

/** The same for the script of a language; a text without letters fits everywhere. */
export const shareOf = (s: string, script: Script): number => (/\p{L}/u.test(s) ? share(s, LETTERS[script]) : 1)

/** Splits a row of a table, with "quoted, cells" and doubled quotes inside them. */
export function splitCells(line: string, separator: string): string[] {
  const out: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cell += '"'; i++ } else if (c === '"') quoted = false; else cell += c
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = '' } else if (c === separator) { out.push(cell); cell = '' } else cell += c
  }
  out.push(cell)
  return out.map((x) => x.trim())
}

// "word - translation", "word -translation", "word: translation", "word → translation"…
const STRONG = /\s+[-–—―=→|]+\s+|\s*(?:=|→|⇒|\||＝|－|｜)\s*|\s*[–—]+\s*|\s*:\s+|\s*：\s*/
const LOOSE = /\s+[-―]+(?=\S)|(?<=\S)[-―]+\s+/
const HEADS = Object.values(INTERFACE).map((x) => x.table.map((s) => s.toLowerCase()) as [string, string])
/** Our own tables begin with these words, whichever language wrote them; other programs use a few more. */
const HEADERS = new Set([...HEADS.map(([word]) => word), 'term', 'front', 'термин', 'english', 'spanish', 'german', 'french'])
const TITLES = new Set([...HEADS.map(([, translation]) => translation), 'meaning', 'back', 'definition', 'значение'])

/** Takes "[wɜːd]" and "/wɜːd/" out of the word: nobody should have to type them in an answer. */
function withoutSound(term: string, script: Script): { term: string; reading: string } {
  let reading = ''
  const take = (s: string, re: RegExp) => s.replace(re, (_, inner: string) => { reading ||= inner.trim(); return ' ' })
  let out = take(term, /\[([^\]]*)\]/g)
  out = take(out, /(?<=\s)\/([^/]+)\/(?=\s|$)/g)
  // 犬 (いぬ), 狗（gǒu）: in these scripts brackets after a word hold its reading.
  if (script === 'japanese' || script === 'han') out = take(out, /[(（]([\p{Script=Hiragana}\p{Script=Katakana}ー\p{Script=Latin}\p{M}\s]+)[)）]/gu)
  out = out.replace(/\s+/g, ' ').trim()
  return out ? { term: out, reading } : { term: term.trim(), reading: '' }
}

/**
 * Reads a pasted list: one word per line, with a translation, with an example, as a table from a
 * spreadsheet, or just the words. Knowing both languages helps where no separator does.
 */
export function parseWordList(text: string, langs?: { lang: string; base: string }): ParsedLine[] {
  const script = langs ? getLanguage(langs.lang).script : 'latin'
  const own = LETTERS[script]
  const other = langs ? LETTERS[getLanguage(langs.base).script] : null
  /** Two alphabets: the border between them separates the word from its translation. */
  const twoScripts = !!langs && script !== getLanguage(langs.base).script
  const lines = text.split(/\r?\n/).map((raw, line) => ({ line, text: raw.replace(INVISIBLE, '').replace(/^\s*(?:[-*•·–—]\s+|・\s*|[\u2460-\u2473\u2776-\u277F]\s*|\p{Nd}{1,3}(?:[.)]\s+|[、．]\s*))/u, '').trim() })).filter((x) => x.text)
  // Before anything is cut where the alphabet changes: a Latin "c" in "cовершенно" is no border.
  if (langs) for (const l of lines) l.text = repairLetters(l.text, langs.lang, langs.base)

  // One comma in a single line may belong to a phrase; the same commas in every line make a table.
  const regular = (sep: string) => {
    const n = lines.map((l) => splitCells(l.text, sep).length)
    return n.filter((x) => x >= 2 && x === n[0]).length >= Math.max(2, lines.length * 0.7) ? n[0]! : 0
  }
  const commas = regular(',')
  const semicolons = regular(';')

  const out: ParsedLine[] = []
  for (const [at, { line, text: s }] of lines.entries()) {
    let cells: string[] | null = null
    let table = false
    let by: ParsedLine['by'] = ''
    let doubt = false
    if (s.includes('\t')) { cells = s.split(/\t+/); table = true }
    else if (/(?:^|[,;])\s*"(?:[^"]|"")*"\s*(?:[,;]|$)/.test(s) && /^"|[,;]\s*"/.test(s)) {
      // What stands between the quoted cells tells the separator, not what is inside them.
      const between = s.replace(/"(?:[^"]|"")*"/g, '')
      cells = splitCells(s, between.includes(';') && (!between.includes(',') || /"\s*;|;\s*"/.test(s)) ? ';' : ',')
      table = true
    }
    if (!cells) { const p = s.split(STRONG); if (p.length > 1 && p[0]!.trim()) { cells = p; by = 'strong' } }
    if (!cells && semicolons) { cells = splitCells(s, ';'); table = true }
    if (!cells && twoScripts && (cells = byScript(s, own, other!))) by = /[,;]/.test(s) ? 'comma' : 'script'
    if (!cells && commas) { cells = splitCells(s, ','); table = true; by = 'comma' }
    if (!cells) { const p = s.split(LOOSE); if (p.length === 2 && p[0]!.trim() && p[1]!.trim()) { cells = p; by = 'loose' } }
    // "word;translation" is what spreadsheets export.
    if (!cells && s.includes(';')) { const p = s.split(/;(.*)/s).slice(0, 2); if (p[0]!.trim()) { cells = p; by = 'comma' } }
    if (!cells && /[；؛]/.test(s)) { const p = s.split(/[；؛](.*)/s).slice(0, 2); if (p[0]!.trim()) { cells = p; by = 'comma' } }
    // "苹果，香蕉，梨" may be three words or a phrase.
    if (!cells && /[，、،]/.test(s)) doubt = true
    if (!cells && s.includes(',')) {
      const p = splitCells(s, ',')
      // "casa, house" in a single line is probably a pair, "ni fu, ni fa" probably not.
      if (p.length === 2 && langs && p.every((x) => x && x.split(/\s+/).length === 1)) { cells = p; by = 'comma' }
      doubt = true
    }
    cells ??= [s]
    // The apostrophe is put there by our own export, see export.ts.
    const clean = cells.map((c) => c.replace(/^"(.*)"$/s, '$1').trim().replace(/(^|;\s*)'(?=[=+\-@＝＋－＠])/g, '$1'))
    if (at === 0 && table && HEADERS.has(clean[0]!.toLowerCase()) && (clean.length < 2 || TITLES.has(clean[1]!.toLowerCase()))) continue
    let [first = '', second = ''] = clean
    const rest = table ? clean[2] ?? '' : clean.slice(2).join(' - ')
    // Chinese characters belong to Japanese as well, and then the order says what is what.
    if (twoScripts && second && share(first, other!) > 0.6 && share(second, own) > 0.6 && !(share(first, own) > 0.6 && share(second, other!) > 0.6)) [first, second] = [second, first]
    // Now each side has its language, and that settles what the letters alone could not.
    if (langs) [first, second] = [repairLetters(first, langs.lang), repairLetters(second, langs.base)]
    const { term, reading } = withoutSound(unquoted(first), script)
    if (!/[\p{L}\p{N}]/u.test(term)) continue
    if (twoScripts && share(term, own) < 0.5) doubt = true
    if (twoScripts && second && share(second, other!) < 0.5) doubt = true
    if (!second && term.split(/\s+/).length > 5) doubt = true
    out.push({ term, translations: splitTranslations(unquoted(second)), example: rest.trim(), reading, doubt, by: second ? by || 'table' : '', line })
  }
  return out
}

/** "perro собака", "casa, дом" and "собака perro": cut where the alphabet changes once. */
function byScript(s: string, own: RegExp, other: RegExp): string[] | null {
  const words = s.split(/(\s+)/)
  const kind = (w: string) => { const l = [...w].find((c) => /\p{L}/u.test(c)); return !l ? null : own.test(l) ? 'own' : other.test(l) ? 'other' : null }
  const kinds = words.map(kind)
  const first = kinds.find((k) => k !== null)
  const cut = kinds.findIndex((k) => k !== null && k !== first)
  if (!first || cut < 0 || kinds.slice(cut).some((k) => k === first)) {
    // No space at the border: "犬собака".
    const m = cut < 0 ? [...s].findIndex((c, i) => i > 0 && /\p{L}/u.test(c) && kind(c) !== null && kind(c) !== first) : -1
    return m > 0 ? [s.slice(0, m), s.slice(m)].map(trimEdges) : null
  }
  // An opening bracket belongs to what follows it.
  return [words.slice(0, cut).join(''), words.slice(cut).join('')].map(trimEdges)
}
const trimEdges = (x: string) => inBrackets(x.replace(/^[\s,;:，；：、،؛\-–—=|]+|[\s,;:，；：、،؛\-–—=|]+$/g, '').replace(/[(（]$/, '').trim())
/** "hello（你好）" was cut in front of its second half. */
const inBrackets = (x: string) => (/^[^(（]*[)）]$/.test(x) ? x.slice(0, -1).trim() : /^[(（][^()（）]*[)）]$/.test(x) ? x.slice(1, -1).trim() : x)
const QUOTED = /^(?:「([^「」]+)」|『([^『』]+)』|«\s*([^«»]+?)\s*»|“([^“”]+)”|„([^„“”]+)[“”])$/u
/** A word that stands in quotation marks as a whole: 「猫」, « chat ». */
const unquoted = (x: string) => { const m = QUOTED.exec(x); return m ? m.slice(1).find(Boolean)!.trim() : x }
