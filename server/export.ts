// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { dict, type Lang } from '../shared/i18n/index.ts'
import '../shared/locales/index.ts'
import { getLanguage } from '../shared/languages.ts'
import type { WordView } from '../shared/api.ts'

/**
 * A cell that begins with "=", "+", "-" or "@" is a formula to a spreadsheet, and a word may come
 * from somebody else's list. The apostrophe turns it into text; `parseWordList` takes it off again.
 * Some spreadsheets also split at semicolons, whatever the quotes say.
 */
const plain = (s: string) => s.replace(/(^|;)(\s*)(?=[=+\-@＝＋－＠])/g, "$1$2'")
/** The translation always stands in quotes: that is how a pasted line is recognised as a row of a table. */
const cell = (s: string, i: number) => { s = plain(s); return i === 1 || /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }

/** One table per course. It opens in any spreadsheet and can be pasted back into "Add words". */
export function wordsTable(words: WordView[], lang: Lang): string {
  const x = dict(lang).export
  const rows = words.map((w) => [w.term, w.translations.join('; '), w.example, dict(lang).list.strength[w.strength]!, w.due === null ? '' : new Date(w.due).toISOString().slice(0, 10)])
  // The mark at the start tells spreadsheets that the file is UTF-8.
  return '\uFEFF' + [[x.word, x.translation, x.example, x.level, x.next], ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}
export const tableName = (code: string, day: string): string => `wordtails-${getLanguage(code).en.toLowerCase().replace(/\s+/g, '-')}-${day}.csv`
