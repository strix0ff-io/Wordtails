// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { openDb } from '../server/db.ts'
import { Finder } from '../server/lookup.ts'
import { Phrases } from '../server/phrases.ts'
import { Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'

// Services and the disk may do anything at any time. The app goes on.

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))
const json = (x: unknown) => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } })
const NONSENSE: unknown[] = [null, 5, 'text', [], {}, { sentences: 'x', dict: {} }, { sentences: [null, 5, { trans: {} }], dict: [{ entry: [null, { word: null }, { word: 7, score: 'a' }] }], spell: { spell_res: {} } },
  { responseStatus: 200, matches: 'x', responseData: null }, { responseStatus: 200, matches: [null, { translation: {}, segment: [], match: {} }], responseData: { translatedText: ['a'] } }, { results: {} }, { results: [null, { text: 5, license: 1, translations: [[null]] }, { id: 'x', text: 'one two three', license: 'CC', translations: 'no', user: 5 }] }]

test('nonsense from a service gives no suggestion and no failure', async () => {
  for (const x of NONSENSE) {
    const db = openDb(':memory:')
    const fetcher = (async () => json(x)) as typeof fetch
    const finder = new Finder(db, { fetcher, phrases: new Phrases(tmp(), db, fetcher) })
    finder.pause = 0
    const r = await finder.lookup('qwertz', 'es', 'ru')
    assert.deepEqual(r.suggestions, [], JSON.stringify(x))
    assert.ok([r.spelling, r.reading].every((y) => y === null || typeof y === 'string'))
    assert.deepEqual(await finder.examples('qwertz', 'es', 'ru'), [])
    assert.equal(await finder.article('Qwertz', 'de'), null)
  }
})

test('an endless answer is cut off', async () => {
  let sent = 0
  const endless = () => new Response(new ReadableStream({ pull(c) { sent += 100_000; c.enqueue(new Uint8Array(100_000).fill(32)) } }), { headers: { 'content-type': 'audio/mpeg' } })
  const finder = new Finder(openDb(':memory:'), { fetcher: (async () => endless()) as typeof fetch })
  finder.pause = 0
  assert.equal((await finder.lookup('sol', 'es', 'ru')).failed, false) // the bundled list knows this one
  assert.equal((await finder.lookup('qwertz', 'es', 'ru')).failed, true)
  const dir = tmp()
  assert.equal(await new Speech(dir, (async () => endless()) as typeof fetch).get('es', 'sol'), null)
  assert.deepEqual(fs.readdirSync(dir), [])
  assert.ok(sent < 30_000_000, `${sent} bytes read`)
})

test('a disk that cannot be written to costs the sound and not the process', async () => {
  const dir = tmp()
  const failures: unknown[] = []
  const note = (e: unknown) => failures.push(e)
  process.on('unhandledRejection', note)
  const local = { has: () => true, say: async () => Buffer.alloc(900) }
  const speech = new Speech(dir, (async () => new Response(new Uint8Array(900), { headers: { 'content-type': 'audio/mpeg' } })) as typeof fetch, local)
  fs.rmSync(dir, { recursive: true })
  speech.prefetch('es', ['sol', 'mar'])
  assert.equal(await speech.get('es', 'luz'), null)
  await new Promise((r) => setTimeout(r, 700))
  process.off('unhandledRejection', note)
  assert.deepEqual(failures, [])
})

test('a broken database stops the background work and not the process', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const db = openDb(':memory:')
  const store = new Store(db, new Speech(tmp()), async () => [], Date.now, null, new Finder(db))
  const failures: unknown[] = []
  const note = (e: unknown) => failures.push(e)
  process.on('unhandledRejection', note)
  store.enrichSoon()
  db.close()
  t.mock.timers.tick(1600)
  await new Promise((r) => setImmediate(r))
  await new Promise((r) => setImmediate(r))
  process.off('unhandledRejection', note)
  assert.deepEqual(failures, [])
})
