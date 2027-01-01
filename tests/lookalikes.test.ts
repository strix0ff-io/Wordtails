// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Letters of another alphabet that look right. They are written as \u escapes here: \u0441 is the
// Cyrillic "c", \u043E the "o", \u0435 the "e", \u0430 the "a", \u0440 the "p", \u0456 the "i".
import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { openDb } from '../server/db.ts'
import { AppError, Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'
import { grade } from '../shared/grade.ts'
import { parseWordList } from '../shared/list.ts'
import { repairLetters } from '../shared/lookalikes.ts'

const same = (text: string, ...langs: string[]) => assert.equal(repairLetters(text, ...langs), text)

test('a word with letters of another alphabet is written in its own, in both directions', () => {
  assert.equal(repairLetters('\u0441ompletely', 'en'), 'completely')
  assert.equal(repairLetters('c\u043E\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u043E', 'ru'), 'совершенно')
  assert.equal(repairLetters('\u043Ai\u0442', 'uk'), '\u043A\u0456\u0442')
  // The Greek "o" in a Greek, an English and a Russian word.
  assert.equal(repairLetters('d\u03BFg', 'en'), 'dog')
  assert.equal(repairLetters('\u043A\u03BF\u0442', 'ru'), 'кот')
  assert.equal(repairLetters('\u03BA\u03B1\u03BBo', 'el'), '\u03BA\u03B1\u03BB\u03BF')
  // Several words, an apostrophe, marks above the letter, and a letter in front of a hyphen.
  assert.equal(repairLetters('a bla\u0441k \u0441at', 'en'), 'a black cat')
  assert.equal(repairLetters("\u043E'clock", 'en'), "o'clock")
  assert.equal(repairLetters('No\u0451l', 'fr'), 'Noël')
  assert.equal(repairLetters('\u00EB\u043B\u043A\u0430', 'ru'), 'ёлка')
  assert.equal(repairLetters('\u0435-mail', 'en'), 'e-mail')
})

test('every pair of letters leads there and back, in its own case', () => {
  const latin = 'ABCEHKMOPTXYaceopxy'
  const cyrillic = '\u0410\u0412\u0421\u0415\u041D\u041A\u041C\u041E\u0420\u0422\u0425\u0423\u0430\u0441\u0435\u043E\u0440\u0445\u0443'
  for (const [i, c] of [...latin].entries()) {
    assert.equal(repairLetters(`${cyrillic[i]}zz`, 'en'), `${c}zz`)
    assert.equal(repairLetters(`${c}\u0436\u0436`, 'ru'), `${cyrillic[i]}\u0436\u0436`)
  }
  // These look the same as capitals only.
  for (const c of '\u0432\u043D\u043A\u043C\u0442') same(`${c}zz`, 'en')
  for (const c of 'bhkmt') same(`${c}\u0436\u0436`, 'ru')
})

test('what no exchange of letters explains stays as it is', () => {
  for (const s of ['IT-отдел', 'USB-кабель', 'PC-версия', 'T-образный', 'completely', 'словоword', '']) for (const l of ['ru', 'en']) same(s, l)
  // Entirely in the other alphabet, even if every letter of it has a twin.
  same('\u0441\u043E\u0440', 'en')
  same('cop', 'ru')
  // Russian has no such letter.
  same('\u043Ai\u0442', 'ru')
  // Not all letters have a twin.
  same('\u0436at', 'en')
  for (const l of ['ja', 'ko', 'ar', 'hy']) same('\u0441at', l)
})

test('of two languages the letters of each word choose', () => {
  assert.equal(repairLetters('\u0441ompletely c\u043E\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u043E', 'en', 'ru'), 'completely совершенно')
  assert.equal(repairLetters('\u0440ope', 'en', 'ru'), 'pope')
  assert.equal(repairLetters('\u0440\u043E\u0440e', 'en', 'ru'), '\u0440\u043E\u0440\u0435')
  // One letter of each: nobody can tell.
  same('\u0441o', 'en', 'ru')
})

const read = (text: string, lang: string, base: string) => parseWordList(text, { lang, base }).map((x) => [x.term, ...x.translations].join(' / '))

test('a pasted line is repaired before it is cut where the alphabet changes', () => {
  assert.deepEqual(read('\u0441ompletely', 'en', 'ru'), ['completely'])
  assert.deepEqual(read('completely c\u043E\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u043E', 'en', 'ru'), ['completely / совершенно'])
  assert.deepEqual(read('\u0441\u043Empletely полностью', 'en', 'ru'), ['completely / полностью'])
  assert.deepEqual(read('\u0435-mail электронная почта\n\u0441at - \u043Ao\u0442, \u043Ao\u0448\u043A\u0430\ndog\tco\u0431\u0430\u043A\u0430', 'en', 'ru'), ['e-mail / электронная почта', 'cat / кот / кошка', 'dog / собака'])
  assert.deepEqual(read('b\u0430n\u0430n\u0430', 'en', 'ru'), ['banana'])
  assert.deepEqual(read('\u043Ai\u0442 cat', 'uk', 'en'), ['\u043A\u0456\u0442 / cat'])
  // After the separator it is known which language a word belongs to.
  assert.deepEqual(read('\u0441o - \u0441o', 'en', 'ru'), ['co / \u0441\u043E'])
  // Both languages in one alphabet: nothing is cut, and the word is repaired all the same.
  assert.deepEqual(read('\u0441ompletely - v\u00F6llig', 'en', 'de'), ['completely / völlig'])
})

test('a word glued to its translation is still cut and never melts into it', () => {
  assert.deepEqual(read('犬собака\n猫кошка', 'ja', 'ru'), ['犬 / собака', '猫 / кошка'])
  assert.deepEqual(read('catкот', 'en', 'ru'), ['cat / кот'])
  // Every letter of these English words has a Cyrillic twin.
  assert.deepEqual(read('axeтопор\nHOTгорячий\nhot axeтопор\nтопорaxe', 'en', 'ru'), ['axe / топор', 'HOT / горячий', 'hot axe / топор', 'axe / топор'])
  assert.deepEqual(read('axe\u0442o\u043F\u043E\u0440', 'en', 'ru'), ['axe / топор'])
  assert.deepEqual(read('犬\u0441o\u0431\u0430\u043A\u0430', 'ja', 'ru'), ['犬 / собака'])
})

function setup(lang = 'en', base: 'ru' | 'en' = 'ru') {
  const asked: string[] = []
  const store = new Store(openDb(':memory:'), new Speech(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-')), (async () => new Response(new Uint8Array(900))) as typeof fetch), async (q, from) => { asked.push(`${from}:${q}`); return q === 'собака' ? ['dog'] : ['c\u043E\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u043E'] })
  store.ensureUser(1, 'A', 'ru', 'Europe/Moscow')
  const course = store.createCourse(1, lang, base)
  return { store, course, asked, list: () => store.words(1, course).map((w) => [w.term, ...w.translations].join(' / ')) }
}

test('added words are saved repaired, and a known one is recognised', async () => {
  const { store, course, list } = setup()
  const r = await store.addWords(1, course, [{ term: '\u0441ompletely', translations: ['c\u043E\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u043E', 'совершенно', 'USB-кабель'] }])
  assert.deepEqual(r.terms, ['completely'])
  assert.deepEqual(list(), ['completely / совершенно / USB-кабель'])
  const again = await store.addWords(1, course, [{ term: '\u0441ompletely', translations: ['полностью'] }, { term: 'IT-отдел', translations: ['x'] }])
  assert.deepEqual([again.added, again.merged], [1, 1])
  assert.deepEqual(list().sort(), ['IT-отдел / x', 'completely / совершенно / USB-кабель / полностью'])
  const w = store.words(1, course).find((x) => x.term === 'completely')!
  const ex = { id: 'x', type: 'typeTerm' as const, who: 'dog' as const, wordIds: [w.id], translation: 'x', term: w.term, accept: [w.term], others: [], keys: [], audio: false }
  assert.equal(grade(ex, { text: 'completely' }, 'en', 'ru').kind, 'exact')
})

test('a word without a translation is looked up by its repaired form, in either language', async () => {
  const { store, course, asked, list } = setup()
  await store.addWords(1, course, [{ term: '\u0441ompletely', translations: [] }, { term: 'co\u0431\u0430\u043A\u0430', translations: [] }])
  assert.deepEqual(asked.sort(), ['en:completely', 'ru:собака'])
  assert.deepEqual(list().sort(), ['completely / совершенно', 'dog / собака'])
})

test('editing repairs the word, its translations and the accepted alternatives', async () => {
  const { store, course } = setup()
  await store.addWords(1, course, [{ term: 'cat', translations: ['кот'] }, { term: 'dog', translations: ['собака'] }])
  const [cat, dog] = ['cat', 'dog'].map((t) => store.words(1, course).find((w) => w.term === t)!)
  store.updateWord(1, dog!.id, { term: '\u0440uppy', translations: ['\u0449e\u043D\u043E\u043A'], alts: ['d\u043Eg', '\u0440uppy'] })
  const now = store.words(1, course).find((w) => w.id === dog!.id)!
  assert.deepEqual([now.term, now.translations, now.alts], ['puppy', ['щенок'], ['dog']])
  assert.throws(() => store.updateWord(1, now.id, { term: '\u0441at' }), (e) => e instanceof AppError && e.code === 'exists')
  // A word the migration had to leave alone can still be changed otherwise.
  store.db.prepare("UPDATE words SET term = ?, norm = ? WHERE id = ?").run('c\u0430t', 'c\u0430t', now.id)
  store.updateWord(1, now.id, { term: 'c\u0430t', example: 'A cat.' })
  assert.deepEqual(store.words(1, course).filter((w) => w.id === cat!.id || w.example).map((w) => w.term).sort(), ['cat', 'c\u0430t'])
})

test('the form finds a word by what was meant', async () => {
  const { store, course, asked } = setup()
  await store.addWords(1, course, [{ term: 'completely', translations: ['полностью'] }])
  const found = await store.lookup(1, course, '\u0441ompletely')
  assert.equal(found.existing?.term, 'completely')
  await store.lookup(1, course, 'co\u0431\u0430\u043A\u0430')
  await store.lookup(1, course, 'USB-кабель')
  assert.deepEqual(asked, ['en:completely', 'en:собака', 'en:USB-кабель'])
})

test('an appeal adds the answer in the letters of its language', async () => {
  const { store, course } = setup()
  await store.addWords(1, course, [{ term: 'cat', translations: ['кот'] }])
  const [w] = store.words(1, course)
  const lesson = await store.startLesson(1, course, 'learn')
  const question = { id: 'x1', type: 'typeTerm', who: 'cat', wordIds: [w!.id], translation: 'кот', term: 'cat', accept: ['cat'], others: [], keys: [], audio: false }
  const exercises = [question, { ...question, id: 'x2' }]
  store.db.prepare('UPDATE lessons SET payload = ? WHERE id = ?').run(JSON.stringify({ ...lesson, exercises }), lesson.id)
  store.finishLesson(1, lesson.id, [{ id: 'x1', attempt: 1, response: { text: '\u0441at', appeal: true } }, { id: 'x2', attempt: 1, response: { text: 'kitty \u0441at', appeal: true } }])
  assert.deepEqual(store.words(1, course)[0]!.alts, ['kitty cat'])
})
