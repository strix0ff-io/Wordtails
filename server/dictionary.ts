// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync, type StatementSync } from 'node:sqlite'
import { ARABIC_MARKS, normalize } from '../shared/text.ts'
import { log } from './config.ts'

/** One meaning of a word: part of speech, explanation, translations, weight. */
export interface Sense { pos: string; about: string; list: string[]; score: number }

const JAPANESE = new Intl.Segmenter('ja', { granularity: 'word' })

/** The offline dictionary and the readings of dict.db. Empty answers when the file is missing. */
export class Dictionary {
  private entry: StatementSync | null = null
  private reading: StatementSync | null = null
  private several: StatementSync | null = null
  /** Words with a certain reading; only where the file has an index for it. */
  private written: StatementSync | null = null
  /** Pairs of languages with entries. */
  pairs: Set<string> | null = null
  private simple: Map<string, string> | null = null
  constructor(dir: string) {
    const file = path.join(dir, 'dict.db')
    if (!fs.existsSync(file)) return
    try {
      const db = new DatabaseSync(file, { readOnly: true })
      this.entry = db.prepare('SELECT senses FROM entry WHERE pair = ? AND word = ?')
      this.several = db.prepare("SELECT word FROM entry WHERE pair = ? AND word >= ? AND word GLOB '* *' LIMIT 60")
      this.reading = db.prepare('SELECT text FROM reading WHERE lang = ? AND word = ?')
      if (db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'reading_text'").get()) this.written = db.prepare("SELECT word FROM reading WHERE lang = 'ja' AND text = ? LIMIT 9")
      // Jumps from pair to pair instead of reading millions of entries.
      this.pairs = new Set((db.prepare("WITH RECURSIVE p(x) AS (SELECT MIN(pair) FROM entry UNION ALL SELECT (SELECT MIN(pair) FROM entry WHERE pair > x) FROM p WHERE x IS NOT NULL) SELECT x FROM p WHERE x IS NOT NULL").all() as { x: string }[]).map((r) => r.x))
      // Files of older versions do not have this table.
      if (db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'simple'").get()) this.simple = new Map((db.prepare('SELECT old, new FROM simple').all() as { old: string; new: string }[]).map((r) => [r.old, r.new]))
    } catch (e) { log('dictionary', e instanceof Error ? e.message : String(e)) }
  }
  senses(word: string, from: string, to: string): Sense[] {
    const r = this.entry?.get(`${from}|${to}`, normalize(word, from)) as { senses: string } | undefined
    return r ? (JSON.parse(r.senses) as [string, string, string[], number][]).map(([pos, about, list, score]) => ({ pos, about, list, score })) : []
  }
  /** Chinese in simplified characters: "博爾" becomes "博尔". Unchanged when the table is missing. */
  simplified(text: string): string { return this.simple ? [...text].map((c) => this.simple!.get(c) ?? c).join('') : text }
  /** Expressions of several words from somewhere in the dictionary. */
  expressions(from: string, to: string, start: string): string[] {
    return (this.several?.all(`${from}|${to}`, start) as { word: string }[] | undefined)?.map((r) => r.word) ?? []
  }
  /** "كتب" gives "يكتب", the form Arabic verbs are taught in. */
  present(verb: string): string { return this.read(verb.replace(ARABIC_MARKS, ''), 'ar-present') ?? verb }
  /**
   * Other ways to write a Japanese word. The keyboard offers 食べる and たべる alike, and 居心地の良い is
   * as right as 居心地のよい, so nobody should lose a point for it.
   */
  spellings(word: string): string[] {
    const out = new Set<string>()
    for (const r of [this.read(word, 'ja'), ...(this.read(word, 'ja-all')?.split(' ') ?? [])]) if (r) out.add(r)
    if (/\p{Script=Han}/u.test(word)) {
      const parts = [...JAPANESE.segment(word)].map((x) => ({ a: x.segment, b: /\p{Script=Han}/u.test(x.segment) ? this.read(x.segment, 'ja') ?? x.segment : x.segment }))
      if (parts.length < 9) for (const [i, p] of parts.entries()) if (p.a !== p.b) out.add(parts.map((x, k) => (k === i ? x.b : x.a)).join(''))
      out.add(parts.map((x) => x.b).join(''))
    } else {
      // はし is a bridge and chopsticks: only a reading that leads to one word speaks for it.
      const same = (this.written?.all(word) as { word: string }[] | undefined)?.map((r) => r.word) ?? []
      if (same.length === 1 || word.length > 3) for (const w of same) out.add(w)
    }
    out.delete(word)
    return [...out]
  }
  read(word: string, lang: string): string | null {
    return (this.reading?.get(lang, word.trim()) as { text: string } | undefined)?.text ?? null
  }
}
