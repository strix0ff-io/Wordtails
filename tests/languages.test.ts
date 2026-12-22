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
import type { Dictionary } from '../server/dictionary.ts'
import { Fit } from '../server/fit.ts'
import { loadAssets } from '../server/http.ts'
import { Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'
import { unsuitable } from '../server/unsuitable.ts'
import { checkAnswer } from '../shared/check.ts'
import { conceptRow } from '../shared/fallback.ts'
import { grade } from '../shared/grade.ts'
import { dict, UI_LANGS } from '../shared/i18n/index.ts'
import { alsoWritten, buildLesson, buildTrial, letterKeys, makeExercise, seeded, type BuildInput } from '../shared/lesson.ts'
import { fill } from '../shared/lines/index.ts'
import { parseWordList } from '../shared/list.ts'
import type { WordSource } from '../shared/types.ts'

// Courses in all combinations of languages: what is true for Spanish words with Russian
// translations has to be true for Spanish words with Japanese ones.

const word = (id: number, term: string, translations: string[], strength = 3): WordSource => ({ id, term, translations, example: '', strength, audio: false })
const input = (lang: string, base: string, words: WordSource[]): BuildInput => ({ lang, base, kind: 'learn', words, all: words, listening: false, rng: seeded(7) })
const PAIRS = [['en', 'es'], ['de', 'it'], ['es', 'ja'], ['ja', 'zh'], ['en', 'ar'], ['ar', 'fr'], ['zh', 'ja'], ['fr', 'de']] as const

const typed = (lang: string, base: string, term: string, translation: string, given: string) => {
  const w = word(1, term, [translation])
  const ex = makeExercise('typeTr', w, { ...input(lang, base, [w]), read: (x) => (x === '犬' ? 'いぬ' : x === '静か' ? 'しずか' : null) })!
  return grade(ex, { text: given }, lang, base).ok
}

test('lessons can be built and solved in every pair of languages', () => {
  for (const [lang, base] of PAIRS) {
    const words = [0, 2, 5, 9, 13, 18, 22].map((i, n) => word(n + 1, conceptRow(lang)[i]!, [conceptRow(base)[i]!], n % 5))
    const list = [...buildLesson(input(lang, base, words)), ...buildTrial(words.slice(0, 5), input(lang, base, words))]
    assert.ok(list.length >= 12, `${lang} ${base}`)
    for (const ex of list) {
      if ('options' in ex) { assert.equal(new Set(ex.options).size, ex.options.length); assert.ok(grade(ex, { choice: ex.correct }, lang, base).ok) }
      if (ex.type === 'typeTerm' || ex.type === 'typeTr') assert.ok(grade(ex, { text: ex.accept[0]! }, lang, base).ok)
      if (ex.type === 'typeTr') assert.ok(!grade(ex, { text: conceptRow(base)[15]! }, lang, base).ok)
    }
  }
})

test('in the own language a word may be written in its other ways', () => {
  assert.ok(typed('en', 'de', 'to remember', 'sich erinnern', 'erinnern'))
  assert.ok(typed('en', 'fr', 'to remember', 'se souvenir', 'souvenir'))
  assert.ok(typed('en', 'zh', 'beautiful', '美丽', '美丽的'))
  assert.ok(typed('en', 'ja', 'dog', '犬', 'いぬ'))
  assert.ok(typed('en', 'ja', 'quiet', '静か', 'しずか'))
  assert.ok(typed('en', 'ja', 'to study', '勉強する', '勉強'))
  assert.ok(typed('en', 'ar', 'to eat', 'يأكل', 'أكل'))
  assert.ok(typed('en', 'ar', 'book', 'كتاب', 'الكتاب'))
  assert.ok(typed('en', 'es', 'song', 'canción', 'cancion'))
  for (const [base, t, bad] of [['de', 'der Hund', 'Katze'], ['zh', '大', '小'], ['ja', '犬', 'ねこ'], ['ar', 'كتاب', 'كاتب'], ['es', 'hacer', 'deshacer'], ['fr', 'faire', 'défaire'], ['it', 'fare', 'disfare']] as const) assert.ok(!typed('en', base, 'x', t, bad), `${base}: ${bad}`)
  assert.deepEqual(alsoWritten('目的', 'zh'), ['目的的'])
})

test('explanations of use are no part of an answer', () => {
  for (const [lang, full, short] of [['zh', '帮助某人', '帮助'], ['ja', '〜を待つ', '待つ'], ['ar', 'ينتظر شخصًا', 'ينتظر'], ['es', 'esperar a alguien', 'esperar'], ['it', 'aspettare qualcuno', 'aspettare']] as const) assert.equal(checkAnswer(short, [full], lang).kind, 'usage', full)
})

test('letters are offered only where the own keyboard does not have them', () => {
  const keys = (lang: string, base: string) => letterKeys(word(1, conceptRow(lang)[0]!, [conceptRow(base)[0]!]), input(lang, base, [])).length
  assert.ok(keys('ru', 'es') > 5 && keys('ar', 'de') > 5 && keys('ja', 'fr') > 1)
  assert.equal(keys('uk', 'ru'), 4)
  assert.equal(keys('en', 'ar'), 0)
  assert.equal(keys('fa', 'ar'), 4)
})

test('lists are read in scripts that share characters or write other marks', () => {
  const read = (text: string, lang: string, base: string) => parseWordList(text, { lang, base }).map((r) => [r.term, r.translations])
  assert.deepEqual(read('犬 - 狗\n学校 - 学校\n食べる - 吃', 'ja', 'zh'), [['犬', ['狗']], ['学校', ['学校']], ['食べる', ['吃']]])
  assert.deepEqual(read('dog：狗，犬\nbook：书', 'en', 'zh'), [['dog', ['狗', '犬']], ['book', ['书']]])
  assert.deepEqual(read('・dog - 犬、ワンちゃん\n・book - 本', 'en', 'ja'), [['dog', ['犬', 'ワンちゃん']], ['book', ['本']]])
  assert.deepEqual(read('١. dog - كلب، جرو\n٢. book - كتاب', 'en', 'ar'), [['dog', ['كلب', 'جرو']], ['book', ['كتاب']]])
  assert.deepEqual(read('3.5 Liter - 3.5 litri', 'de', 'it'), [['3.5 Liter', ['3.5 litri']]])
})

test('a word of the own language is recognised although both write the same characters', () => {
  const entries: Record<string, string[]> = { '朋友|zh|en': ['friend'], '学生|zh|en': ['student'], '学生|ja|en': ['student'], '友達|ja|en': ['friend'] }
  const knows = { senses: (w: string, from: string, to: string) => (entries[`${w}|${from}|${to}`] ? [{ pos: '', about: '', list: entries[`${w}|${from}|${to}`]!, score: 1 }] : []), read: (w: string, l: string) => (w === '雨' && l === 'ja' ? 'あめ' : null) } as unknown as Dictionary
  const fit = new Fit(null, knows)
  assert.equal(fit.own('朋友', 'ja', 'zh'), true)
  assert.equal(fit.own('学生', 'ja', 'zh'), false)
  assert.equal(fit.own('友達', 'ja', 'zh'), false)
  assert.equal(fit.own('雨', 'ja', 'zh'), false)
  assert.equal(fit.own('食べる', 'zh', 'ja'), true)
})

test('words of the other direction are kept apart in sentences', () => {
  const FSI = '\u2068'
  assert.ok(dict('ru').bot.words.removed('كتاب').includes(`${FSI}كتاب\u2069`))
  assert.ok(!dict('ru').bot.words.removed('libro').includes(FSI))
  assert.ok(fill('كلمة: {word}', { word: 'book' }).includes(`${FSI}book`))
  assert.ok(!fill('Wort: {word}', { word: 'book' }).includes(FSI))
})

test('sentences nobody wants on a card are recognised in every language', () => {
  for (const [lang, bad, good] of [
    ['es', 'El asesino escapó anoche.', 'La mesa está puesta.'], ['de', 'Er wurde ermordet.', 'Der Hund wedelt mit dem Schwanz.'], ['fr', 'Il a été tué hier.', 'Tu as vu mon chat ?'], ['it', 'Ha ucciso un uomo.', 'Il gatto dorme.'],
    ['zh', '他被杀了。', '我喜欢喝茶。'], ['ja', '彼は殺された。', '犬が好きです。'], ['ar', 'قتل الرجل جاره.', 'أحب القهوة.'], ['ru', 'Его убили вчера.', 'Я люблю чай.'], ['en', 'He was murdered.', 'I like tea.'],
  ] as const) { assert.ok(unsuitable(bad, lang), bad); assert.ok(!unsuitable(good, lang), good) }
})

const TOKEN = '123456789:' + 'A'.repeat(35)
interface Call { method: string; params: Record<string, unknown> }
function setup(t: TestContext, reply: (c: Call) => object | true = () => true, suggest: (q: string, from: string, to: string) => string[] = () => []) {
  const store = new Store(openDb(':memory:'), new Speech(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))), async (q, from, to) => suggest(q, from, to))
  const calls: Call[] = []
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const c = { method: url.split('/').at(-1)!, params: init.body instanceof FormData ? Object.fromEntries(init.body) : JSON.parse(String(init.body)) as Record<string, unknown> }
    calls.push(c)
    const r = reply(c)
    return new Response(JSON.stringify(r !== true && 'error_code' in r ? { ok: false, ...r } : { ok: true, result: { message_id: calls.length } }))
  })
  const bot = new Bot(TOKEN, store)
  bot.pace = 0
  t.after(() => bot.stop())
  return { store, calls, bot }
}

test('a list from somebody with another language keeps its words and gets translations one can read', async (t) => {
  const { store, calls, bot } = setup(t, () => true, (q, from, to) => (({ 'sol|es|fr': ['soleil'], 'mar|es|fr': ['mer'] }) as Record<string, string[]>)[`${q}|${from}|${to}`] ?? [])
  store.ensureUser(9, 'Макс', 'ru', 'Europe/Moscow')
  store.ensureUser(5, 'Zoé', 'fr', 'Europe/Paris')
  const es = store.createCourse(9, 'es', 'ru')
  await store.addWords(9, es, [{ term: 'sol', translations: ['солнце'], example: 'Hace sol.', exampleTr: 'Солнечно.' }, { term: 'mar', translations: ['море'] }, { term: 'qwzx', translations: ['ерунда'] }])
  const { start } = store.shareWords(9, es, [])
  const from = { id: 5, first_name: 'Zoé', language_code: 'fr', is_bot: false }
  await bot.handle({ update_id: 1, message: { message_id: 1, text: `/start ${start}`, chat: { id: 5, type: 'private' }, from } })
  const asked = String(calls.at(-1)!.params.text)
  assert.match(asked, /sol/)
  assert.doesNotMatch(asked, /[а-яё]{4,}(?<!Макс)/i)
  await bot.handle({ update_id: 2, callback_query: { id: 'q', data: 'yes', from, message: { message_id: calls.length, chat: { id: 5, type: 'private' } } } })
  const course = store.courseRows(5)[0]!
  assert.deepEqual([course.lang, course.base], ['es', 'fr'])
  assert.deepEqual(store.words(5, course.id).map((w) => [w.term, w.translations, w.example, w.exampleTr]), [['sol', ['soleil'], 'Hace sol.', ''], ['mar', ['mer'], '', '']])
  assert.match(String(calls.filter((c) => c.method === 'editMessageText').at(-1)!.params.text), /qwzx/)
})

test('the profile of the bot is written in every language, and what was refused is sent again', async (t) => {
  const refuse = { on: true }
  const { store, calls, bot } = setup(t, (c) => (refuse.on && c.method === 'setMyDescription' ? { error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 30 } } : true))
  await bot.describe()
  const langs = (method: string) => calls.filter((c) => c.method === method).map((c) => c.params.language_code ?? '')
  assert.deepEqual(langs('setMyCommands').sort(), ['', ...UI_LANGS].sort())
  // Telegram asked to wait, so nothing else of this kind was tried.
  assert.equal(langs('setMyDescription').length, 1)
  // Where the name is the same as the common one it need not be set.
  assert.deepEqual(langs('setMyName'), ['', 'ru'])
  calls.length = 0
  await bot.describe()
  assert.deepEqual(calls.map((c) => c.method), [])
  refuse.on = false
  store.kvSet('bot-wait:about', '0')
  await bot.describe()
  assert.deepEqual(langs('setMyDescription').sort(), ['', ...UI_LANGS].sort())
  assert.equal(calls.length, UI_LANGS.length + 1)
})

test('a language chosen in the app reaches the button in the chat, and courses keep their translations', (t) => {
  const { store, calls, bot } = setup(t)
  store.ensureUser(5, 'Ann', 'en', 'UTC')
  const c = store.createCourse(5, 'es', 'en')
  store.setChatOk(5, true)
  ;(bot as unknown as { url: string }).url = 'https://one.example'
  store.updateSettings(5, { lang: 'de' })
  assert.deepEqual(calls.map((x) => [x.method, x.params.chat_id, (x.params.menu_button as { text: string }).text]), [['setChatMenuButton', 5, dict('de').bot.menu]])
  assert.equal(store.courseRows(5).find((x) => x.id === c)!.base, 'en')
  store.updateSettings(5, { lang: 'xx' })
  store.updateSettings(5, { lang: '__proto__' })
  assert.equal(store.user(5).lang, 'de')
  // Somebody who comes back with another Telegram language keeps what was chosen.
  store.ensureUser(5, 'Ann', 'fr', 'UTC')
  assert.equal(store.user(5).lang, 'de')
})

test('the script in the page is allowed by its hash and nothing else is', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))
  fs.writeFileSync(path.join(dir, 'index.html'), '<script>let a = 1</script><script src="/x.js"></script>')
  const csp = loadAssets(dir).get('/index.html')!.csp!
  assert.equal((csp.match(/'sha256-/g) ?? []).length, 1)
  assert.doesNotMatch(/script-src[^;]*/.exec(csp)![0], /unsafe/)
})
