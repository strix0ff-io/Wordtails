// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { backup, openDb, tx } from '../server/db.ts'
import { wordsTable } from '../server/export.ts'
import { AppError, MAX_WORDS, Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'
import { parseWordList } from '../shared/list.ts'

// What people have must not be lost, mixed up with somebody else's, or grow without end.

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))
function setup(suggest: (q: string) => Promise<string[]> = async () => []) {
  const clock = { now: Date.UTC(2026, 4, 4, 9) }
  const store = new Store(openDb(':memory:'), new Speech(tmp(), (async () => { throw new Error('off') }) as typeof fetch), suggest, () => clock.now)
  for (const id of [1, 2]) store.ensureUser(id, `U${id}`, 'ru', 'Europe/Moscow')
  return { store, clock }
}
const words = (n: number, from = 0) => Array.from({ length: n }, (_, i) => ({ term: `word${from + i}`, translations: [`слово${from + i}`] }))
const code = (c: string) => (e: unknown) => e instanceof AppError && e.code === c
async function fill(store: Store, user: number, course: number, n: number, from = 0) { for (let i = 0; i < n; i += 500) await store.addWords(user, course, words(Math.min(500, n - i), from + i)) }

test('the number of a deleted course is not given away, so both copies survive', async () => {
  const { store } = setup()
  const a = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, a, words(3))
  store.deleteCourse(1, a)
  const b = store.createCourse(2, 'de', 'ru')
  assert.notEqual(b, a)
  await store.addWords(2, b, words(2))
  store.deleteCourse(2, b)
  store.restoreCourse(1, a)
  assert.equal(store.words(1, a).length, 3)
  store.restoreCourse(2, b)
  assert.equal(store.words(2, b).length, 2)
  // The same for one person.
  store.deleteCourse(1, a)
  store.deleteCourse(1, store.createCourse(1, 'fr', 'ru'))
  assert.ok(store.state(1).deleted.some((d) => d.id === a))
})

test('the number of a deleted word is not given away', async () => {
  const { store } = setup()
  const c = store.createCourse(1, 'es', 'ru')
  const { ids } = await store.addWords(1, c, words(3))
  const lesson = await store.startLesson(1, c, 'path')
  store.deleteWords(1, ids)
  const next = (await store.addWords(1, c, words(3, 50))).ids
  assert.deepEqual(next.filter((x) => ids.includes(x)), [])
  // A lesson about the old words says nothing about the new ones.
  store.finishLesson(1, lesson.id, lesson.exercises.map((e) => ({ id: e.id, attempt: 1, response: 'options' in e ? { choice: 0 } : { text: 'x' } })))
  assert.ok(store.words(1, c).every((w) => w.reps === 0 && w.seen === 0))
})

test('deleting what is already gone on another phone is no failure', async () => {
  const { store } = setup()
  const c = store.createCourse(1, 'es', 'ru')
  const { ids } = await store.addWords(1, c, words(4))
  store.deleteWord(1, ids[0])
  store.deleteWords(1, ids.slice(0, 3))
  assert.equal(store.words(1, c).length, 1)
  const other = store.createCourse(2, 'es', 'ru')
  const theirs = (await store.addWords(2, other, words(1))).ids
  assert.throws(() => store.deleteWords(1, [...theirs, ids[3]]), code('no-word'))
  assert.equal(store.words(2, other).length, 1)
})

test('deleted courses are limited in number and size, and a restored one has to fit', async () => {
  const { store, clock } = setup()
  for (let i = 0; i < 14; i++) { clock.now += 1000; const c = store.createCourse(1, 'es', 'ru'); await store.addWords(1, c, words(1)); store.deleteCourse(1, c) }
  const kept = () => store.db.prepare('SELECT COUNT(*) AS n, SUM(words) AS w FROM deleted_courses WHERE user_id = 1').get() as { n: number; w: number }
  assert.equal(kept().n, 10)
  // An empty course is no reason to forget one with words.
  for (let i = 0; i < 12; i++) { clock.now += 1000; store.deleteCourse(1, store.createCourse(1, 'fr', 'ru')) }
  assert.equal(kept().w, 10)
  for (let i = 0; i < 3; i++) { clock.now += 1000; const c = store.createCourse(1, 'ka', 'ru'); await fill(store, 1, c, 4000); store.deleteCourse(1, c) }
  assert.ok(kept().w <= 2 * MAX_WORDS, `${kept().w} words kept`)
  const now = store.createCourse(1, 'hy', 'ru')
  await fill(store, 1, now, 1500)
  const last = store.state(1).deleted[0]!
  assert.throws(() => store.restoreCourse(1, last.id), code('too-many-words'))
  assert.equal(store.state(1).deleted[0]!.id, last.id) // still there for later
  assert.equal(store.words(1, now).length, 1500)
})

test('unfinished and finished lessons do not pile up', async () => {
  const { store, clock } = setup()
  const c = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, c, words(5))
  const first = await store.startLesson(1, c, 'practice')
  for (let i = 0; i < 60; i++) { clock.now += 1000; await store.startLesson(1, c, 'practice') }
  const n = () => (store.db.prepare('SELECT COUNT(*) AS n FROM lessons WHERE finished_at IS NULL').get() as { n: number }).n
  assert.ok(n() <= 20, String(n()))
  assert.throws(() => store.finishLesson(1, first.id, []), code('no-lesson'))
  store.db.exec(`WITH RECURSIVE i(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM i WHERE x < 700) INSERT INTO lessons (id, user_id, course_id, payload, created_at, finished_at, result) SELECT 'f' || x, 1, ${c}, '{}', x, x, '{}' FROM i`)
  await store.startLesson(1, c, 'practice')
  assert.ok((store.db.prepare('SELECT COUNT(*) AS n FROM lessons').get() as { n: number }).n <= 330)
  assert.ok(store.db.prepare("SELECT 1 FROM lessons WHERE id = 'f700'").get())
})

test('a course deleted while words are looked up or a lesson is made is answered, not stumbled over', async () => {
  let open = () => {}
  const wait = new Promise<void>((go) => { open = go })
  const { store } = setup(async (q) => { await wait; return [`перевод ${q}`] })
  const c = store.createCourse(1, 'es', 'ru')
  const adding = store.addWords(1, c, [{ term: 'sol', translations: [] }])
  store.deleteCourse(1, c)
  open()
  await assert.rejects(adding, code('no-course'))
  const d = store.createCourse(1, 'de', 'ru')
  await store.addWords(1, d, words(5))
  const ensure = store.speech.ensure.bind(store.speech)
  store.speech.ensure = async () => { store.deleteCourse(1, d); await ensure('de', [], 0) }
  await assert.rejects(store.startLesson(1, d, 'path'), code('no-course'))
})

test('an exported table holds no formulas and can be pasted back as it was', async () => {
  const { store } = setup()
  const c = store.createCourse(1, 'en', 'ru')
  const bad = ['=HYPERLINK("http://example.org";"hi")', '+1+1', '-2+3', '@SUM(A1)', "=cmd|' /C calc'!A0", 'x;=1+1', '＝1+1']
  await store.addWords(1, c, [...bad.map((term, i) => ({ term, translations: ['=1+1', `слово${i}`], example: '=1+1 is two' })), { term: '-ness', translations: ['-ость'] }, { term: 'well-known', translations: ['известный'] }])
  const table = wordsTable(store.words(1, c), 'ru')
  for (const line of table.replace('\uFEFF', '').split('\r\n').filter(Boolean)) {
    // However a spreadsheet splits the line, no cell may begin like a formula.
    for (const cell of [...line.split(/","|,|;/), ...line.split(';')]) assert.doesNotMatch(cell.replace(/^[\s"]+/, ''), /^[=+\-@＝＋－＠]/, line)
  }
  assert.match(table, /well-known,"известный"/)
  const back = parseWordList(table, { lang: 'en', base: 'ru' })
  assert.deepEqual(back.map((r) => [r.term, r.translations.join('; '), r.example]), store.words(1, c).map((w) => [w.term, w.translations.join('; '), w.example]))
})

test('text in odd characters keeps whole letters', async () => {
  const { store } = setup()
  const c = store.createCourse(1, 'en', 'ru')
  await store.addWords(1, c, [{ term: 'a' + '😀'.repeat(60), translations: ['x\u0000y\u0007'] }, { term: '👍', translations: ['ок'] }, { term: '👎', translations: ['не ок'] }])
  const list = store.words(1, c)
  assert.equal(list.length, 3)
  assert.ok(list.every((w) => w.term.isWellFormed() && !/\uFFFD/.test(w.term)))
  assert.doesNotMatch(list[0]!.translations.join(), /\p{Cc}/u)
})

test('a backup that broke off is not taken for a good one', () => {
  const dir = tmp()
  const db = openDb(':memory:')
  fs.writeFileSync(path.join(dir, 'app-2026-05-04.db.tmp'), 'half')
  backup(db, dir, '2026-05-04')
  assert.ok(fs.statSync(path.join(dir, 'app-2026-05-04.db')).size > 1000)
  assert.deepEqual(fs.readdirSync(dir), ['app-2026-05-04.db'])
  const broken = { prepare: () => ({ run: (f: string) => { fs.writeFileSync(f, 'half'); throw new Error('disk full') } }) }
  assert.throws(() => backup(broken as never, dir, '2026-05-05'))
  assert.ok(!fs.existsSync(path.join(dir, 'app-2026-05-05.db')))
})

test('a transaction that cannot even be rolled back reports what went wrong first', () => {
  const db = openDb(':memory:')
  assert.throws(() => tx(db, () => { db.exec('ROLLBACK'); throw new Error('disk full') }), /disk full/)
  assert.equal(tx(db, () => 5), 5)
})

test('nobody can use up the translation services for everybody', async () => {
  let asked = 0
  const { store } = setup(async (q) => { asked++; return [`перевод ${q}`] })
  const c = store.createCourse(1, 'ka', 'ru')
  let failed = 0
  for (let i = 0; i < 30; i++) failed += (await store.addWords(1, c, Array.from({ length: 60 }, (_, k) => ({ term: `bare${i}x${k}`, translations: [] })))).failed.length
  assert.equal(asked, 1000)
  assert.equal(failed, 800) // they come back to be translated by hand
  const d = store.createCourse(2, 'ka', 'ru')
  assert.equal((await store.addWords(2, d, [{ term: 'bare', translations: [] }])).added, 1)
})

/** Processor time in ms: what else runs on this machine does not count. */
const cpu = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000 }
/** How long this machine needs for a fixed piece of work of the same kind: takes texts apart and compares their letters. */
function yardstick(): number {
  const began = cpu()
  const cut = new Intl.Segmenter()
  const texts = Array.from({ length: 500 }, (_, i) => Array.from(cut.segment(i + 'abcdefghij'.repeat(4)), (x) => x.segment))
  for (let n = 0; n < 5000; n++) {
    const [a, b] = [texts[n % 500]!, texts[(n * 7 + 1) % 500]!]
    const w = b.length + 1
    const d = new Array<number>((a.length + 1) * w).fill(0)
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i * w + j] = Math.min(d[(i - 1) * w + j]! + 1, d[i * w + j - 1]! + 1, d[(i - 1) * w + j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
  }
  return cpu() - began
}

test('the heaviest list somebody can make does not stop the server', async () => {
  for (const make of [(i: number) => `same${i}`, (i: number) => ('\uFDFA'.repeat(95) + i).slice(-100), (i: number) => ('abcdefghij'.repeat(10) + i).slice(-100), (i: number) => i + '\uFDFA'.repeat(95)]) {
    const { store } = setup()
    const c = store.createCourse(1, 'ka', 'ru')
    for (let k = 0; k < 4; k++) await store.addWords(1, c, Array.from({ length: 500 }, (_, i) => ({ term: make(k * 500 + i), translations: make(0) === 'same0' ? ['one'] : Array.from({ length: 12 }, (_, j) => `${j}${make(i * 12 + j)}`) })))
    store.db.exec('UPDATE words SET stability = 30, difficulty = 5, reps = 3, last_review = 1, due = 2')
    let [lesson, unit] = [Infinity, Infinity]
    for (let k = 0; k < 2; k++) {
      unit = Math.min(unit, yardstick())
      const began = cpu()
      await store.startLesson(1, c, 'practice')
      lesson = Math.min(lesson, cpu() - began)
    }
    // Up to 20 on a fast and on a busy machine. 50 and more when texts are taken apart again and again, or compared to their end.
    assert.ok(lesson < unit * 32, `${store.state(1).course!.words} words: ${Math.round(lesson)} ms, ${(lesson / unit).toFixed(1)} times the yardstick`)
  }
})

test('what the bot remembers of a chat and the recordings have an end', async () => {
  const { store } = setup()
  store.db.exec(`WITH RECURSIVE i(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM i WHERE x < 900) INSERT INTO bot_cards (chat_id, message_id, at, data) SELECT 1 + x % 2 * (x < 11), x, ${store.now()} + x, '{}' FROM i`)
  store.tidy()
  const n = (chat: number) => (store.db.prepare('SELECT COUNT(*) AS n FROM bot_cards WHERE chat_id = ?').get(chat) as { n: number }).n
  assert.deepEqual([n(1), n(2)], [500, 5])
  assert.ok(store.db.prepare('SELECT 1 FROM bot_cards WHERE message_id = 900').get())
  const speech = new Speech(tmp(), (async () => new Response(new Uint8Array(900), { headers: { 'content-type': 'audio/mpeg' } })) as typeof fetch)
  speech.room = 2
  assert.ok(await speech.get('es', 'uno') && await speech.get('es', 'dos'))
  assert.equal(await speech.get('es', 'tres'), null)
  assert.ok(await speech.get('es', 'uno'))
})

test('a name cannot turn the text around it', () => {
  const { store } = setup()
  assert.equal(store.ensureUser(3, '\u202Eannа\u2066 \n B', 'ru').name, 'annа B')
})

test('a slow translation service does not keep a pasted list waiting for minutes', async () => {
  const { store } = setup(async (q) => { await new Promise((r) => setTimeout(r, 40)); return [`перевод ${q}`] })
  store.patience = 100
  const c = store.createCourse(1, 'ka', 'ru')
  const r = await store.addWords(1, c, Array.from({ length: 60 }, (_, k) => ({ term: `bare${k}`, translations: [] })))
  // Four at a time, 40 ms each, for 100 ms. A slow machine gets fewer, never more.
  assert.ok(r.added >= 4 && r.added <= 12, `${r.added} translated`)
  assert.equal(r.added + r.failed.length, 60) // the rest stays in the field
})
