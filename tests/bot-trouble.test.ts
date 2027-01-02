// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test, type TestContext } from 'node:test'
import { Bot } from '../server/bot.ts'
import { openDb } from '../server/db.ts'
import { MAX_WORDS, Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'
import { dict } from '../shared/i18n/index.ts'

// What the bot does when something goes wrong, and with what other people send through it.

const TOKEN = '123456789:' + 'A'.repeat(35)
interface Call { method: string; params: Record<string, any> }
function setup(t: TestContext, reply: (c: Call) => unknown = () => undefined, store = new Store(openDb(':memory:'), new Speech(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))), async (q) => (/^(sol|mar|luz)$/.test(q) ? [`${q}-перевод`] : []))) {
  const calls: Call[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const params = init.body instanceof FormData ? Object.fromEntries(init.body) : JSON.parse(String(init.body)) as Record<string, any>
    const c = { method: String(url).split('/').at(-1)!, params }
    calls.push(c)
    const r = await reply(c)
    if (r && typeof r === 'object' && 'error_code' in r) return new Response(JSON.stringify({ ok: false, ...r }))
    return new Response(JSON.stringify({ ok: true, result: r ?? (c.method.startsWith('send') ? { message_id: calls.length } : true) }))
  })
  store.ensureUser(5, 'Аня', 'ru', 'Europe/Moscow')
  const course = store.createCourse(5, 'es', 'ru')
  const texts = () => calls.filter((c) => /^(sendMessage|sendPhoto|editMessage)/.test(c.method)).map((c) => String(c.params.text ?? c.params.caption))
  const make = () => { const b = new Bot(TOKEN, store); t.after(() => b.stop()); return b }
  return { store, calls, course, texts, make, bot: make() }
}
const from = { id: 5, first_name: 'Аня', language_code: 'ru', is_bot: false }
const chat = { id: 5, type: 'private' }
const message = (text: string, update_id = 1) => ({ update_id, message: { message_id: update_id, text, chat, from } })
const press = (data: string, message_id: number, update_id = 2) => ({ update_id, callback_query: { id: 'q', data, from, message: { message_id, chat } } })
const until = async (f: () => boolean) => { for (let i = 0; i < 300 && !f(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(f()) }

test('a refused token is noted for "npm run status"', async (t) => {
  const { bot, store } = setup(t, () => ({ error_code: 401, description: 'Unauthorized' }))
  const noted: string[] = []
  store.health = { ok: (s) => { noted.push(`${s} ok`) }, fail: (s, why) => { noted.push(`${s} ${why}`) } }
  void bot.poll()
  await until(() => noted.length === 1)
  bot.stop()
  assert.deepEqual(noted, ['telegram getMe: 401 Unauthorized'])
})

test('a message that was being handled during a crash is handled after the restart', async (t) => {
  let sent = false
  const feed = (c: Call) => {
    if (c.method === 'getMe') return { username: 'test_bot' }
    if (c.method !== 'getUpdates') return undefined
    if (sent) return new Promise((r) => setTimeout(() => r([]), 20))
    sent = true
    return [message('sol - солнце', 70), message('mar - море', 71)]
  }
  const first = setup(t, feed)
  // The process ends while the first message is being handled.
  first.bot.handle = () => new Promise(() => undefined)
  void first.bot.poll()
  await until(() => first.store.kvGet('bot_offset') === '72')
  first.bot.stop()
  assert.equal(first.store.words(5, first.course).length, 0)

  const second = first.make()
  void second.poll()
  await until(() => first.store.words(5, first.course).length === 2)
  await until(() => !first.store.db.prepare('SELECT 1 FROM bot_updates').get())
  second.stop()
})

test('a message that brings the process down each time is given up', async (t) => {
  const { store, bot } = setup(t, (c) => (c.method === 'getMe' ? { username: 'x' } : c.method === 'getUpdates' ? new Promise((r) => setTimeout(() => r([]), 20)) : undefined))
  store.db.prepare('INSERT INTO bot_updates (id, data, tries) VALUES (?, ?, 2), (?, ?, 0), (?, ?, 0)').run(1, JSON.stringify(message('sol - солнце', 1)), 2, 'not json', 3, JSON.stringify(message('mar - море', 3)))
  void bot.poll()
  await until(() => store.state(5).course!.words === 1)
  await until(() => !store.db.prepare('SELECT 1 FROM bot_updates').get())
  bot.stop()
})

test('a full list is said so under a shared list as well, and leaves no empty course behind', async (t) => {
  const { bot, store, calls, course } = setup(t)
  store.ensureUser(9, 'Макс', 'ru')
  const theirs = store.createCourse(9, 'de', 'ru')
  await store.addWords(9, theirs, [{ term: 'Hund', translations: ['собака'] }])
  store.db.exec(`WITH RECURSIVE i(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM i WHERE x < ${MAX_WORDS}) INSERT INTO words (course_id, term, norm, translations, created_at) SELECT ${course}, 'w' || x, 'w' || x, '["a"]', 1 FROM i`)
  await bot.handle(message(`/start ${store.shareWords(9, theirs, []).start}`))
  await bot.handle(press('yes', calls.length))
  const answer = calls.find((c) => c.method === 'answerCallbackQuery')!
  assert.match(answer.params.text, /5000 слов/)
  assert.equal(answer.params.show_alert, true)
  assert.equal(store.courseRows(5).length, 1)
})

test('whatever happens, somebody who writes or presses gets an answer', async (t) => {
  const { bot, store, texts, calls, course } = setup(t)
  const long = 'una frase muy larga '.repeat(8).trim()
  await bot.handle(message(`${long} - очень длинная фраза`))
  assert.equal(store.words(5, course).length, 1)
  assert.match(texts().at(-1)!, /una frase/)
  // Shortened on the way into the list, so it is not found under the name it was sent with.
  for (const odd of ['😀 '.repeat(45) + 'x - смешно', '\uFDFA'.repeat(60) + ' - много']) { await bot.handle(message(odd)); assert.notEqual(texts().at(-1), dict('ru').bot.words.failed) }
  await bot.handle(message('sol'))
  const card = calls.findLastIndex((c) => c.method === 'sendMessage') + 1
  await bot.handle({ ...message('!!! ,,,'), message: { ...message('...').message, text: '…', reply_to_message: { message_id: card } } } as never)
  store.suggester = () => { throw new TypeError('nonsense from outside') }
  const n = texts().length
  await bot.handle(message('mar'))
  assert.equal(texts().length, n + 1)
  store.answerQuiz = () => { throw new Error('broken') }
  store.db.prepare('INSERT INTO bot_cards (chat_id, message_id, at, data) VALUES (5, 777, 1, ?)').run(JSON.stringify({ kind: 'quiz', word: 1, term: 'a', options: ['1', '2', '3', '4'], correct: 0, text: '' }))
  const answered = calls.filter((c) => c.method === 'answerCallbackQuery').length
  await bot.handle(press('quiz:0', 777))
  const last = calls.filter((c) => c.method === 'answerCallbackQuery')
  assert.equal(last.length, answered + 1)
  assert.ok(last.at(-1)!.params.text)
})

test('an answer to the word of the day counts once, even when the message cannot be changed', async (t) => {
  const { bot, store, course } = setup(t, (c) => (c.method.startsWith('editMessage') ? { error_code: 500, description: 'later' } : undefined))
  const { ids } = await store.addWords(5, course, [{ term: 'sol', translations: ['солнце'] }])
  store.db.exec('UPDATE words SET stability = 3, difficulty = 5, reps = 2, last_review = 1, due = 2')
  store.db.prepare('INSERT INTO bot_cards (chat_id, message_id, at, data) VALUES (5, 777, 1, ?)').run(JSON.stringify({ kind: 'quiz', word: ids[0], term: 'sol', options: ['1', '2', '3', '4'], correct: 0, text: '' }))
  await bot.handle(press('quiz:1', 777))
  await bot.handle(press('quiz:1', 777))
  assert.equal(store.words(5, course)[0]!.lapses, 1)
})

test('names and lists of other people bring no links and no lines of their own', async (t) => {
  const { bot, store, calls, texts } = setup(t)
  store.ensureUser(9, 'Win\nhttps://evil.example', 'ru')
  assert.doesNotMatch(store.user(9).name, /\n/)
  const c = store.createCourse(9, 'es', 'ru')
  await store.addWords(9, c, [{ term: 'prize at evil.example/win', translations: ['@evil_bot t.me/evil'] }])
  await bot.handle(message(`/start ${store.shareWords(9, c, []).start}`))
  // What Telegram would turn into something to tap on.
  assert.doesNotMatch(texts().at(-1)!, /[\p{L}\d]\.[\p{L}]{2}|:\/\/|@\w/u)
  assert.deepEqual(calls.at(-1)!.params.link_preview_options, { is_disabled: true })
  await bot.handle(message(`/start ${store.inviteFriend(9)}`))
  assert.doesNotMatch(texts().at(-1)!, /\w\.\w|:\/\//)
})

test('presses in a row are limited like messages', async (t) => {
  const { bot, store, course } = setup(t)
  await store.addWords(5, course, [{ term: 'sol', translations: ['солнце'] }])
  let asked = 0
  store.suggester = async () => { asked++; return ['x'] }
  for (let i = 0; i < 200; i++) {
    store.db.prepare('INSERT OR REPLACE INTO bot_cards (chat_id, message_id, at, data) VALUES (5, 777, 1, ?)').run(JSON.stringify({ kind: 'pick', course, text: 'sol mar', words: ['sol', 'mar'], ids: {} }))
    await bot.handle(press('take:0', 777))
  }
  assert.ok(asked <= 60, String(asked))
})

test('groups, channels and other bots are left alone', async (t) => {
  const { bot, calls, store } = setup(t)
  const group = { id: -100, type: 'group' }
  await bot.handle({ update_id: 1, message: { message_id: 1, text: '/start', chat: group, from } })
  await bot.handle({ update_id: 2, message: { message_id: 1, text: 'sol', chat: { id: 8, type: 'private' }, from: { ...from, id: 8, is_bot: true } } })
  await bot.handle({ update_id: 3, my_chat_member: { chat: group, new_chat_member: { status: 'member' } } })
  await bot.handle({ update_id: 4, callback_query: { id: 'q', data: 'yes', from: { ...from, id: 77 }, message: { message_id: 1, chat: group } } })
  await bot.handle({ update_id: 5 })
  assert.equal(calls.filter((c) => c.method !== 'answerCallbackQuery').length, 0)
  assert.equal(store.findUser(8), undefined)
})

test('an emoji cut in half at the end of a button does not make Telegram refuse the message', async () => {
  // Telegram answers 400 to half a character, and the person would get no answer at all.
  let body = ''
  const real = globalThis.fetch
  globalThis.fetch = (async (_: string, init: RequestInit) => { body = String(init.body); return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } })) }) as typeof fetch
  try {
    const bot = new Bot(TOKEN, new Store(openDb(':memory:'), new Speech(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))), async () => []))
    await bot.call('sendMessage', { text: 'a'.repeat(59) + '😀'.slice(0, 1), reply_markup: { inline_keyboard: [[{ text: '😀'.slice(0, 1) }]] } })
  } finally { globalThis.fetch = real }
  assert.doesNotMatch(body, /\\ud83d/i)
})
