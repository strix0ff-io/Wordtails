// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { openDb } from '../server/db.ts'
import { ftsText, PhraseSearch } from '../server/phrase-search.ts'
import { Phrases } from '../server/phrases.ts'
import { endOfLocalDay } from '../shared/days.ts'

const DATA: Record<string, [string, string][]> = {
  'en|ru': [['The bank is closing.', 'Банк закрывается.'], ['We sat on the bank of the river.', 'Мы сидели на берегу реки.'], ['I like bananas very much.', 'Я очень люблю бананы.']],
  'de|ru': [['Die Bank ist geschlossen.', 'Банк закрыт.'], ['Der Hund schläft.', 'Собака спит.']],
  'ja|ru': [['犬が好きです。', 'Я люблю собак.']],
}
/** The file the way scripts/fetch-phrases.ts writes it. */
function folder(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))
  fs.cpSync(path.join(import.meta.dirname, 'fixtures', 'lexicon'), path.join(dir, 'lexicon'), { recursive: true })
  const db = new DatabaseSync(path.join(dir, 'phrases.db'))
  db.exec(`CREATE TABLE phrase (id INTEGER PRIMARY KEY, pair TEXT NOT NULL, src INTEGER NOT NULL, text TEXT NOT NULL, tr TEXT NOT NULL, by TEXT NOT NULL);
    CREATE TABLE loaded (pair TEXT PRIMARY KEY, n INTEGER NOT NULL);
    CREATE VIRTUAL TABLE ft USING fts5(text, pair, content='', tokenize='unicode61 remove_diacritics 0');`)
  for (const [pair, list] of Object.entries(DATA)) {
    for (const [text, tr] of list) {
      const { lastInsertRowid } = db.prepare("INSERT INTO phrase (pair, src, text, tr, by) VALUES (?, 7, ?, ?, 'ana')").run(pair, text, tr)
      db.prepare('INSERT INTO ft (rowid, text, pair) VALUES (?, ?, ?)').run(lastInsertRowid, ftsText(text, pair.slice(0, 2)), `p${pair.replace('|', '')}`)
    }
    db.prepare('INSERT INTO loaded (pair, n) VALUES (?, ?)').run(pair, list.length)
  }
  db.close()
  return dir
}
const offline = (async () => { throw new Error('offline') }) as unknown as typeof fetch

test('a search stays within its language pair and shows every meaning once', () => {
  const s = new PhraseSearch(folder())
  assert.deepEqual(s.search('bank', 'en', 'ru', ['банк', 'берег'], 3).map((p) => [p.text, p.meaning]), [['The bank is closing.', 'банк'], ['We sat on the bank of the river.', 'берег']])
  assert.deepEqual(s.search('der Hund', 'de', 'ru', ['собака'], 3).map((p) => p.text), ['Der Hund schläft.'])
  assert.deepEqual(s.search('犬', 'ja', 'ru', ['собака'], 3).map((p) => p.src), ['tatoeba:7:ana'])
  assert.deepEqual(s.search('bank', 'fr', 'ru', [], 3), [])
})

test('the search runs beside the server and not in it', async () => {
  const p = new Phrases(folder(), openDb(':memory:'), offline)
  p.prepare('en', 'ru')
  let turns = 0
  const tick = setInterval(() => turns++, 1)
  const found = await Promise.all(Array.from({ length: 20 }, () => p.search('bank', 'en', 'ru', ['берег'], 1)))
  clearInterval(tick)
  assert.ok(found.every((f) => f[0]!.meaning === 'берег'))
  assert.ok(turns > 0, 'the event loop kept turning')
})

test('without the file the site is asked, and its sentences are ranked the same way', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))
  const site = (async () => new Response(JSON.stringify({ results: [{ id: 5, text: 'We sat on the bank.', license: 'CC BY 2.0 FR', user: { username: 'ana' }, translations: [[{ text: 'Мы сидели на берегу.' }]] }] }))) as unknown as typeof fetch
  assert.deepEqual(await new Phrases(dir, openDb(':memory:'), site).search('bank', 'en', 'ru', ['банк']), [{ text: 'We sat on the bank.', tr: 'Мы сидели на берегу.', meaning: null, src: 'tatoeba:5:ana' }])
  await assert.rejects(new Phrases(dir, openDb(':memory:'), offline).search('bank', 'en', 'ru', []), /offline/)
})

test('statements and date formatters are reused: forgotten ones used to stop the server', (t) => {
  const db = openDb(':memory:')
  assert.equal(db.prepare('SELECT 1 AS x'), db.prepare('SELECT 1 AS x'))
  const made = t.mock.method(Intl, 'DateTimeFormat')
  for (let i = 0; i < 20; i++) endOfLocalDay(Date.UTC(2026, 4, 4) + i, 'Asia/Tokyo')
  assert.equal(made.mock.callCount(), 1)
})
