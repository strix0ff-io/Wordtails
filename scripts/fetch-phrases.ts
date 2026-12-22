// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Builds phrases.db in ~/.cache/wordtails: short example sentences with translations from Tatoeba.
// Part of "npm run data"; codes may be given to load only some languages.
import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { DatabaseSync } from 'node:sqlite'
import readline from 'node:readline'
import { LANG_DATA } from '../server/config.ts'
import { removeFile, replaceFile } from '../server/files.ts'
import { UI_LANGS } from '../shared/i18n/index.ts'
import { ftsText } from '../server/phrase-search.ts'
import { TATOEBA } from '../server/phrases.ts'
import { unsuitable } from '../server/unsuitable.ts'
import { LANGUAGES } from '../shared/languages.ts'
import { bunzip2 } from './bunzip2.ts'

const BASE = 'https://downloads.tatoeba.org/exports/per_language'
/** Enough to choose from; more sentences with the same common words would only take space. */
const PER_WORD = 24

const NAMES = /\b(Tom|Mary|Maria|Marie|Sami|Layla|Yanni|Ziri|John|Boston)\b|Том|Мэри|Мария|Сами |Лейл|Янни|Бостон|トム|メアリー|ボストン|汤姆|湯姆|玛丽|瑪麗|波士顿|توم|ماري|سامي|ليلى/u
const spaced = (code: string) => !['ja', 'zh', 'th'].includes(code)

const fits = (text: string, code: string) => {
  if (/["«»“”„()（）「」『』[\]/\\<>@#*_]|https?:|\d{3,}/.test(text)) return false
  if (!spaced(code)) return text.length >= 5 && text.length <= 26
  const words = text.split(/\s+/).length
  return words >= 3 && words <= 11 && text.length <= 72
}

/** The sentences of a language are needed once for every language they are translated into, so the files stay until the end. */
const KEPT = path.join(LANG_DATA, 'download')
async function* lines(url: string): AsyncGenerator<string> {
  const file = path.join(KEPT, path.basename(url))
  if (!fs.existsSync(file)) {
    const res = await fetch(url, { signal: AbortSignal.timeout(1_200_000) })
    if (!res.ok || !res.body) { if (res.status !== 404) console.log(`  ${url}: ${res.status}`); return }
    fs.mkdirSync(KEPT, { recursive: true })
    await pipeline(Readable.fromWeb(res.body as Parameters<typeof Readable.fromWeb>[0]), fs.createWriteStream(file + '.part'))
    replaceFile(file + '.part', file)
  }
  const text = Readable.from(bunzip2(fs.createReadStream(file)))
  // A damaged file must not be found again by the next attempt.
  text.once('error', () => removeFile(file))
  yield* readline.createInterface({ input: text, crlfDelay: Infinity })
}

/** Sentences in traditional characters are shown in simplified ones, which is what the course teaches. */
const table = (() => {
  try { return new Map((new DatabaseSync(path.join(LANG_DATA, 'dict.db'), { readOnly: true }).prepare('SELECT old, new FROM simple').all() as { old: string; new: string }[]).map((r) => [r.old, r.new])) } catch { return new Map<string, string>() }
})()
const simple = (text: string) => [...text].map((c) => table.get(c) ?? c).join('')

type Sentences = Map<number, { text: string; by: string }>
async function sentences(code: string): Promise<Sentences> {
  const out: Sentences = new Map()
  const iso = TATOEBA[code]!
  for await (const line of lines(`${BASE}/${iso}/${iso}_sentences_detailed.tsv.bz2`)) {
    const [id, , text, by] = line.split('\t')
    if (!text || !by || by === '\\N' || !fits(text, code) || unsuitable(text, code)) continue
    out.set(Number(id), { text: code === 'zh' ? simple(text) : text, by })
  }
  return out
}

const only = process.argv.slice(2)
const codes = LANGUAGES.map((l) => l.code).filter((c) => TATOEBA[c] && (!only.length || only.includes(c)))
fs.mkdirSync(LANG_DATA, { recursive: true })
const db = new DatabaseSync(path.join(LANG_DATA, 'phrases.db'))
db.exec(`PRAGMA journal_mode = MEMORY; PRAGMA synchronous = OFF;
  CREATE TABLE IF NOT EXISTS phrase (id INTEGER PRIMARY KEY, pair TEXT NOT NULL, src INTEGER NOT NULL, text TEXT NOT NULL, tr TEXT NOT NULL, by TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS loaded (pair TEXT PRIMARY KEY, n INTEGER NOT NULL);
  CREATE VIRTUAL TABLE IF NOT EXISTS ft USING fts5(text, pair, content='', tokenize='unicode61 remove_diacritics 0');`)
const done = (pair: string) => !!db.prepare('SELECT 1 FROM loaded WHERE pair = ?').get(pair)

/** BASES=pl,ko loads what a language needs while its texts are still being written. */
for (const to of process.env.BASES?.split(',') ?? UI_LANGS as string[]) {
  const todo = codes.filter((c) => c !== to && !done(`${c}|${to}`))
  if (!todo.length) continue
  console.log(`Sentences translated into ${to}`)
  const base = await sentences(to)
  for (const code of todo) {
    const pair = `${code}|${to}`
    const own = await sentences(code)
    const list: { src: number; text: string; tr: string; by: string; score: number }[] = []
    const seen = new Set<string>()
    for await (const line of own.size ? lines(`${BASE}/${TATOEBA[code]}/${TATOEBA[code]}-${TATOEBA[to]}_links.tsv.bz2`) : []) {
      const [a, b] = line.split('\t').map(Number)
      const s = own.get(a!)
      const t = base.get(b!)
      if (!s || !t || seen.has(s.text)) continue
      seen.add(s.text)
      const words = spaced(code) ? s.text.split(/\s+/).length : s.text.length / 2.5
      list.push({ src: a!, text: s.text, tr: t.text, by: s.by, score: Math.abs(words - 5.5) + (NAMES.test(s.text) ? 4 : 0) + (/[!?]$/.test(s.text) ? 0.5 : 0) })
    }
    // The nicest sentences first; a later one is kept only for a word that still needs examples.
    list.sort((x, y) => x.score - y.score)
    const used = new Map<string, number>()
    const put = db.prepare('INSERT INTO phrase (pair, src, text, tr, by) VALUES (?, ?, ?, ?, ?)')
    const index = db.prepare('INSERT INTO ft (rowid, text, pair) VALUES (?, ?, ?)')
    let n = 0
    db.exec('BEGIN')
    for (const p of list) {
      const tokens = new Set(ftsText(p.text, code).toLowerCase().split(/[^\p{L}\p{M}]+/u).filter(Boolean))
      if (![...tokens].some((w) => (used.get(w) ?? 0) < PER_WORD)) continue
      for (const w of tokens) used.set(w, (used.get(w) ?? 0) + 1)
      const { lastInsertRowid } = put.run(pair, p.src, p.text, p.tr, p.by)
      index.run(lastInsertRowid, ftsText(p.text, code), `p${code}${to}`)
      n++
    }
    // The search relies on this: the sentences of a pair share one unbroken range of ids.
    db.prepare('INSERT INTO loaded (pair, n) VALUES (?, ?)').run(pair, n)
    db.exec('COMMIT')
    console.log(`  ${pair}: ${n} of ${list.length}`)
  }
}
db.close()
fs.rmSync(KEPT, { recursive: true, force: true })
console.log('Done.')
