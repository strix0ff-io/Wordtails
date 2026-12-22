// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { test, type TestContext } from 'node:test'
import { CHECK_USER, signInitData, validateInitData } from '../server/auth.ts'
import { openDb } from '../server/db.ts'
import { createServer, loadAssets } from '../server/http.ts'
import { Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'
import { seeded } from '../shared/lesson.ts'
import type { Lesson } from '../shared/types.ts'

// The server as anybody on the internet and any signed-in person can reach it.

const TOKEN = '123456789:' + 'A'.repeat(35)
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))

async function serve(t: TestContext) {
  const dist = tmp()
  fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><div id="app"></div>')
  const speech = new Speech(tmp(), (async () => new Response(new Uint8Array(900), { headers: { 'content-type': 'audio/mpeg' } })) as typeof fetch)
  const store = new Store(openDb(':memory:'), speech, async (q) => [`перевод ${q}`])
  store.botName = 'test_bot'
  const assets = loadAssets(dist)
  const server = createServer({ store, assets: () => assets, authenticate: (req) => validateInitData(/^tma (.+)$/s.exec(req.headers.authorization ?? '')?.[1] ?? '', TOKEN) })
  await new Promise<void>((go) => server.listen(0, '127.0.0.1', go))
  t.after(() => { server.close(); server.closeAllConnections() })
  const { port } = server.address() as net.AddressInfo
  const login = (id: number) => `tma ${signInitData({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id, first_name: `U${id}`, language_code: 'ru' }) }, TOKEN)}`
  const call = async (id: number, method: string, p: string, body?: unknown, headers: Record<string, string> = {}) => {
    const r = await fetch(`http://127.0.0.1:${port}/api/${p}`, { method, headers: { authorization: login(id), 'x-timezone': 'Europe/Moscow', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })
    return { status: r.status, headers: r.headers, data: (r.headers.get('content-type')?.includes('json') ? await r.json() : await r.arrayBuffer()) as any }
  }
  /** Sends bytes as they are, which fetch would tidy up first. */
  const raw = (text: string) => new Promise<string>((go) => {
    const s = net.connect(port, '127.0.0.1', () => s.end(text))
    let out = ''
    s.on('data', (d) => { out += d.toString('latin1') }).on('error', () => go(out)).on('close', () => go(out))
  })
  return { store, call, raw, port, login }
}
const words = (n: number, from = 0) => Array.from({ length: n }, (_, i) => ({ term: `word${from + i}`, translations: [`слово${from + i}`] }))

test('no path, method or header ends the server', async (t) => {
  const { raw } = await serve(t)
  for (const line of ['GET // HTTP/1.1', 'GET //api/state HTTP/1.1', 'GET http://[ HTTP/1.1', 'GET http://%zz/ HTTP/1.1', 'OPTIONS * HTTP/1.1', 'GET ///x:99999999/ HTTP/1.1', 'GET /\\\\[ HTTP/1.1', 'GET /%00 HTTP/1.1', 'GET /%ff%fe HTTP/1.1', 'POST // HTTP/1.1', 'GET ? HTTP/1.1', 'BREW / HTTP/1.1', 'CONNECT a:1 HTTP/1.1', 'GET /api/%E0%A4%A HTTP/1.1']) {
    const r = await raw(`${line}\r\nHost: x\r\nConnection: close\r\n\r\n`)
    if (!line.startsWith('CONNECT')) assert.match(r, /^HTTP\/1\.1 [24]\d\d/, line)
  }
  assert.match(await raw('GET / HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n'), /^HTTP\/1\.1 /)
  assert.match(await raw('GET /healthz HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n'), /^HTTP\/1\.1 200/)
})

test('every way to the page carries its protection', async (t) => {
  const { port } = await serve(t)
  for (const p of ['/', '/index.html', '/anything', '/index.html?x=1']) {
    const r = await fetch(`http://127.0.0.1:${port}${p}`)
    assert.equal(r.status, 200, p)
    assert.match(r.headers.get('content-security-policy') ?? '', /frame-ancestors/, p)
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff')
  }
})

test('answers of any shape are judged or refused, never an internal error', async (t) => {
  const { call } = await serve(t)
  const c = (await call(1, 'POST', 'courses', { lang: 'en', base: 'ru' })).data.course.id as number
  await call(1, 'POST', `courses/${c}/words`, { words: words(8) })
  const odd: unknown[] = [{ choice: '__proto__' }, { choice: 'constructor' }, { choice: 1e99 }, { choice: null }, { text: 5 }, { text: {} }, { text: 'x'.repeat(5000) }, { missed: 'all' }, { missed: [{}] }, { picks: {} }, { picks: ['0'] }, { index: '__proto__', text: 'a' }, { bool: 'true' }, 'text', 7, [], true, { text: 'a', appeal: {} }, { bet: 'toString', choice: 0 }, {}]
  for (const response of odd) {
    const l = (await call(1, 'POST', `courses/${c}/lesson`, { source: 'practice' })).data.lesson as Lesson
    const r = await call(1, 'POST', 'finish', { lessonId: l.id, answers: l.exercises.map((e) => ({ id: e.id, attempt: 1, response })) })
    assert.ok(r.status === 200 || r.status === 400, `${JSON.stringify(response)?.slice(0, 60)}: ${r.status} ${JSON.stringify(r.data).slice(0, 80)}`)
  }
  for (const r of (await call(1, 'GET', `courses/${c}/words`)).data.words) for (const m of r.mistakes) assert.equal(typeof m.given, 'string')
})

test('a thousand spellings of a time zone are one time zone', async () => {
  const { isTimeZone, zoneCount, localDay } = await import('../shared/days.ts')
  const before = zoneCount()
  for (let i = 0; i < 2000; i++) { const z = [...'europe/amsterdam'].map((ch, k) => ((i >> k) & 1 ? ch.toUpperCase() : ch)).join(''); if (isTimeZone(z)) localDay(Date.now(), z) }
  for (let i = 0; i < 1400; i++) { const z = `+${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`; if (isTimeZone(z)) localDay(Date.now(), z) }
  assert.ok(zoneCount() - before < 1000, `${zoneCount() - before} formatters`)
})

test('a recording is asked for again once the word has changed', async (t) => {
  const { call, login, port } = await serve(t)
  const c = (await call(1, 'POST', 'courses', { lang: 'en', base: 'ru' })).data.course.id as number
  const id = (await call(1, 'POST', `courses/${c}/words`, { words: words(1) })).data.ids[0] as number
  const ask = (etag?: string) => fetch(`http://127.0.0.1:${port}/api/words/${id}/audio`, { headers: { authorization: login(1), ...(etag ? { 'if-none-match': etag } : {}) } })
  const a = await ask()
  assert.equal(a.status, 200)
  assert.match(a.headers.get('cache-control')!, /no-cache/)
  assert.equal((await ask(a.headers.get('etag')!)).status, 304)
  await call(1, 'PATCH', `words/${id}`, { term: 'other' })
  assert.equal((await ask(a.headers.get('etag')!)).status, 200)
  // Nobody else hears or learns anything.
  await call(2, 'GET', 'state')
  assert.equal((await call(2, 'GET', `words/${id}/audio`)).status, 404)
})

test('random requests from several people: no internal error, nobody touches another one', async (t) => {
  const { call, store } = await serve(t)
  const rnd = seeded(20261219)
  const pick = <T>(a: T[]): T => a[Math.floor(rnd() * a.length)]!
  const ids: Record<number, { courses: number[]; words: number[]; lessons: Lesson[] }> = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((id) => [id, { courses: [], words: [], lessons: [] }]))
  // The third one only watches: whatever the others do with the ids, this must stay.
  const mine = (await call(3, 'POST', 'courses', { lang: 'es', base: 'ru' })).data.course.id as number
  ids[3]!.words = (await call(3, 'POST', `courses/${mine}/words`, { words: words(6, 900) })).data.ids
  ids[3]!.lessons = [(await call(3, 'POST', `courses/${mine}/lesson`, { source: 'path' })).data.lesson]
  ids[3]!.courses = [mine]
  const snapshot = () => JSON.stringify([store.db.prepare('SELECT * FROM words WHERE course_id = ?').all(mine), store.db.prepare('SELECT * FROM courses WHERE user_id = 3').all(), store.db.prepare('SELECT id, finished_at, settled FROM lessons WHERE user_id = 3').all(), store.db.prepare('SELECT buttons, xp, course_id, owned FROM users WHERE id = 3').all()])
  const before = snapshot()
  const junk = () => pick<unknown>([null, 0, -1, 1.5, 1e21, NaN, '', ' ', '__proto__', 'a\u0000b', '😀'.repeat(60), '\ud83d', 'مرحبا', '\u202eabc', 'x'.repeat(3000), [], [[]], {}, { length: 5 }, true, ['perro'], [null], '../../etc/passwd', '%', '"\';--'])
  let me = ids[1]!
  // Mostly one's own, often enough somebody else's.
  const any = (k: 'courses' | 'words') => (rnd() < 0.75 && me[k].length ? pick(me[k].slice(-6)) : pick([...Object.values(ids).flatMap((x) => x[k]), 0, 999_999]))
  const term = () => pick(['sol', 'mar', 'Luz', 'cama', 'el perro', '犬', '😀😀', '...', 'a'.repeat(150), 'كلب', String(Math.floor(rnd() * 40))])
  const word = () => (rnd() < 0.25 ? junk() : { term: rnd() < 0.15 ? junk() : term(), translations: rnd() < 0.15 ? junk() : [pick(['солнце', 'море', '', '!!', 'a, b; c'])], example: pick([undefined, 'El perro duerme mucho.', junk()]), exampleSrc: pick([undefined, 'tatoeba:1:me', junk()]), reading: junk() })
  const answer = (l: Lesson) => l.exercises.map((e) => ({ id: e.id, attempt: 1, response: rnd() < 0.1 ? junk() : e.type === 'intro' ? { seen: true } : 'options' in e ? { choice: rnd() < 0.7 ? e.correct : junk() } : e.type === 'match' ? { missed: pick<unknown>([[], e.wordIds, junk()]) } : e.type === 'speed' ? { picks: e.items.map((i) => i.correct) } : e.type === 'trueFalse' ? { bool: e.truth } : { text: pick<unknown>([e.accept[0], 'zzz', junk()]), index: 1, appeal: pick([true, undefined]) } }))
  const count: Record<string, number> = {}
  // Asked for often: most lessons belong to somebody else or are gone by then, and a few have to be finished.
  const some = () => (rnd() < 0.8 && me.lessons.length ? me.lessons.at(-1)! : pick([...me.lessons, ...ids[3]!.lessons]))
  const finish = (): [string, string, unknown] => { const l = some(); return ['POST', 'finish', { lessonId: l.id, answers: rnd() < 0.1 ? junk() : answer(l) }] }
  const abandon = (): [string, string, unknown] => { const l = some(); return ['POST', 'abandon', { lessonId: l.id, answers: answer(l).slice(0, 4), at: junk() }] }
  const needed = ['POST finish', 'POST abandon', 'POST courses/#/lesson', 'POST courses/#/restore', 'POST courses/#/share', 'POST words/delete', 'POST friend/invite', 'PATCH words/#']
  for (let i = 0; i < 2800; i++) {
    const u = pick([1, 2, 4, 5, 6, 7, 8, 9, 10, 11])
    me = ids[u]!
    const [method, where, body] = pick<() => [string, string, unknown?]>([
      () => ['GET', 'state'], () => ['POST', 'courses', { lang: pick<unknown>(['en', 'es', 'ja', 'ar', junk()]), base: pick<unknown>(['ru', 'en', junk()]) }],
      () => ['POST', `courses/${any('courses')}/words`, { words: rnd() < 0.1 ? junk() : Array.from({ length: 1 + Math.floor(rnd() * 4) }, word) }], () => ['POST', `courses/${any('courses')}/words`, { words: words(4, Math.floor(rnd() * 30)) }],
      () => ['GET', `courses/${any('courses')}/words`], () => ['GET', `courses/${any('courses')}/suggest?q=${encodeURIComponent(String(term()))}`], () => ['GET', `courses/${any('courses')}/phrases?q=x`], () => ['GET', `courses/${any('courses')}/theme?name=constructor`],
      () => ['GET', `words/${any('words')}/audio`], () => ['GET', `courses/${any('courses')}/sample/${pick([0, 1, 9999])}/audio`], () => ['PATCH', `words/${any('words')}`, { term: pick<unknown>([undefined, term(), junk()]), translations: pick<unknown>([undefined, ['да'], junk()]), note: junk(), alts: pick<unknown>([undefined, ['x'], junk()]) }],
      () => ['DELETE', `words/${any('words')}`], () => ['POST', 'words/delete', { ids: pick<unknown>([[any('words'), any('words')], junk()]) }], () => ['POST', `words/${any('words')}/snooze`, { on: junk() }], () => ['POST', `words/${any('words')}/next`, {}],
      () => ['POST', `courses/${any('courses')}/undo`, { batch: junk() }], () => ['POST', `courses/${any('courses')}/select`, {}], () => ['DELETE', `courses/${any('courses')}`], () => ['POST', `courses/${any('courses')}/restore`, {}],
      () => ['POST', `courses/${any('courses')}/lesson`, { source: pick<unknown>(['path', 'review', 'sprint', 'practice', 'welcome', 'checkpoint', junk()]) }], () => ['POST', `courses/${any('courses')}/trial`, {}], () => ['POST', `courses/${any('courses')}/chest`, {}],
      () => ['POST', `courses/${any('courses')}/unit`, { unit: pick<unknown>([0, 1, junk()]), name: junk() }], () => ['POST', `courses/${any('courses')}/share`, { ids: junk() }], () => ['POST', 'friend/invite', {}], () => ['DELETE', 'friend'],
      finish, finish, finish, finish, abandon, abandon,
      () => ['POST', 'shop/buy', { item: pick<unknown>(['freeze', 'bow', 'party', junk()]) }], () => ['POST', 'shop/wear', { who: pick<unknown>(['dog', junk()]), slot: pick<unknown>(['neck', junk()]), item: pick<unknown>(['bow', null, junk()]) }],
      () => ['POST', 'settings', { lang: junk(), goal: pick<unknown>([10, 50, junk()]), reminderHour: junk(), theme: junk(), onboarded: pick<unknown>([true, junk()]), sound: junk() }], () => ['POST', 'notice', {}], () => ['POST', 'nothing', {}], () => ['POST', 'export', {}], () => ['PUT', 'state', {}],
    ])()
    const req = [method, where, body] as const
    const r = await call(u, method, where, method === 'GET' ? undefined : body, { 'x-timezone': pick(['Europe/Moscow', 'Pacific/Auckland', 'nowhere', 'America/Los_Angeles']) })
    const key = `${req[0]} ${req[1].replace(/\d+/g, '#').replace(/\?.*/, '')}`
    if (r.status < 400) count[key] = (count[key] ?? 0) + 1
    assert.ok(r.status < 500, `${req[0]} ${req[1]} ${JSON.stringify(req[2])?.slice(0, 300)} -> ${r.status}`)
    if (r.status === 429) continue
    if (r.data.lesson && /lesson$/.test(req[1])) me.lessons.push(r.data.lesson)
    if (r.data.ids) me.words.push(...r.data.ids)
    const s = r.data.state ?? (r.data.user ? r.data : null)
    if (s) {
      me.courses = [...new Set([...me.courses, ...s.courses.map((c: { id: number }) => c.id), ...s.deleted.map((c: { id: number }) => c.id)])]
      assert.ok(s.buttons >= 0 && s.xp >= 0 && s.streak.count >= 0 && s.streak.freezes <= 2 && s.streak.count <= s.streak.best)
      for (const q of s.today.quests) assert.ok(q.progress <= q.target && q.done === (q.progress >= q.target))
    }
  }
  assert.equal(snapshot(), before)
  for (const must of needed) assert.ok(count[must], `${must} never succeeded: ${JSON.stringify(count)}`)
})

test('a connection of the tunnel is not closed while the tunnel still counts on it', async (t) => {
  const { port } = await serve(t)
  const r = await fetch(`http://127.0.0.1:${port}/healthz`)
  assert.ok(Number(/timeout=(\d+)/.exec(r.headers.get('keep-alive') ?? '')?.[1]) > 90)
})

test('what a slow or broken sender leaves behind is closed', async (t) => {
  const { port, login } = await serve(t)
  const r = await new Promise<string>((go) => {
    const req = http.request({ port, host: '127.0.0.1', method: 'POST', path: '/api/settings', headers: { authorization: login(1), 'content-length': 100 } })
    req.on('error', (e) => go(e.message))
    req.write('{"lang"')
    setTimeout(() => req.destroy(), 50)
  })
  assert.ok(r)
  assert.equal((await fetch(`http://127.0.0.1:${port}/healthz`)).status, 200)
})

test('the check of the public address can remove its user and nobody else', async (t) => {
  const { store, call } = await serve(t)
  const tables = (store.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((x) => x.name).filter((x) => x !== 'ids' && x !== 'suggestions')
  const rows = () => JSON.stringify(tables.map((x) => store.db.prepare(`SELECT * FROM ${x}`).all()))
  const use = async (id: number) => {
    const c = (await call(id, 'POST', 'courses', { lang: 'es', base: 'ru' })).data.course.id
    await call(id, 'POST', `courses/${c}/words`, { words: words(3) })
    const { lesson } = (await call(id, 'POST', `courses/${c}/lesson`, { source: 'path' })).data as { lesson: Lesson }
    assert.equal((await call(id, 'POST', 'finish', { lessonId: lesson.id, answers: lesson.exercises.map((e) => ({ id: e.id, attempt: 1, response: { seen: true } })) })).status, 200)
    return c as number
  }
  await use(77)
  const before = rows()
  await call(CHECK_USER, 'DELETE', `courses/${await use(CHECK_USER)}`)
  await use(CHECK_USER)
  assert.notEqual(rows(), before)
  assert.equal((await call(CHECK_USER, 'DELETE', 'user')).status, 200)
  assert.equal(rows(), before)
  assert.equal((await call(77, 'DELETE', 'user')).status, 404)
  assert.equal(rows(), before)
})
