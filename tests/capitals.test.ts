// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// A new word gets the first letter the translation service writes it with, as far as that is known.
import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { ChatWords } from '../server/bot-words.ts'
import { isDoubtful, isPlain, smallFirst, withCapital, writtenIn } from '../server/capitals.ts'
import { openDb } from '../server/db.ts'
import { Finder } from '../server/lookup.ts'
import { Store, TRANSLATIONS_PER_DAY } from '../server/store.ts'
import { Speech } from '../server/tts.ts'
import type { Lang } from '../shared/i18n/index.ts'
import { parseWordList } from '../shared/list.ts'

type Entry = [pos: string, base: unknown, entry: unknown]
interface Said { main: string; dict?: Entry[] }
const e = (word: string, ...reverse_translation: string[]) => ({ word, reverse_translation, score: 0.5 })
/** Shortened answers of the service, as "from|to|text". */
const ANSWERS: Record<string, Said> = {
  'en|ru|Umbrella': { main: 'Зонтик', dict: [['noun', 'umbrella', [e('зонтик', 'umbrella', 'parasol'), e('зонт', 'umbrella', 'canopy')]], ['adjective', 'umbrella', [e('зонтичный', 'umbrella', 'umbellate')]]] },
  'en|ru|Turkey': { main: 'Турция', dict: [['noun', 'Turkey', [e('Турция', 'Turkey')]]] },
  'en|ru|American': { main: 'Американский', dict: [['adjective', 'American', [e('американский', 'American')]]] },
  'en|ru|Monday': { main: 'понедельник', dict: [['noun', 'Monday', [e('понедельник', 'Monday')]]] },
  'en|ru|Things': { main: 'Вещи', dict: [['noun', 'things', [e('вещи', 'things', 'stuff')]]] },
  'en|ru|Mixed': { main: 'смешанный', dict: [['adjective', 'mixed', [e('смешанный', 'mixed', 'Mixed')]]] },
  'en|ru|It': { main: 'Это', dict: [['pronoun', 'it', [e('это', 'it', 'this', 'IT')]]] },
  'en|ru|american': { main: 'американский', dict: [['adjective', 'American', [e('американский', 'American')]], ['noun', 'American', [e('американец', 'American', 'Yankee')]]] },
  'en|ru|london': { main: 'Лондон', dict: [['noun', 'London', [e('Лондон', 'London')]]] },
  'en|ru|turkey': { main: 'турция', dict: [['noun', 'turkey', [e('индейка', 'turkey')]]] }, 'en|ru|march': { main: 'маршировать', dict: [['noun', 'march', [e('марш', 'march')]], ['adjective', 'March', [e('мартовский', 'March')]]] },
  'en|ru|microsoft': { main: 'майкрософт' }, 'en|ru|mon': { main: 'пн', dict: [['abbreviation', 'Mon.', [e('пн', 'Mon.')]]] }, 'en|ru|usa': { main: 'США', dict: [['abbreviation', 'USA', [e('США', 'USA')]]] },
  'en|ru|new york': { main: 'Нью-Йорк', dict: [['noun', 'New York', [e('Нью-Йорк', 'New York')]]] },
  'ru|en|лондон': { main: 'London', dict: [['noun', 'Лондон', [e('London', 'Лондон')]]] },
  'en|ru|Microsoft': { main: 'Майкрософт' }, 'en|ru|Alice': { main: 'Алиса' }, 'en|ru|Awkward': { main: 'неловкий' }, 'en|ru|monday': { main: 'понедельник' }, 'en|ru|she': { main: 'она' },
  'es|ru|Perro': { main: 'Собака' }, 'es|en|Perro': { main: 'Dog', dict: [['noun', 'perro', [e('dog', 'perro', 'can')]]] },
  'es|ru|Londres': { main: 'Лондон' }, 'es|en|Londres': { main: 'London', dict: [['noun', 'Londres', [e('London', 'Londres')]]] },
  'es|ru|Zzz': { main: 'Zzz' }, 'es|en|Zzz': { main: 'Zzz' },
  'tr|ru|Işık': { main: 'Свет' }, 'tr|en|Işık': { main: 'Light', dict: [['noun', 'ışık', [e('light', 'ışık', 'nur')]]] },
  'tr|ru|İstanbul': { main: 'Стамбул' }, 'tr|en|İstanbul': { main: 'Istanbul', dict: [['noun', 'İstanbul', [e('Istanbul', 'İstanbul')]]] },
  'de|ru|laufen': { main: 'бегать', dict: [['verb', 'laufen', [e('бегать', 'laufen'), e('бежать', 'laufen', 'rennen')]]] },
  'de|ru|essen': { main: 'есть', dict: [['verb', 'essen', [e('есть', 'essen', 'speisen')]], ['noun', 'Essen', [e('еда', 'Essen'), e('пища', 'Essen')]]] },
  'de|ru|hund': { main: 'собака', dict: [['noun', 'Hund', [e('собака', 'Hund', 'Köter')]]] },
  'de|en|essen': { main: 'eat', dict: [['verb', 'essen', [e('eat', 'essen')]]] },
  'de|ru|Essen': { main: 'Еда', dict: [['noun', 'Essen', [e('еда', 'Essen')]]] }, 'de|ru|Hund': { main: 'Собака', dict: [['noun', 'Hund', [e('собака', 'Hund')]]] },
  'ru|en|Зонтик': { main: 'Umbrella', dict: [['noun', 'зонтик', [e('umbrella', 'зонтик', 'зонт')]]] }, 'ru|en|Лондон': { main: 'London', dict: [['noun', 'Лондон', [e('London', 'Лондон')]]] }, 'ru|en|Заяц': { main: 'hare' },
}
const body = ({ main, dict }: Said) => ({ sentences: [{ trans: main }], ...(dict ? { dict: dict.map(([pos, base_form, entry]) => ({ pos, base_form, entry })) } : {}), spell: {} })

function setup(lang: string, base: Lang = 'ru', answer: (key: string) => unknown = (k) => (ANSWERS[k] ? body(ANSWERS[k]) : { sentences: [] })) {
  const asked: string[] = []
  const fetcher = (async (u: string) => {
    if (!u.includes('google')) return new Response(JSON.stringify({ responseStatus: 200, matches: [] }))
    const p = new URL(u).searchParams
    const key = `${p.get('sl')}|${p.get('tl')}|${p.get('q')}`
    asked.push(key)
    const said = await answer(key)
    return said instanceof Response ? said : new Response(JSON.stringify(said))
  }) as unknown as typeof fetch
  const db = openDb(':memory:')
  const finder = new Finder(db, { fetcher })
  finder.pause = 1
  const store = new Store(db, new Speech(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))), async (q, from, to) => (await finder.translations(q, from, to)).list, Date.now, null, finder)
  store.enrichSoon = () => undefined
  store.ensureUser(1, 'A', base, 'Europe/Moscow')
  const course = store.createCourse(1, lang, base)
  const chat = new ChatWords(store)
  const add = async (term: string, ...translations: string[]) => (await store.addWords(1, course, [{ term, translations }])).terms[0]
  return {
    asked, db, store, course, finder, add,
    saved: () => store.words(1, course).map((w) => w.term),
    say: (text: string) => chat.receive(store.user(1), text),
    /** Sends a sentence and takes one of the words it offers. */
    take: async (text: string, button: string) => {
      const r = await chat.receive(store.user(1), text)
      const b = r.buttons.flat().find((x) => x.text === button)
      assert.ok(b, `no button "${button}" in ${JSON.stringify(r.buttons)}`)
      return chat.press(store.user(1), r.card, b.data)
    },
    press: (r: Awaited<ReturnType<ChatWords['receive']>>, data: string) => chat.press(store.user(1), r.card, data),
  }
}
const down = () => new Response('<html>', { status: 200 })

test('the service decides: small goes, a capital among the spellings or silence keeps what was typed', async () => {
  const { add } = setup('en')
  assert.deepEqual([await add('Umbrella', 'Зонтик'), await add('Things', 'вещи'), await add('It', 'это')], ['umbrella', 'things', 'it'])
  assert.deepEqual([await add('Turkey', 'индейка'), await add('American', 'американский'), await add('Mixed', 'смешанный'), await add('Microsoft', 'майкрософт'), await add('Unheard', 'неслыханный')], ['Turkey', 'American', 'Mixed', 'Microsoft', 'Unheard'])
})

test('words that are right as they are cost no request', async () => {
  const { add, asked } = setup('en')
  const typed = ['umbrella', 'iPhone', 'USA', 'New York', 'How are you?', 'I', "I'm", 'I’m here', 'I am here']
  for (const w of typed) assert.equal(await add(w, `перевод ${w}`), w)
  assert.deepEqual(asked, [])
  assert.deepEqual([isDoubtful('Umbrella', 'en'), isDoubtful('I', 'en'), isDoubtful('I', 'tr')], [true, false, true])
})

test('without a dictionary answer the word is asked for once more in English', async () => {
  const es = setup('es')
  assert.deepEqual([await es.add('Perro', 'собака'), await es.add('Londres', 'Лондон'), await es.add('Zzz', 'ззз')], ['perro', 'Londres', 'Zzz'])
  assert.deepEqual(es.asked, ['es|ru|Perro', 'es|en|Perro', 'es|ru|Londres', 'es|en|Londres', 'es|ru|Zzz', 'es|en|Zzz'])
  // English is no language to translate English into.
  const en = setup('en')
  await en.add('Microsoft', 'Майкрософт')
  assert.deepEqual(en.asked, ['en|ru|Microsoft'])
})

test('Turkish has small letters of its own', async () => {
  const { add } = setup('tr')
  assert.deepEqual([await add('Işık', 'свет'), await add('İstanbul', 'Стамбул')], ['ışık', 'İstanbul'])
  assert.deepEqual([smallFirst('İyi', 'tr'), smallFirst('I\u0307yi', 'tr'), smallFirst('İşıq', 'az'), smallFirst('Imparare', 'it')], ['iyi', 'iyi', 'işıq', 'imparare'])
})

test('German: the translation tells a noun from the word it is made of', async () => {
  for (const [term, translations, want] of [['Essen', ['есть'], 'essen'], ['Essen', ['еда'], 'Essen'], ['Laufen', ['бежать, мчаться'], 'laufen'], ['Laufen', ['бег'], 'Laufen'], ['Hund', ['собака'], 'Hund'], ['Der Hund', ['собака'], 'Der Hund']] as const) {
    const x = setup('de')
    assert.equal(await x.add(term, ...translations), want, `${term} = ${translations.join()}`)
    // The small word is asked for, and never anything into English.
    assert.deepEqual(x.asked, /^\p{Lu}\P{Lu}*$/u.test(term) ? [`de|ru|${term.toLowerCase()}`] : [])
  }
  assert.equal(await setup('de', 'en').add('Essen', 'to eat'), 'essen')
})

test('a word gets the capital it is always written with, from the answer that brought its translation', async () => {
  const wants: [lang: string, typed: string, want: string][] = [
    ['en', 'american', 'American'], ['en', 'london', 'London'], ['en', 'turkey', 'turkey'], ['en', 'march', 'march'], ['en', 'microsoft', 'microsoft'], ['en', 'usa', 'usa'], ['en', 'mon', 'mon'], ['en', 'new york', 'new york'],
    ['de', 'hund', 'Hund'], ['de', 'essen', 'essen'], ['de', 'laufen', 'laufen'],
  ]
  for (const [lang, typed, want] of wants) {
    const x = setup(lang)
    await x.store.lookup(1, x.course, typed)
    const before = x.asked.length
    // Whatever the translation is: "essen" stays for "еда" as well.
    assert.equal(await x.add(typed, 'еда'), want)
    assert.equal(x.asked.length, before, `${typed} is not asked for again`)
  }
  assert.deepEqual([withCapital('istanbul', 'tr', { dict: true, forms: ['İstanbul'] }), withCapital('ırak', 'tr', { dict: true, forms: ['Irak'] }), withCapital('istanbul', 'en', { dict: true, forms: ['Istanbul'] })], ['İstanbul', 'Irak', 'Istanbul'])
  assert.deepEqual(['american', 't-shirt', 'New', 'iPhone', 'new york', 'etc.', 'how?', '犬', ''].map(isPlain), [true, true, false, false, false, false, false, false, false])
})

test('a capital is never worth a request: without an answer the word stays as it was typed', async () => {
  const x = setup('en')
  assert.equal(await x.add('american', 'американский'), 'american')
  const r = await x.store.addWords(1, x.course, parseWordList('london - Лондон\nturkey - индейка\ncat - кот', { lang: 'en', base: 'ru' }))
  assert.deepEqual([r.terms, x.asked], [['london', 'turkey', 'cat'], []])
  // A failed service, an entry of an older version, a damaged one.
  const failed = setup('en', 'ru', down)
  await failed.store.lookup(1, failed.course, 'american')
  const before = failed.asked.length
  assert.deepEqual([await failed.add('american', 'американский'), failed.asked.length], ['american', before])
  for (const value of [JSON.stringify({ failed: false, list: ['американский'], reading: null, spelling: null }), '{', 'null', '{"list":[],"written":{"forms":7}}']) {
    const old = setup('en')
    old.db.prepare('INSERT INTO suggestions (key, value, at) VALUES (?, ?, ?)').run('v4:en|ru|american', value, Date.now())
    assert.deepEqual([await old.add('american', 'американский'), old.asked], ['american', []], value)
  }
})

test('a bare word in a list gets its capital with its translation, an edit by hand stays', async () => {
  const { store, course, saved, asked } = setup('en')
  const r = await store.addWords(1, course, parseWordList('american\nturkey\nUmbrella', { lang: 'en', base: 'ru' }))
  assert.deepEqual([r.terms, [...asked].sort()], [['American', 'turkey', 'umbrella'], ['en|ru|Umbrella', 'en|ru|american', 'en|ru|turkey']])
  store.updateWord(1, r.ids[0]!, { term: 'american' })
  store.updateWord(1, r.ids[1]!, { term: 'Turkey' })
  assert.equal((await store.addWords(1, course, [{ term: 'american', translations: ['американец'] }])).merged, 1)
  assert.deepEqual(saved(), ['american', 'Turkey', 'umbrella'])
})

test('odd fields are no evidence', async () => {
  const odd: unknown[] = [null, 'text', 5, {}, [null, 3], [{ base_form: 7, entry: 'x' }], [{ entry: [null, { word: 4, reverse_translation: 'umbrella' }, { reverse_translation: [null, 8, {}] }] }], [{ base_form: '' }]]
  for (const dict of odd) {
    assert.deepEqual(writtenIn(dict, 'Umbrella', 'en').forms, [], JSON.stringify(dict))
    assert.equal(await setup('en', 'ru', () => ({ sentences: [], dict })).add('Umbrella', 'зонтик'), 'Umbrella')
    assert.equal(await setup('de', 'ru', () => ({ sentences: [], dict })).add('Essen', 'есть'), 'Essen')
  }
  assert.equal(await setup('en', 'ru', () => null).add('Umbrella', 'зонтик'), 'Umbrella')
})

test('the translation that was looked up brings the spelling along, and a second word needs no request', async () => {
  const x = setup('en')
  assert.deepEqual((await x.store.lookup(1, x.course, 'Umbrella')).suggestions, ['зонтик'])
  assert.deepEqual(x.asked, ['en|ru|Umbrella'])
  assert.equal(await x.add('Umbrella', 'зонтик'), 'umbrella')
  // "No evidence" is an answer as well.
  await x.add('Microsoft', 'Майкрософт')
  x.store.deleteWord(1, x.store.words(1, x.course).at(-1)!.id)
  await x.add('Microsoft', 'Майкрософт')
  assert.deepEqual(x.asked, ['en|ru|Umbrella', 'en|ru|Microsoft'])
})

test('a word saved while its translation is on the way shares the request', async () => {
  const x = setup('en', 'ru', async (k) => { await new Promise((r) => setTimeout(r, 20)); return body(ANSWERS[k]!) })
  const [, term] = await Promise.all([x.store.lookup(1, x.course, 'Umbrella'), x.add('Umbrella', 'зонтик')])
  assert.deepEqual([term, x.asked], ['umbrella', ['en|ru|Umbrella']])
})

test('a cached translation of an older version does not stand in the way', async () => {
  const x = setup('en')
  const old = { failed: false, list: ['зонтик'], reading: null, spelling: null }
  x.db.prepare('INSERT INTO suggestions (key, value, at) VALUES (?, ?, ?)').run('v4:en|ru|Umbrella', JSON.stringify(old), Date.now())
  assert.deepEqual(await x.finder.translations('Umbrella', 'en', 'ru'), old)
  assert.equal(await x.add('Umbrella', 'зонтик'), 'umbrella')
  assert.deepEqual(x.asked, ['en|ru|Umbrella'])
})

test('a service that fails never keeps a word from being saved, and the failure is not remembered', async () => {
  let works = false
  for (const failure of [down, () => new Response('no', { status: 500 }), () => new Response('', { status: 429 }), () => { throw new Error('offline') }]) {
    works = false
    const x = setup('en', 'ru', (k) => (works ? body(ANSWERS[k]!) : failure()))
    assert.equal(await x.add('Umbrella', 'зонтик'), 'Umbrella')
    x.store.deleteWord(1, x.store.words(1, x.course)[0]!.id)
    works = true
    assert.equal(await x.add('Umbrella', 'зонтик'), 'umbrella')
  }
})

test('one word waits only a moment, and what comes later is there the next time', { timeout: 30_000 }, async () => {
  let answer = () => {}
  const later = new Promise<void>((go) => { answer = go })
  const x = setup('en', 'ru', async (k) => { await later; return body(ANSWERS[k]!) })
  x.store.moment = 30
  const began = performance.now()
  assert.equal(await x.add('Umbrella', 'зонтик'), 'Umbrella')
  // A list would wait for 12 seconds.
  assert.ok(performance.now() - began < 5000, `${performance.now() - began} ms`)
  answer()
  await new Promise((r) => setTimeout(r, 200))
  x.store.moment = 60_000
  x.store.deleteWord(1, x.store.words(1, x.course)[0]!.id)
  assert.equal(await x.add('Umbrella', 'зонтик'), 'umbrella')
  assert.equal(x.asked.length, 1)
})

test('the form: words that are there stay, an edit by hand stays, the own language is the translation', async () => {
  const { store, course, add, saved, asked } = setup('en')
  await add('Umbrella', 'Зонтик')
  assert.deepEqual(store.words(1, course)[0]!.translations, ['Зонтик'])
  store.updateWord(1, store.words(1, course)[0]!.id, { term: 'Umbrella' })
  const before = asked.length
  assert.equal((await store.addWords(1, course, [{ term: 'umbrella', translations: ['зонт'] }, { term: 'Umbrella', translations: ['зонт'] }])).merged, 2)
  assert.deepEqual([saved(), asked.length], [['Umbrella'], before])
  assert.deepEqual([(await store.lookup(1, course, 'Зонтик')).asked, (await store.lookup(1, course, 'Лондон')).asked], ['зонтик', 'Лондон'])
})

test('a pasted list: only words with a capital are asked for, four at a time', async () => {
  let [now, most] = [0, 0]
  const x = setup('en', 'ru', async (k) => { most = Math.max(most, ++now); await new Promise((r) => setTimeout(r, 5)); now--; return ANSWERS[k] ? body(ANSWERS[k]) : { sentences: [] } })
  const r = await x.store.addWords(1, x.course, parseWordList('Umbrella - зонтик\ncat - кот\nTurkey - Турция\nUSA - США\nThings - вещи\nAmerican\nAlice - Алиса\nMonday - понедельник', { lang: 'en', base: 'ru' }))
  assert.deepEqual(r.terms, ['umbrella', 'cat', 'Turkey', 'USA', 'things', 'American', 'Alice', 'Monday'])
  assert.deepEqual([...x.asked].sort(), ['Alice', 'American', 'Monday', 'Things', 'Turkey', 'Umbrella'].map((w) => `en|ru|${w}`))
  assert.ok(most <= 4, `${most} at once`)
})

test('a pasted list ends with its time, with the translations of the day and with a dead service', { timeout: 30_000 }, async () => {
  const list = (n: number) => Array.from({ length: n }, (_, i) => ({ term: `Thing${String.fromCharCode(97 + i % 26, 97 + Math.floor(i / 26))}`, translations: [`вещь ${i}`] }))
  const small = (k: string) => body({ main: 'вещь', dict: [['noun', k.split('|')[2]!.toLowerCase(), [e('вещь', 'thing')]]] })
  const lowered = (terms: string[]) => terms.filter((t) => t.startsWith('t')).length

  // Four answers come at once and the others never.
  let n = 0
  const slow = setup('en', 'ru', (k) => (n++ < 4 ? small(k) : new Promise(() => undefined)))
  slow.store.patience = 1000
  const began = performance.now()
  const r = await slow.store.addWords(1, slow.course, list(60))
  assert.ok(performance.now() - began < 5000, `${performance.now() - began} ms`)
  assert.deepEqual([r.added, lowered(r.terms)], [60, 4])

  const eager = setup('en', 'ru', small)
  for (let i = 0; i < TRANSLATIONS_PER_DAY - 10; i++) await eager.store.suggest(1, 'x', 'en', 'ru').catch(() => [])
  assert.equal(lowered((await eager.store.addWords(1, eager.course, list(60))).terms), 10)

  const dead = setup('en', 'ru', () => new Response('', { status: 429 }))
  assert.equal((await dead.store.addWords(1, dead.course, list(60))).added, 60)
  assert.ok(dead.asked.length < 10, `${dead.asked.length} requests`)
})

test('ready-made words and those of a friend are not checked', async () => {
  const x = setup('de')
  const words = await x.store.themeWords(1, x.course, 'film')
  assert.ok(words.length > 3 && words.some((w) => isDoubtful(w.term, 'de')))
  x.asked.length = 0
  await x.store.addWords(1, x.course, words)
  assert.deepEqual([x.saved(), x.asked], [words.map((w) => w.term), []])

  const y = setup('en')
  y.store.ensureUser(2, 'B', 'ru')
  const theirs = y.store.createCourse(2, 'en', 'ru')
  await y.store.addWords(2, theirs, [{ term: 'Umbrella', translations: ['зонтик'], cased: true }])
  const start = y.store.shareWords(2, theirs, []).start
  await y.press({ text: '', buttons: [], card: { kind: 'shared', start } }, 'yes')
  assert.deepEqual([y.saved(), y.asked], [['Umbrella'], []])
})

test('the bot: one word without evidence follows the case of its translation', async () => {
  const x = setup('en')
  assert.match((await x.say('Umbrella')).text, /^umbrella: зонтик/)
  for (const s of ['American', 'Awkward', 'Alice', 'Microsoft - майкрософт', 'Заяц']) await x.say(s)
  assert.deepEqual(x.store.words(1, x.course).map((w) => [w.term, w.translations[0]]), [['umbrella', 'зонтик'], ['American', 'американский'], ['awkward', 'неловкий'], ['Alice', 'Алиса'], ['Microsoft', 'майкрософт'], ['hare', 'заяц']])
  const de = setup('de')
  for (const s of ['Hund', 'Essen']) await de.say(s)
  assert.deepEqual(de.saved(), ['Hund', 'Essen'])
})

test('the bot: a word typed small gets its capital, alone and out of a sentence', async () => {
  const x = setup('en')
  assert.match((await x.say('american')).text, /^American: американский/)
  await x.say('turkey')
  await x.take('She met london people.', 'london')
  // The word of the own language is no word to learn.
  x.store.deleteWord(1, x.store.words(1, x.course).at(-1)!.id)
  await x.say('лондон')
  assert.deepEqual(x.store.words(1, x.course).map((w) => [w.term, w.translations[0]]), [['American', 'американский'], ['turkey', 'индейка'], ['London', 'лондон']])
  const de = setup('de')
  await de.say('hund')
  assert.deepEqual(de.saved(), ['Hund'])
})

test('the bot: a sentence gives its capital to the first word, a name keeps its own', async () => {
  const x = setup('en')
  await x.take('She met Alice.', 'she')
  await x.take('She met Alice.', 'Alice')
  await x.take('Monday was cold and wet.', 'Monday')
  assert.deepEqual(x.saved(), ['she', 'Alice', 'Monday'])
  // Nobody can tell when the service is silent.
  let silent = true
  const y = setup('en', 'ru', (k) => (silent ? down() : body(ANSWERS[k]!)))
  const r = await y.say('Monday was cold and wet.')
  assert.ok(r.buttons.flat().some((b) => b.text === 'monday'))
  silent = false
  await y.press(r, r.buttons.flat().find((b) => b.text === 'monday')!.data)
  assert.deepEqual(y.saved(), ['monday'])
})
