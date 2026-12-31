// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// The word that is being typed into the form, and who wrote which part of it. Only what the person
// typed survives a correction of the word; what the app put there belongs to the word it was for.
import type { Phrase } from './api.ts'
import { joinWords, normalize, splitTranslations } from './text.ts'

export interface Draft {
  term: string; tr: string; example: string; exampleTr: string; exampleSrc: string; reading: string; list: string
  /** Translations the app put there: the first suggestion and everything that was tapped. Missing in drafts of older versions. */
  app?: string[]
  /** The suggestion that filled the empty field by itself, as long as nobody touched it. */
  filled?: string
  /** The meaning that came with the chosen phrase. */
  meant?: string
  /** The reading was looked up and not typed. */
  readingFound?: boolean
}
export const EMPTY: Draft = { term: '', tr: '', example: '', exampleTr: '', exampleSrc: '', reading: '', list: '' }
type Change = Partial<Draft>

/** Everything about the word itself, without the pasted list. */
export const CLEARED: Change = { term: '', tr: '', example: '', exampleTr: '', exampleSrc: '', reading: '', app: [], filled: '', meant: '', readingFound: false }

const has = (list: string[], x: string, base: string) => list.some((y) => normalize(y, base) === normalize(x, base))
const without = (d: Draft, drop: string[], base: string) => {
  const parts = splitTranslations(d.tr)
  const rest = parts.filter((x) => !has(drop, x, base))
  // Text that loses nothing keeps its commas and spaces: somebody may be typing it.
  return rest.length === parts.length ? d.tr : joinWords(rest, base)
}

/** The word field changed. */
export function retype(d: Draft, term: string, base: string): Change {
  if (!term.trim()) return { ...CLEARED, term }
  if (term.trim() === d.term.trim()) return { term }
  return {
    term, tr: without(d, d.app ?? [], base), app: [], filled: '', meant: '',
    ...(d.exampleSrc ? { example: '', exampleTr: '', exampleSrc: '' } : {}), ...(d.readingFound ? { reading: '', readingFound: false } : {}),
  }
}
/** The translation field was edited by hand. */
export function typeTranslation(d: Draft, tr: string, base: string): Change {
  const parts = splitTranslations(tr)
  return { tr, app: (d.app ?? []).filter((x) => has(parts, x, base)), filled: '', meant: d.meant && has(parts, d.meant, base) ? d.meant : '' }
}
/** The answer for a word has arrived; by now the field may hold another one. */
export function arrive(d: Draft, term: string, found: { suggestions: string[]; reading: string | null; unsure?: boolean }, base: string): Change {
  if (d.term.trim() !== term) return {}
  // A guess is offered, but only the user may take it.
  const first = found.unsure ? undefined : found.suggestions[0]
  const out: Change = {}
  if (!d.tr.trim() && first) Object.assign(out, { tr: first, app: [first], filled: first })
  // A draft of an older version does not say who wrote it.
  else if (!d.app) out.app = splitTranslations(d.tr).filter((x) => has(found.suggestions, x, base))
  if (found.reading && (!d.reading || d.readingFound)) Object.assign(out, { reading: found.reading, readingFound: true })
  return out
}
/** A suggestion was tapped. */
export function toggle(d: Draft, h: string, base: string): Change {
  const app = (d.app ?? []).filter((x) => !has([h], x, base))
  return has(splitTranslations(d.tr), h, base)
    ? { tr: without(d, [h], base), app, filled: '', meant: d.meant && has([h], d.meant, base) ? '' : d.meant }
    : { tr: joinWords([...splitTranslations(d.tr), h], base), app: [...app, h], filled: '' }
}
/** A phrase was tapped. It brings its meaning along and takes it away again. */
export function choosePhrase(d: Draft, p: Phrase, first: string | undefined, base: string): Change {
  const off = d.example === p.text
  const d1: Draft = d.meant ? { ...d, tr: without(d, [d.meant], base), app: (d.app ?? []).filter((x) => !has([d.meant!], x, base)), meant: '' } : d
  const phrase: Change = off ? { example: '', exampleTr: '', exampleSrc: '' } : { example: p.text, exampleTr: p.tr, exampleSrc: p.src }
  const parts = splitTranslations(d1.tr)
  if (off || !p.meaning || has(parts, p.meaning, base)) {
    return { ...phrase, tr: d1.tr, app: d1.app, filled: d1.filled, meant: '', ...(!parts.length && first ? { tr: first, app: [first], filled: first } : {}) }
  }
  const alone = !parts.length || (!!d1.filled && d1.tr === d1.filled)
  return { ...phrase, tr: alone ? p.meaning : joinWords([...parts, p.meaning], base), app: alone ? [p.meaning] : [...(d1.app ?? []), p.meaning], filled: '', meant: p.meaning }
}
/** The word was typed in the learner's own language: the offered one takes its place. `asked` is the typed one as it is saved. */
export const answerOwn = (d: Draft, word: string, asked = d.term.trim()): Change => ({ ...CLEARED, term: word, tr: asked, app: [asked] })
