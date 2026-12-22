// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerOwn, arrive, choosePhrase, CLEARED, EMPTY, retype, toggle, typeTranslation, type Draft } from '../shared/draft.ts'

const answers: Record<string, string[]> = { pen: ['ручка', 'перо'], hare: ['заяц'], spoon: ['ложка'] }
/** The form with a person in front of it. */
function form(start: Draft = EMPTY) {
  let d = start
  const on = (change: Partial<Draft>) => { d = { ...d, ...change } }
  const f = {
    get d() { return d },
    word: (term: string) => { on(retype(d, term, 'ru')); return f },
    answer: (term = d.term.trim()) => { on(arrive(d, term, { suggestions: answers[term] ?? [], reading: null }, 'ru')); return f },
    tr: (x: string) => { on(typeTranslation(d, x, 'ru')); return f },
    tap: (x: string) => { on(toggle(d, x, 'ru')); return f },
    phrase: (text: string, meaning: string | null) => { on(choosePhrase(d, { text, tr: `(${text})`, meaning, src: 'tatoeba:1' }, answers[d.term.trim()]?.[0], 'ru')); return f },
    /** Closing the app keeps exactly what JSON can hold. */
    reopen: () => { d = { ...EMPTY, ...(JSON.parse(JSON.stringify(d)) as Draft) }; return f },
    set: on,
  }
  return f
}

test('every word gets its own translation, also after the app was closed', () => {
  assert.equal(form().word('pen').answer().reopen().answer().word('hare').answer().d.tr, 'заяц')
  assert.equal(form().word('pen').answer().word('pe').word('p').word('hare').answer().d.tr, 'заяц')
})
test('tapped suggestions belong to the word they were tapped for', () => {
  const f = form().word('pen').answer().tap('перо')
  assert.equal(f.d.tr, 'ручка, перо')
  assert.equal(f.reopen().word('hare').answer().d.tr, 'заяц')
  assert.equal(f.word('').d.tr, '')
  assert.equal(f.word('spoon').answer().d.tr, 'ложка')
  assert.equal(form().word('pen').answer().tap('ручка').d.tr, '')
})
test('what was typed by hand survives a correction, but not an empty word field', () => {
  const f = form().word('pen').answer().tr('авторучка')
  assert.equal(f.word('pens').answer('pens').d.tr, 'авторучка')
  assert.equal(f.word('').word('hare').answer().d.tr, 'заяц')
  // Typed and tapped side by side: only the typed part stays.
  assert.equal(form().word('pen').answer().tr('ручка, авторучка').tap('перо').word('hare').d.tr, 'авторучка')
  // Nothing is rewritten while a translation is being typed.
  assert.equal(form().word('pen').tr('моя, ').word('pens').d.tr, 'моя, ')
  // Typed before the word.
  assert.equal(form().tr('мой заяц').word('hare').answer().d.tr, 'мой заяц')
})
test('a late answer never reaches another word, and the order of answers does not matter', () => {
  assert.equal(form().word('pen').word('hare').answer('pen').d.tr, '')
  const late = form().word('pen').phrase('My pen.', 'перо').answer()
  const early = form().word('pen').answer().phrase('My pen.', 'перо')
  assert.equal(late.d.tr, early.d.tr)
  assert.equal(early.d.tr, 'перо')
})
test('a phrase brings its meaning and takes it away again', () => {
  const f = form().word('pen').answer().phrase('My pen.', 'перо').phrase('Pen and ink.', 'ручка')
  assert.deepEqual([f.d.tr, f.d.example], ['ручка', 'Pen and ink.'])
  assert.deepEqual([f.phrase('Pen and ink.', 'ручка').d.tr, f.d.example], ['ручка', ''])
  assert.equal(form().word('pen').answer().tap('перо').phrase('In a pen.', 'загон').phrase('In a pen.', 'загон').d.tr, 'ручка, перо')
  const g = form().word('pen').answer().phrase('My pen.', 'перо').reopen().word('hare').answer()
  assert.deepEqual([g.d.tr, g.d.example, g.d.exampleTr, g.d.exampleSrc], ['заяц', '', '', ''])
})
test('example and reading follow the same rule', () => {
  const f = form().word('pen').answer()
  f.set({ example: 'I lost my pen.', exampleTr: '', exampleSrc: '' })
  assert.equal(f.word('pens').d.example, 'I lost my pen.')
  assert.equal(f.word(' ').d.example, '')
  const found = { suggestions: ['кот'], reading: 'ねこ' }
  let d: Draft = { ...EMPTY, term: '猫' }
  d = { ...d, ...arrive(d, '猫', found, 'ru') }
  assert.equal(d.reading, 'ねこ')
  assert.equal({ ...d, ...retype(d, '犬', 'ru') }.reading, '')
  d = { ...d, reading: 'neko', readingFound: false }
  assert.equal({ ...d, ...arrive(d, '猫', found, 'ru') }.reading, 'neko')
  assert.equal({ ...d, ...retype(d, '猫 ', 'ru') }.reading, 'neko')
})
test('a draft of an older version learns who wrote its translation', () => {
  const old = { term: 'pen', tr: 'ручка', example: '', exampleTr: '', exampleSrc: '', reading: '', list: '' }
  assert.equal(form(old).answer().word('hare').answer().d.tr, 'заяц')
  assert.equal(form({ ...old, tr: 'моя ручка' }).answer().word('hare').answer().d.tr, 'моя ручка')
})
test('a word of the own language becomes the translation of the offered one', () => {
  const f = form().word('заяц')
  f.set(answerOwn(f.d, 'hare'))
  assert.deepEqual([f.d.term, f.d.tr], ['hare', 'заяц'])
  assert.equal(f.answer().word('spoon').answer().d.tr, 'ложка')
  f.set(CLEARED)
  assert.equal(f.d.tr + f.d.term, '')
})
