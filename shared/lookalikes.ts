// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// The Latin "c" and the Cyrillic one share a key and a shape. A word with the wrong one of them
// looks right, but it is read aloud wrongly, and the right answer to it counts as a mistake.
import { getLanguage, type Script } from './languages.ts'

type Alphabet = 'latin' | 'cyrillic' | 'greek'
/** Letters in the same place look the same. Only in this case: "B" has a Cyrillic twin, "b" has none. */
const TWINS: Record<Alphabet, string> = {
  latin:    'ABCEHIJKMNOPSTXYZ\u018F   aceijhopsvxy\u0259',
  cyrillic: 'АВСЕНІЈКМ ОРЅТХУ Ә\u0413\u041F\u0424асеіјһорѕ хуә',
  greek:    'ΑΒ ΕΗΙ ΚΜΝΟΡ ΤΧΥΖ \u0393\u03A0\u03A6      ο  ν   ',
}
/** Not every language written in the alphabet has these; those that do name them in `extra`. */
const RARE = /[іјѕһәə]/iu
const LETTER: Record<Alphabet, RegExp> = { latin: /\p{Script=Latin}/u, cyrillic: /\p{Script=Cyrillic}/u, greek: /\p{Script=Greek}/u }
const ALPHABETS = Object.keys(TWINS) as Alphabet[]
const isAlphabet = (s: Script): s is Alphabet => s in TWINS

/** Parts joined by a hyphen are words of their own, as in "IT-отдел". Only the "e" of "e-mail" belongs to the rest. */
const WORD = /(?:(?<![\p{L}\p{M}'’-])\p{L}-(?=\p{Script=Latin}))?[\p{L}\p{M}'’]+/gu
/**
 * The alphabet changes once, in the middle of a word: "axeтопор" is a word and its translation.
 * A single letter does not count, it may itself be a wrong one: "cовершенно", "axeтoпор".
 */
const GLUED = new RegExp(ALPHABETS.flatMap((x) => ALPHABETS.filter((y) => y !== x).map((y) => {
  const [a, b] = [LETTER[x].source, LETTER[y].source]
  const side = (own: string, other: string) => `(?:(?!${other}).|(?<=${own})${other}(?=${own}))*`
  return `^(?=.*${a}{2})(?=.*${b}{2})${side(a, b)}${a}${b}?${a}${b}${a}?${b}${side(b, a)}$`
})).join('|'), 'su')

/** The word in the alphabet of the language, and how many letters that changes. Null when one of them has no twin there. */
function written(word: string, lang: string): { word: string; changed: number } | null {
  const { script, extra = '' } = getLanguage(lang)
  if (!isAlphabet(script)) return null
  let out = ''
  let changed = 0
  // Taken apart, "ё" is a letter with a twin and a mark.
  for (const c of word.normalize('NFD')) {
    if (!/\p{L}/u.test(c) || LETTER[script].test(c) || /\p{Script=Common}/u.test(c)) { out += c; continue }
    const from = ALPHABETS.find((a) => LETTER[a].test(c))
    const twin = from && TWINS[script][TWINS[from].indexOf(c)]
    if (!twin || twin === ' ' || (RARE.test(twin) && script !== 'latin' && !extra.includes(twin.toLowerCase()))) return null
    out += twin
    changed++
  }
  return { word: out.normalize('NFC'), changed }
}

/**
 * Repairs words in which letters of another alphabet stand in for their twins, when that makes the
 * whole word one of the language. Everything else stays as it is: "USB-кабель", a word of the other
 * language, a mixture that no twins explain. Of several languages, as in a pasted line, the letters
 * of each word choose the one that needs fewer changes.
 */
export function repairLetters(text: string, ...langs: string[]): string {
  if (langs.length > 1 && GLUED.test(text)) return text
  return text.replace(WORD, (word) => {
    if (ALPHABETS.filter((a) => LETTER[a].test(word)).length < 2) return word
    const ways = langs.flatMap((l) => written(word, l) ?? []).sort((a, b) => a.changed - b.changed)
    const [best, next] = ways
    return !best || (next && next.changed === best.changed && next.word !== best.word) ? word : best.word
  })
}
