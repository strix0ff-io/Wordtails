// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { normalize, splitTranslations } from '../shared/text.ts'
import { list, text } from './outside.ts'

// Phones like to begin a text with a capital. It is taken off a new word only when the translation
// service writes the word small: a needless capital looks untidy, "american" teaches a wrong
// spelling. For the same reason "american" gets the capital the service writes it with. Nothing here
// needs the language data of "npm run data".

/** Ends like a sentence. */
export const END = /[.!?…。！？؟]["»”)]*$/
const isCapital = (s: string) => /^\P{L}*\p{Lu}/u.test(s)

/** What a dictionary answer says about the spelling of the word that was asked for. */
export interface Written {
  /** There was a dictionary answer at all. */
  dict: boolean
  /** The word as it is written there, "umbrella" or "Turkey". Empty when only others are named. */
  forms: string[]
  /** For German: the translations it has as a word written small, that is, as no noun. */
  small?: string[]
}

/** Reads the undocumented fields of the answer; whatever is missing or odd is no evidence. */
export function writtenIn(dict: unknown, word: string, lang: string): Written {
  const entries = list(dict)
  const n = normalize(word, lang)
  const names = entries.flatMap((d) => [d.base_form, ...list(d.entry).flatMap((e) => (Array.isArray(e.reverse_translation) ? e.reverse_translation as unknown[] : []))]).map(text)
  // "IT" is not a way to write "it".
  const forms = [...new Set(names.filter((x) => x && normalize(x, lang) === n && !/\p{L}\p{Lu}/u.test(x)))]
  if (lang !== 'de') return { dict: entries.length > 0, forms }
  return { dict: entries.length > 0, forms, small: entries.filter((d) => text(d.base_form) && !isCapital(text(d.base_form))).flatMap((d) => list(d.entry).map((e) => text(e.word)).filter(Boolean)).slice(0, 80) }
}
/** Kept answers of older versions lack it. */
export const isWritten = (x: unknown): x is Written => !!x && typeof x === 'object' && Array.isArray((x as Written).forms)

/** The word is written with a capital only. */
export const isName = (w: Written): boolean => w.forms.length > 0 && w.forms.every(isCapital)
/**
 * The word is written small; null when nobody says so or otherwise. German nouns have a capital, and
 * nearly every verb and adjective can become one: "Essen" is "еда", "essen" is "есть". So there
 * only the translation tells them apart.
 */
export function isSmall(w: Written, lang: string, base: string, translations: string[]): boolean | null {
  if (lang !== 'de') return w.forms.length ? !w.forms.some(isCapital) : null
  const key = (s: string) => { const n = normalize(s, base); return base === 'en' ? n.replace(/^to /, '') : n }
  const small = new Set(w.small?.map(key))
  return translations.flatMap(splitTranslations).some((t) => small.has(key(t)))
}

/** The capital may be an accident. "USA", "New York", "How are you?" and "I'm" are right as they are. */
export const isDoubtful = (term: string, lang: string): boolean =>
  /^[^\p{L}\p{N}]*\p{Lu}\P{Lu}*$/u.test(term) && !END.test(term) && !(lang === 'en' && /^I(?!\p{L})/u.test(term))
/** One word in small letters: it may lack a capital. */
export const isPlain = (term: string): boolean => /^\p{Ll}[\p{L}\p{M}'’ʼ-]*$/u.test(term) && !/\p{Lu}/u.test(term)
/** The word with the capital the language wants, if the answer for exactly this word knows no other way to write it. */
export function withCapital(term: string, lang: string, w: Written): string {
  const out = term.replace(/^./u, (c) => (lang === 'tr' || lang === 'az' ? c.toLocaleUpperCase(lang) : c.toUpperCase()))
  return w.forms.length && w.forms.every((x) => x === out) ? out : term
}
/** "Işık" becomes "ışık" in Turkish. Elsewhere the language of the computer must not matter. */
export const smallFirst = (term: string, lang: string): string =>
  term.replace(/\p{Lu}\p{M}*/u, (c) => (lang === 'tr' || lang === 'az' ? c.toLocaleLowerCase(lang) : c.toLowerCase()))
