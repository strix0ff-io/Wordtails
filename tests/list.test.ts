// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { wordsTable } from '../server/export.ts'
import { parseWordList, splitCells } from '../shared/list.ts'

const ES = { lang: 'es', base: 'ru' }
const read = (text: string, langs: { lang: string; base: string } | undefined = ES) => parseWordList(text, langs).map((x) => [x.term, x.translations.join('|'), x.example, x.reading].join(' / ').replace(/( \/ )+$/, ''))

test('lines with a separator', () => {
  assert.deepEqual(read('perro - собака, пёс\n\n• gato — кот\n3) casa = дом\nsol\tсолнце\tEl sol brilla\nmar: море\nwell-known - известный\nluna\nmesa;стол\nel sol – солнце - El sol sale'), [
    'perro / собака|пёс', 'gato / кот', 'casa / дом', 'sol / солнце / El sol brilla', 'mar / море', 'well-known / известный', 'luna', 'mesa / стол', 'el sol / солнце / El sol sale',
  ])
})

test('two alphabets need no separator', () => {
  assert.deepEqual(read('casa, дом\nperro собака\nel gato negro чёрный кот, котик\nсолнце sol\nсобака - perro'), [
    'casa / дом', 'perro / собака', 'el gato negro / чёрный кот|котик', 'sol / солнце', 'perro / собака',
  ])
  assert.deepEqual(read('犬 собака\n猫кошка', { lang: 'ja', base: 'ru' }), ['犬 / собака', '猫 / кошка'])
  assert.deepEqual(read('книга book', { lang: 'ru', base: 'en' }), ['книга / book'])
})

test('a dash with a space on one side only', () => {
  assert.deepEqual(read('book -книга\ntable- стол\nmother-in-law', { lang: 'en', base: 'ru' }), ['book / книга', 'table / стол', 'mother-in-law'])
  assert.deepEqual(read('perro -dog\nsofá-cama', { lang: 'es', base: 'en' }), ['perro / dog', 'sofá-cama'])
})

test('tables with commas, quotes and a heading', () => {
  assert.deepEqual(read('"cat","кот"\n"dog, big","собака; пёс","The dog, ""Rex"", sleeps."', { lang: 'en', base: 'ru' }), ['cat / кот', 'dog, big / собака|пёс / The dog, "Rex", sleeps.'])
  assert.deepEqual(read('word,translation\nperro,dog\ncasa,house\nsol,sun', { lang: 'es', base: 'en' }), ['perro / dog', 'casa / house', 'sol / sun'])
  assert.deepEqual(read('perro;dog;El perro duerme\ncasa;house;Mi casa', { lang: 'es', base: 'en' }), ['perro / dog / El perro duerme', 'casa / house / Mi casa'])
  assert.deepEqual(splitCells('a,"b ""c"", d",', ','), ['a', 'b "c", d', ''])
})

test('transcription and readings leave the word', () => {
  assert.deepEqual(read('word [wɜːd] - слово\nship /ʃɪp/ корабль', { lang: 'en', base: 'ru' }), ['word / слово /  / wɜːd', 'ship / корабль /  / ʃɪp'])
  assert.deepEqual(read('犬 (いぬ) - собака', { lang: 'ja', base: 'ru' }), ['犬 / собака /  / いぬ'])
  assert.deepEqual(read('лук (оружие) - bow', { lang: 'ru', base: 'en' }), ['лук (оружие) / bow'])
})

test('doubtful lines are marked, and every line can be found again', () => {
  const rows = parseWordList('casa - дом\n\nесли бы да кабы\nuna frase bastante larga sin ninguna traducción\nni fu, ni fa', ES)
  assert.deepEqual(rows.map((r) => [r.line, r.doubt]), [[0, false], [2, true], [3, true], [4, true]])
})

test('an exported table can be pasted back', () => {
  const w = { id: 1, term: 'el perro', translations: ['собака', 'пёс'], alts: [], example: 'El perro, "Rex", duerme.', exampleTr: '', exampleSrc: '', reading: '', nextUp: false, strength: 2, due: 0, isDue: false, reps: 1, lapses: 0, seen: 1, right: 1, createdAt: 0, audio: true, note: '', snoozedUntil: null, mistakes: [] }
  for (const lang of ['ru', 'en'] as const) assert.deepEqual(read(wordsTable([w, { ...w, id: 2, term: 'sol', example: '' }], lang)), ['el perro / собака|пёс / El perro, "Rex", duerme.', 'sol / собака|пёс'])
})
