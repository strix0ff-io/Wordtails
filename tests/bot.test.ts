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
import { Lexicon } from '../server/lexicon.ts'
import { Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'
import { dict } from '../shared/i18n/index.ts'
import { linesFor } from '../shared/lines/index.ts'
import type { Who } from '../shared/types.ts'

const TOKEN = '123456789:' + 'A'.repeat(35)
interface Call { method: string; params: Record<string, unknown> }

function setup(t: TestContext, reply: (c: Call) => unknown = () => true) {
  const clock = { now: Date.UTC(2026, 4, 4, 16, 30) } // 19:30 in Moscow
  const store = new Store(openDb(':memory:'), new Speech(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))), async () => [], () => clock.now)
  const calls: Call[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const params: Record<string, unknown> = {}
    if (init.body instanceof FormData) for (const [k, v] of init.body.entries()) params[k] = typeof v === 'string' && /^[[{]/.test(v) ? JSON.parse(v) : v
    else Object.assign(params, JSON.parse(String(init.body)))
    const c = { method: url.split('/').at(-1)!, params }
    calls.push(c)
    const r = reply(c)
    if (r && typeof r === 'object' && 'error_code' in r) return new Response(JSON.stringify({ ok: false, ...r }))
    return new Response(JSON.stringify({ ok: true, result: c.method.startsWith('send') ? { message_id: calls.length, photo: [{ file_id: 'F' }] } : r }))
  })
  return { store, calls, clock, bot: new Bot(TOKEN, store) }
}
const until = async (f: () => boolean) => { for (let i = 0; i < 300 && !f(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(f()) }
const message = (text: string, code = 'ru') => ({ update_id: 1, message: { message_id: 1, text, chat: { id: 5, type: 'private' }, from: { id: 5, first_name: 'Аня', language_code: code, is_bot: false } } })

test('/start answers in the language of the person, with a button that opens the app', async (t) => {
  const { bot, calls, store } = setup(t)
  bot.setUrl('https://one.trycloudflare.com')
  await until(() => calls.some((c) => c.method === 'setMyCommands'))
  await bot.handle(message('/start'))
  const ru = calls.find((c) => c.method === 'sendPhoto')!
  assert.match(String(ru.params.caption), /Привет, Аня!/)
  assert.equal((ru.params.reply_markup as { inline_keyboard: { web_app: { url: string } }[][] }).inline_keyboard[0]![0]!.web_app.url, 'https://one.trycloudflare.com')
  assert.equal(store.user(5).chat_ok, 1)
  await bot.handle({ ...message('/start', 'pl'), message: { ...message('/start', 'pl').message, chat: { id: 6, type: 'private' }, from: { id: 6, first_name: 'Max', language_code: 'pl', is_bot: false } } })
  assert.match(String(calls.filter((c) => c.method === 'sendPhoto').at(-1)!.params.caption), /Hi, Max!/)
  await bot.handle({ ...message('/start', 'de-AT'), message: { ...message('/start', 'de-AT').message, chat: { id: 7, type: 'private' }, from: { id: 7, first_name: 'Max', language_code: 'de-AT', is_bot: false } } })
  assert.match(String(calls.filter((c) => c.method === 'sendPhoto').at(-1)!.params.caption), /Hallo, Max!/)
  bot.stop()
})

test('a new address reaches the menu button of every chat and the buttons of old messages', async (t) => {
  const { bot, calls } = setup(t)
  bot.setUrl('https://one.trycloudflare.com')
  await bot.handle(message('/start'))
  calls.length = 0
  bot.setUrl('https://two.trycloudflare.com')
  await until(() => calls.some((c) => c.method === 'editMessageReplyMarkup'))
  const menus = calls.filter((c) => c.method === 'setChatMenuButton' && JSON.stringify(c.params).includes('two.'))
  assert.deepEqual(menus.map((c) => c.params.chat_id), [undefined, 5])
  assert.match(JSON.stringify(calls.find((c) => c.method === 'editMessageReplyMarkup')!.params), /two\.trycloudflare/)
  bot.stop()
})

test('/remind switches reminders, and a reminder goes out once a day', async (t) => {
  const { bot, calls, store } = setup(t)
  store.ensureUser(5, 'Аня', 'ru', 'Europe/Moscow')
  const c = store.createCourse(5, 'es', 'ru')
  await store.addWords(5, c, [{ term: 'sol', translations: ['солнце'] }])
  store.updateSettings(5, { onboarded: true, chatOk: true })
  calls.length = 0
  await bot.handle(message('/remind'))
  await bot.remind()
  assert.equal(calls.filter((x) => x.method.startsWith('send')).length, 1) // only the reply to the command
  await bot.handle(message('/remind'))
  await bot.remind(); await bot.remind()
  assert.equal(calls.filter((x) => x.method.startsWith('send')).length, 3)
})

test('somebody who blocked the bot is not written to again, and errors never show the token', async (t) => {
  const { bot, store } = setup(t, (c) => (c.method.startsWith('send') ? { error_code: 403, description: 'bot was blocked by the user' } : true))
  store.ensureUser(5, 'Аня', 'ru')
  store.setChatOk(5, true)
  assert.equal(await bot.say(5, 'ru', 'привет', 'dog', 'happy', null), false)
  assert.equal(store.user(5).chat_ok, 0)
  t.mock.method(globalThis, 'fetch', async (url: string) => { throw new Error(`failed ${url}`) })
  await assert.rejects(bot.call('getMe'), (e: Error) => !e.message.includes(TOKEN))
})

test('words are exported as one table per course that can be pasted back', async (t) => {
  const files: string[] = []
  const { bot, calls, store } = setup(t, (c) => { if (c.params.words instanceof Blob) files.push((c.params.words as File).name); return true })
  store.ensureUser(5, 'Аня', 'ru')
  const es = store.createCourse(5, 'es', 'ru')
  await store.addWords(5, es, [{ term: 'el perro', translations: ['собака', 'пёс'], example: 'El perro, "Rex", duerme.' }])
  store.createCourse(5, 'de', 'ru')
  assert.equal(await bot.sendWords(5), true)
  const sent = calls.filter((c) => c.method === 'sendDocument')
  assert.equal(sent.length, 1) // the empty course is left out
  assert.match(files[0]!, /^wordtails-spanish-.*\.csv$/)
  const text = await (sent[0]!.params.words as Blob).text()
  assert.match(text, /el perro,"собака; пёс","El perro, ""Rex"", duerme\."/)
})

type Markup = { inline_keyboard: { text: string; callback_data: string }[][] }
const press = (data: string, messageId: number) => ({ update_id: 2, callback_query: { id: 'q', data, from: { id: 5, first_name: 'Аня', language_code: 'ru', is_bot: false }, message: { message_id: messageId, chat: { id: 5, type: 'private' } } } })

async function withCourses(t: TestContext) {
  const x = setup(t)
  const words: Record<string, string[]> = { awkward: ['неуклюжий', 'неловкий'], perro: ['собака'], Hund: ['собака'], dog: ['собака'], 'неловкий': ['awkward'], lluvia: ['дождь'], ventana: ['окно'] }
  x.store.suggester = async (q) => words[q] ?? []
  x.store.ensureUser(5, 'Аня', 'ru', 'Europe/Moscow')
  const de = x.store.createCourse(5, 'de', 'ru')
  const en = x.store.createCourse(5, 'en', 'ru')
  const last = () => x.calls.filter((c) => c.method === 'sendMessage' || c.method === 'editMessageText').at(-1)!
  const buttons = () => ((last().params.reply_markup as Markup | undefined)?.inline_keyboard ?? []).flat().map((b) => b.callback_data)
  // The fake API numbers messages by call.
  const id = () => x.calls.filter((c) => !c.method.startsWith('edit') && c.method.startsWith('send') && c.method !== 'sendChatAction').length && x.calls.findLastIndex((c) => c.method === 'sendMessage') + 1
  return { ...x, de, en, last, buttons, id }
}

test('a word sent to the bot is added with a translation, which can be changed or taken back', async (t) => {
  const { bot, store, en, de, last, buttons, id } = await withCourses(t)
  await bot.handle(message('awkward'))
  assert.match(String(last().params.text), /^awkward: неуклюжий\./)
  assert.deepEqual(store.words(5, en).map((w) => [w.term, w.translations]), [['awkward', ['неуклюжий']]])
  assert.deepEqual(buttons(), ['tr', 'courses', 'del'])
  const card = id()
  await bot.handle(press('tr', card))
  assert.deepEqual(buttons(), ['set:0', 'set:1', 'back'])
  await bot.handle(press('set:1', card))
  assert.deepEqual(store.words(5, en)[0]!.translations, ['неловкий'])
  // A reply to the card is a translation typed by hand.
  await bot.handle({ ...message('нескладный, неудобный'), message: { ...message('нескладный, неудобный').message, reply_to_message: { message_id: card } } })
  assert.deepEqual(store.words(5, en)[0]!.translations, ['нескладный', 'неудобный'])
  await bot.handle(press('del', card))
  assert.equal(store.words(5, en).length, 0)
  await bot.handle(press('del', card)) // the card is gone: the button answers and nothing breaks
  assert.equal(store.words(5, de).length, 0)
})

test('the word can move to another course', async (t) => {
  const { bot, store, en, de, buttons, id } = await withCourses(t)
  store.selectCourse(5, en)
  await bot.handle(message('Hund'))
  const card = id()
  await bot.handle(press('courses', card))
  assert.deepEqual(buttons(), [`move:${de}`, 'back'])
  await bot.handle(press(`move:${de}`, card))
  assert.equal(store.words(5, en).length, 0)
  assert.deepEqual(store.words(5, de).map((w) => w.term), ['Hund'])
})

test('pairs, lists, words in the own language and sentences', async (t) => {
  const { bot, store, en, calls, last, buttons, id, clock } = await withCourses(t)
  store.selectCourse(5, en)
  await bot.handle(message('cat - кот, кошка'))
  assert.deepEqual(store.words(5, en).at(-1)!.translations, ['кот', 'кошка'])
  await bot.handle(message('неловкий'))
  assert.deepEqual([store.words(5, en).at(-1)!.term, store.words(5, en).at(-1)!.translations], ['awkward', ['неловкий']])
  clock.now += 1000
  await bot.handle(message('rain - дождь\nsnow, снег\nwind ветер\nzzzz'))
  assert.equal(store.words(5, en).length, 5)
  assert.match(String(last().params.text), /3 слова[\s\S]*zzzz/)
  await bot.handle(press('undo', id()))
  assert.equal(store.words(5, en).length, 2)
  // A forwarded sentence offers its words and becomes the example.
  await bot.handle(message('The dog waited outside the old bakery all morning.'))
  assert.equal(store.words(5, en).length, 2)
  const at = (last().params.reply_markup as Markup).inline_keyboard.flat().find((b) => b.text === 'dog')!
  await bot.handle(press(at.callback_data, id()))
  const dog = store.words(5, en).at(-1)!
  assert.deepEqual([dog.term, dog.translations, dog.example], ['dog', ['собака'], 'The dog waited outside the old bakery all morning.'])
  assert.ok(buttons().length > 2)
  assert.ok(calls.filter((c) => c.method === 'answerCallbackQuery').length >= 2)
})

test('without a course the bot sends the person to the app, and commands are not words', async (t) => {
  const { bot, calls, store } = setup(t)
  bot.setUrl('https://one.trycloudflare.com')
  await bot.handle(message('awkward'))
  assert.equal(calls.filter((c) => c.method === 'sendPhoto').at(-1)!.params.caption, dict('ru').bot.words.noCourse)
  store.createCourse(5, 'en', 'ru')
  await bot.handle(message('/help'))
  await bot.handle(message('/unknown'))
  assert.equal(store.state(5).course!.words, 0)
  bot.stop()
})

test('a reminder brings one due word; the answer counts as half a review and not as a lesson', async (t) => {
  const { bot, calls, store, clock } = setup(t, (c) => (c.method === 'editMessageCaption' ? true : true))
  bot.setUrl('https://one.trycloudflare.com')
  store.ensureUser(5, 'Аня', 'ru', 'Europe/Moscow')
  const c = store.createCourse(5, 'es', 'ru')
  await store.addWords(5, c, [{ term: 'sol', translations: ['солнце'] }, { term: 'mar', translations: ['море'] }])
  store.updateSettings(5, { onboarded: true, chatOk: true })
  store.db.exec(`UPDATE words SET stability = 3, difficulty = 5, reps = 2, last_review = ${clock.now - 5 * 86_400_000}, due = ${clock.now - 86_400_000}`)
  calls.length = 0
  await bot.remind()
  const sent = calls.filter((x) => x.method === 'sendPhoto')
  assert.equal(sent.length, 1)
  const keys = (sent[0]!.params.reply_markup as Markup).inline_keyboard.flat()
  assert.equal(keys.length, 5) // four answers and the way into the app
  const term = /«(sol|mar)»/.exec(String(sent[0]!.params.caption))![1]!
  const right = keys.find((k) => k.text === (term === 'sol' ? 'солнце' : 'море'))!
  const id = calls.findIndex((x) => x.method === 'sendPhoto') + 1
  const pressed = (data: string) => ({ update_id: 3, callback_query: { ...press(data, id).callback_query, message: { message_id: id, chat: { id: 5, type: 'private' }, photo: [{}] } } })
  await bot.handle(pressed(right.callback_data))
  const edit = calls.find((x) => x.method === 'editMessageCaption')!
  assert.ok(String(edit.params.caption).includes(`${term}: ${right.text}`))
  const w = store.words(5, c).find((x) => x.term === term)!
  assert.ok(w.due! > clock.now && w.reps === 3)
  const s = store.state(5)
  assert.deepEqual([s.streak.count, s.xp, s.today.xp], [0, 0, 0])
  // A second press finds nothing left to answer.
  await bot.handle(pressed(right.callback_data))
  assert.equal(store.words(5, c).find((x) => x.term === term)!.reps, 3)
  // Still one message a day.
  await bot.remind()
  assert.equal(calls.filter((x) => x.method === 'sendPhoto').length, 1)
  bot.stop()
})

test('whoever sends a reminder also asks the word and comments on the answer; an old card is answered by the dog', async (t) => {
  const { bot, calls, store, clock } = setup(t)
  bot.setUrl('https://one.trycloudflare.com')
  store.ensureUser(5, 'Аня', 'ru', 'Europe/Moscow')
  const c = store.createCourse(5, 'es', 'ru')
  await store.addWords(5, c, [{ term: 'sol', translations: ['солнце'] }])
  store.updateSettings(5, { onboarded: true, chatOk: true })
  const say = dict('ru').bot.words
  const keep = (id: number, card: object) => store.db.prepare('INSERT OR REPLACE INTO bot_cards (chat_id, message_id, at, data) VALUES (5, ?, 1, ?)').run(id, JSON.stringify(card))
  const answer = async (id: number, i: number) => {
    await bot.handle({ update_id: 3, callback_query: { ...press(`quiz:${i}`, id).callback_query, message: { message_id: id, chat: { id: 5, type: 'private' }, photo: [{}] } } })
    return String(calls.findLast((x) => x.method === 'editMessageCaption')!.params.caption)
  }
  const seen = new Set<Who>()
  for (let day = 0; day < 60 && seen.size < 4; day++, clock.now += 86_400_000) {
    store.db.exec(`UPDATE words SET stability = 3, difficulty = 5, reps = 2, last_review = ${clock.now - 5 * 86_400_000}, due = ${clock.now - 86_400_000}`)
    calls.length = 0
    await bot.remind()
    const id = calls.findIndex((x) => x.method === 'sendPhoto') + 1
    if (!id) continue
    const card = JSON.parse((store.db.prepare('SELECT data FROM bot_cards WHERE message_id = ?').get(id) as { data: string }).data) as { who: Who; text: string; correct: number }
    const { who, text, correct } = card
    seen.add(who)
    assert.ok((['remindStart', 'remindAway'] as const).some((m) => linesFor('ru', who, m).includes(text)), `${who}: ${text}`)
    assert.equal(calls[id - 1]!.params.caption, `${text}\n\n${say.quiz[who]('sol')}`)
    assert.equal(await answer(id, correct), `${text}\n\n${say.quizRight[who]('sol', 'солнце')}`)
    keep(id, card)
    assert.equal(await answer(id, (correct + 1) % 4), `${text}\n\n${say.quizWrong[who]('sol', 'солнце')}`)
    const { who: _, ...old } = card
    keep(id, old)
    assert.equal(await answer(id, correct), `${text}\n\n${say.quizRight.dog('sol', 'солнце')}`)
    keep(id, old)
    assert.equal(await answer(id, (correct + 1) % 4), `${text}\n\n${say.quizWrong.dog('sol', 'солнце')}`)
  }
  assert.deepEqual([...seen].sort(), ['cat', 'dog', 'fox', 'hedgehog'])
  bot.stop()
})

test('on Sunday the reminder looks back at the week', async (t) => {
  const { bot, calls, store, clock } = setup(t)
  store.ensureUser(5, 'Аня', 'ru', 'Europe/Moscow')
  const c = store.createCourse(5, 'es', 'ru')
  await store.addWords(5, c, [{ term: 'sol', translations: ['солнце'] }])
  store.updateSettings(5, { onboarded: true, chatOk: true })
  store.db.exec("INSERT OR REPLACE INTO days (user_id, day, lessons, grown) VALUES (5, '2026-05-08', 3, 12)")
  store.db.prepare('UPDATE words SET mistakes = ?').run(JSON.stringify([{ given: 'луна', type: 'typeTr', n: 3, at: Date.UTC(2026, 4, 8) }]))
  clock.now = Date.UTC(2026, 4, 10, 16, 30)
  calls.length = 0
  await bot.remind()
  const text = String(calls.find((x) => x.method.startsWith('send'))!.params.caption)
  assert.match(text, /3 урока, и 12 слов ты теперь помнишь лучше[\s\S]*sol \(солнце\)/)
})

test('links: a list and an invitation wait for a yes', async (t) => {
  const { bot, store, last, buttons, id } = await withCourses(t)
  store.ensureUser(9, 'Макс', 'ru', 'Europe/Moscow')
  const es = store.createCourse(9, 'es', 'ru')
  await store.addWords(9, es, [{ term: 'sol', translations: ['солнце'] }, { term: 'mar', translations: ['море'] }])
  await bot.handle(message(`/start ${store.shareWords(9, es, []).start}`))
  assert.match(String(last().params.text), /Макс[\s\S]*2 слова[\s\S]*sol: солнце/)
  assert.deepEqual(buttons(), ['yes', 'no'])
  assert.equal(store.courseRows(5).length, 2)
  await bot.handle(press('yes', id()))
  const mine = store.courseRows(5).find((c) => c.lang === 'es')!
  assert.equal(store.words(5, mine.id).length, 2)

  await bot.handle(message(`/start ${store.inviteFriend(9)}`))
  assert.match(String(last().params.text), /общую серию/)
  assert.equal(store.friend(5), null)
  await bot.handle(press('yes', id()))
  assert.equal(store.friend(5)!.name, 'Макс')
  assert.equal(store.friend(9)!.name, 'Аня')
  await bot.handle(message('/start f_000000000000'))
  assert.match(String(last().params.text), /не работает/)
})

test('a flood of messages is cut off with one answer', async (t) => {
  const { bot, calls } = await withCourses(t)
  for (let i = 0; i < 40; i++) await bot.handle(message('zzzz'))
  assert.ok(calls.filter((c) => c.method === 'sendMessage').length <= 31)
  assert.equal(calls.filter((c) => c.method === 'sendMessage').at(-1)!.params.text, dict('ru').bot.words.slow)
})

test('a word sent again keeps its translations, and a misspelled one is not taken for the own language', async (t) => {
  const { bot, store, last } = await withCourses(t)
  store.lexicon = new Lexicon(path.join(import.meta.dirname, 'fixtures'), 0)
  store.ensureUser(6, 'Ann', 'en', 'Europe/London')
  const ru = store.createCourse(6, 'de', 'en')
  const from = (text: string) => ({ ...message(text), message: { ...message(text).message, chat: { id: 6, type: 'private' }, from: { id: 6, first_name: 'Ann', language_code: 'en', is_bot: false } } })
  store.suggester = async (q) => (q === 'house' ? ['Haus'] : q === 'Hund' ? ['dog'] : [])
  await bot.handle(from('house')) // an English word: how do you say it?
  assert.deepEqual(store.words(6, ru).map((w) => [w.term, w.translations]), [['Haus', ['house']]])
  await bot.handle(from('Hunt')) // neither German nor English as far as anybody knows
  assert.equal(store.words(6, ru).length, 1)
  await bot.handle(from('Hund - hound'))
  await bot.handle(from('Hund'))
  assert.deepEqual(store.words(6, ru).at(-1)!.translations, ['hound'])
  assert.equal(last().params.text, dict('en').bot.words.known('Hund', 'hound'))
  await bot.handle(from('Hund - dog'))
  assert.deepEqual(store.words(6, ru).at(-1)!.translations, ['hound', 'dog'])
  assert.equal(last().params.text, dict('en').bot.words.knownMore('Hund', 'hound, dog'))
})
