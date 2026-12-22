// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync, type StatementSync } from 'node:sqlite'
import { isMainThread, parentPort, workerData } from 'node:worker_threads'
import type { Phrase } from '../shared/api.ts'
import { variants, withoutPlaceholder } from '../shared/check.ts'
import { getLanguage } from '../shared/languages.ts'
import { findGap } from '../shared/lesson.ts'
import { graphemes, normalize } from '../shared/text.ts'
import { Lexicon } from './lexicon.ts'

// Finds and ranks example sentences. Reading the file and comparing hundreds of sentences takes
// long enough for other people to notice, so this runs in a thread of its own, see phrases.ts.

const unspaced = (lang: string) => ['ja', 'zh', 'th'].includes(lang)
/** Scripts without spaces are indexed character by character. */
export const ftsText = (text: string, lang: string): string => (unspaced(lang) ? graphemes(text).join(' ') : text.replace(/['’]/g, ' '))

export interface Row { src: number; text: string; tr: string; by: string }
export interface Question { id: number; term: string; from: string; to: string; translations: string[]; count: number; /** Sentences from elsewhere to choose from. */ rows?: Row[] }
/** Reads the word lists of a language pair before the first question about it. */
export interface HeadsUp { prepare: string[] }
export interface Answer { id: number; phrases: Phrase[]; error?: string }

/** The words of a term without article and remarks, for each way of writing it. */
export function searchWords(term: string, lang: string): string[][] {
  const { articles = [] } = getLanguage(lang)
  const out: string[][] = []
  for (const v of variants(term).slice(0, 2)) {
    const plain = withoutPlaceholder(v, lang) ?? v
    const words = plain.toLowerCase().replace(/['’]/g, ' ').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)
    if (words.length > 1 && articles.includes(words[0]!)) words.shift()
    if (words.length) out.push(words)
  }
  return out
}

export class PhraseSearch {
  private find: StatementSync | null = null
  /** Sentences of one language pair were written one after another, so they share a range of ids. */
  private ranges = new Map<string, [number, number]>()
  private lexicon: Lexicon

  constructor(dir: string) {
    this.lexicon = new Lexicon(dir, undefined, 6)
    const file = path.join(dir, 'phrases.db')
    if (!fs.existsSync(file)) return
    const db = new DatabaseSync(file, { readOnly: true })
    this.find = db.prepare('SELECT p.src, p.text, p.tr, p.by FROM ft JOIN phrase p ON p.id = ft.rowid WHERE ft MATCH ? AND ft.rowid BETWEEN ? AND ? LIMIT 250')
    let start = 1
    for (const r of db.prepare('SELECT pair, n FROM loaded ORDER BY rowid').all() as { pair: string; n: number }[]) { this.ranges.set(r.pair, [start, start + r.n - 1]); start += r.n }
  }

  prepare(langs: string[]): void { for (const l of langs) this.lexicon.has(l) }

  private local(term: string, from: string, to: string): Row[] {
    const range = this.ranges.get(`${from}|${to}`)
    if (!this.find || !range) return []
    const quote = (s: string) => `"${s.replace(/"/g, '')}"`
    const options = searchWords(term, from).map((words) => {
      if (unspaced(from)) return quote(graphemes(words.join('')).join(' '))
      if (words.length > 1) return quote(words.join(' '))
      const w = normalize(words[0]!, from)
      const forms = this.lexicon.hints([w], from)?.forms[w] ?? []
      return [words[0]!, ...forms.slice(0, 40)].map(quote).join(' OR ')
    })
    return options.length ? this.find.all(`text:(${options.join(' OR ')})`, ...range) as unknown as Row[] : []
  }

  /** Which of the meanings the translated sentence uses, judged by its words. */
  private meaningOf(tr: string, meanings: { text: string; words: string[][] }[], to: string): string | null {
    if (unspaced(to)) {
      // Without spaces there are no words to compare, so the longest meaning that occurs wins.
      const plain = normalize(tr, to)
      return meanings.filter((m) => plain.includes(m.words.map((w) => w[0]).join(''))).sort((a, b) => b.text.length - a.text.length)[0]?.text ?? null
    }
    const tokens = normalize(tr, to).split(' ')
    const bases = tokens.map((t) => new Set([t, ...(this.lexicon.lemmas(t, to))]))
    let best: string | null = null
    let size = 0
    for (const m of meanings) {
      // "конец рабочего дня" has to be there as a whole, not just one of its words.
      const at = m.words.map((alts) => bases.findIndex((b) => alts.some((a) => b.has(a))))
      const together = Math.max(...at) - Math.min(...at) <= m.words.length
      if (!at.includes(-1) && together && m.words.length > size) { best = m.text; size = m.words.length }
    }
    return best
  }

  /** Up to `count` sentences that differ in meaning as much as possible. */
  search(term: string, from: string, to: string, translations: string[], count: number, rows: Row[] = this.local(term, from, to)): Phrase[] {
    const meanings = translations.map((text) => ({
      text, words: normalize(text.replace(/\(.*?\)/g, ' '), to).split(' ').filter((w) => w && w !== 'to' && w !== 'a' && w !== 'the').map((w) => [w, ...this.lexicon.lemmas(w, to)]),
    })).filter((m) => m.words.length)
    const single = searchWords(term, from)[0]
    const known = single?.length === 1 && !unspaced(from) && this.lexicon.isWord(single[0]!, from) ? normalize(single[0]!, from) : null
    const list = rows.flatMap((r, i) => {
      const plain = findGap(term, r.text, from)
      const gap = plain ?? this.gapByForm(term, r.text, from)
      // "banana" looks like a form of "bank" to a rule, but not to a word list.
      if (!gap || (known && !this.lexicon.related(normalize(gap.answer, from).split(' ').at(-1)!, known, from))) return []
      const meaning = this.meaningOf(r.tr, meanings, to)
      return [{ phrase: { text: r.text, tr: r.tr, meaning, src: `tatoeba:${r.src}${r.by ? `:${r.by}` : ''}` }, score: i / 40 + (NAMES.test(r.text) ? 3 : 0) + (meaning ? 0 : 6) + (plain ? 0 : 3) + (known && normalize(gap.answer, from) !== known ? 0.8 : 0) + Math.abs(r.text.length - 28) / 12 }]
    }).sort((a, b) => a.score - b.score)
    const out: Phrase[] = []
    // One sentence for every meaning, in the order the meanings were suggested.
    for (const m of meanings) {
      const hit = list.find((x) => x.phrase.meaning === m.text && !out.includes(x.phrase))
      if (hit && out.length < count) out.push(hit.phrase)
    }
    for (const x of list) if (out.length < count && !out.includes(x.phrase) && !out.some((p) => p.text.slice(0, 12) === x.phrase.text.slice(0, 12))) out.push(x.phrase)
    return out
  }
  /** "ging" in a sentence for "gehen": found through the list of forms. */
  private gapByForm(term: string, text: string, lang: string) {
    const w = searchWords(term, lang)[0]
    if (!w || w.length !== 1 || unspaced(lang)) return null
    for (const f of this.lexicon.hints([normalize(w[0]!, lang)], lang)?.forms[normalize(w[0]!, lang)] ?? []) {
      const g = findGap(f, text, lang)
      if (g && normalize(g.answer, lang) === f) return g
    }
    return null
  }
}
const NAMES = /\b(Tom|Mary|Maria|John|Boston)\b|Том|Мэри|トム|メアリー|汤姆|湯姆|玛丽|توم|ماري/u

// Started by phrases.ts, which passes the folder.
if (!isMainThread && parentPort && (workerData as { phrases?: string } | null)?.phrases) {
  const search = new PhraseSearch((workerData as { phrases: string }).phrases)
  parentPort.on('message', (q: Question | HeadsUp) => {
    if ('prepare' in q) { search.prepare(q.prepare); return }
    let a: Answer
    try { a = { id: q.id, phrases: search.search(q.term, q.from, q.to, q.translations, q.count, q.rows) } } catch (e) { a = { id: q.id, phrases: [], error: e instanceof Error ? e.message : String(e) } }
    parentPort!.postMessage(a)
  })
}
