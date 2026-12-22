// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import path from 'node:path'
import { Lexicon } from '../server/lexicon.ts'
import { answerWords, checkAnswer } from '../shared/check.ts'
import { splitTranslations } from '../shared/text.ts'

const lexicon = new Lexicon(path.join(import.meta.dirname, 'fixtures'))
/** Judged the way a lesson does it: with everything the word list knows about the accepted answers. */
const judge = (input: string, accepted: string[], lang: string) => {
  const v = checkAnswer(input, accepted, lang, [], lexicon.hints(answerWords(accepted, lang), lang))
  return `${v.ok ? 'yes' : 'no'} ${v.kind}`
}

const kind = (input: string, accepted: string[], lang: string, others: string[] = []) => checkAnswer(input, accepted, lang, others).kind
const ok = (input: string, accepted: string[], lang: string, others: string[] = []) => checkAnswer(input, accepted, lang, others).ok

test('case, spaces and punctuation are ignored', () => {
  assert.equal(kind('  СоБаКа ', ['собака'], 'ru'), 'exact')
  assert.equal(kind('well known', ['well-known'], 'en'), 'exact')
  assert.equal(kind('como  estas?', ['¿Cómo estás?'], 'es'), 'accent')
  assert.equal(kind("don't", ['don’t'], 'en'), 'exact')
  assert.equal(kind('dont', ['don’t'], 'en'), 'exact')
  assert.equal(kind('!!!', ['собака'], 'ru'), 'wrong')
  assert.equal(kind('', ['собака'], 'ru'), 'wrong')
})

test('ё equals е', () => {
  assert.equal(kind('еж', ['ёж'], 'ru'), 'exact')
  assert.equal(kind('ЁЛКА', ['елка'], 'ru'), 'exact')
})

test('any listed translation is accepted, also several at once', () => {
  assert.equal(kind('пёс', ['собака', 'пёс'], 'ru'), 'exact')
  assert.equal(kind('собака, пес', ['собака', 'пёс'], 'ru'), 'exact')
  assert.equal(kind('собака, кот', ['собака', 'пёс'], 'ru'), 'wrong')
})

test('clarifications in brackets are optional', () => {
  assert.equal(kind('лук', ['лук (оружие)'], 'ru'), 'exact')
  assert.equal(kind('лук оружие', ['лук (оружие)'], 'ru'), 'exact')
  assert.equal(kind('いぬ', ['犬 (いぬ)'], 'ja'), 'exact')
  assert.equal(kind('犬', ['犬（いぬ）'], 'ja'), 'exact')
  assert.ok(ok('nihao', ['你好 (nǐ hǎo)'], 'zh'))
})

test('a small typo is forgiven and reported', () => {
  const v = checkAnswer('сабака', ['собака'], 'ru')
  assert.deepEqual([v.ok, v.kind, v.best], [true, 'typo', 'собака'])
  assert.equal(kind('velikolepno', ['великолепно'], 'ru'), 'wrong')
  assert.equal(kind('вилеколепно', ['великолепно'], 'ru'), 'typo')
  assert.equal(kind('windwo', ['window'], 'en'), 'typo')
  assert.equal(kind('wndwo', ['window'], 'en'), 'wrong')
})

test('short words leave no room for typos', () => {
  assert.equal(kind('кит', ['кот'], 'ru'), 'wrong')
  assert.equal(kind('sin', ['sun'], 'en'), 'wrong')
  // Four or five letters: only two neighbours may change places.
  assert.equal(kind('хвод', ['вход'], 'ru'), 'typo')
  assert.equal(kind('вхот', ['вход'], 'ru'), 'wrong')
  assert.equal(kind('adapt', ['adopt'], 'en'), 'wrong')
  assert.equal(kind('thier', ['their'], 'en'), 'typo')
})

test('a different real word is a mistake, a form of the same word is not', () => {
  for (const [given, want, lang, verdict] of [
    ['выход', 'вход', 'ru', 'no wrong'], ['несчастье', 'счастье', 'ru', 'no real-word'], ['счастье', 'несчастье', 'ru', 'no real-word'],
    ['проходить', 'приходить', 'ru', 'no real-word'], ['крошка', 'кошка', 'ru', 'no real-word'], ['form', 'from', 'en', 'no real-word'],
    ['desert', 'dessert', 'en', 'no real-word'], ['adapt', 'adopt', 'en', 'no real-word'], ['through', 'though', 'en', 'no real-word'],
    ['кошки', 'кошка', 'ru', 'yes form'], ['счастья', 'счастье', 'ru', 'yes form'], ['houses', 'house', 'en', 'yes form'], ['went', 'to go', 'en', 'yes form'],
    // "saw" is a tool first, so a form of "to see" does not answer it.
    ['see', 'saw', 'en', 'no wrong'],
    ['recieve', 'receive', 'en', 'yes typo'], ['счястье', 'счастье', 'ru', 'yes typo'], ['hause', 'house', 'en', 'yes typo'],
    ['с нетерпением жду', 'с нетерпением ждать', 'ru', 'yes form'], ['с нетерпением', 'с нетерпением ждать', 'ru', 'no wrong'],
    ['recieve a lettr', 'receive a letter', 'en', 'yes typo'],
    // Without a list of forms the ending decides.
    ['laars', 'kaars', 'nl', 'no real-word'], ['straten', 'straat', 'nl', 'no wrong'],
  ] as const) assert.equal(judge(given, [want], lang), verdict, `${want} <- ${given}`)
})

test('without a word list prefixes still matter', () => {
  assert.equal(kind('несчастье', ['счастье'], 'ru'), 'real-word')
  assert.equal(kind('happiness', ['unhappiness'], 'en'), 'real-word')
  assert.equal(kind('выносить', ['носить'], 'ru'), 'real-word')
  assert.equal(kind('nieszczęście', ['szczęście'], 'pl'), 'real-word')
  assert.equal(kind('великолепно', ['не великолепно'], 'ru'), 'wrong')
})

test('usage remarks, contractions and spellings of other countries', () => {
  for (const [given, want, lang, k] of [
    ['скучать', 'скучать по кому-то', 'ru', 'usage'], ['скучать по кому-то', 'скучать по кому-то', 'ru', 'exact'], ['зависеть', 'зависеть от чего-либо', 'ru', 'usage'],
    ['look forward to', 'look forward to sth', 'en', 'usage'], ['etwas', 'etwas', 'de', 'exact'], ['warten auf', 'warten auf etw.', 'de', 'usage'],
    ['do not', "don't", 'en', 'exact'], ["can't", 'cannot', 'en', 'exact'], ['I am', "I'm", 'en', 'exact'],
    ['colour', 'color', 'en', 'exact'], ['to realise', 'realize', 'en', 'exact'], ['theater', 'theatre', 'en', 'exact'], ['for', 'four', 'en', 'wrong'],
  ] as const) assert.equal(kind(given, [want], lang), k, `${want} <- ${given}`)
})

test('a typo that makes another word of the list is a mistake', () => {
  assert.equal(kind('mariposo', ['mariposa'], 'es'), 'typo')
  assert.equal(kind('mariposo', ['mariposa'], 'es', ['mariposo']), 'other-word')
  assert.equal(kind('caza', ['casa'], 'es', ['caza']), 'other-word')
  assert.equal(kind('la caza', ['la casa'], 'es', ['la caza']), 'other-word')
  assert.equal(kind('ano', ['año'], 'es'), 'accent')
  assert.equal(kind('ano', ['año'], 'es', ['ano']), 'other-word')
  // A synonym that is accepted anyway is never "another word".
  assert.equal(kind('large', ['big', 'large'], 'en', ['large']), 'exact')
})

test('accents are forgiven with a note, ß and umlauts may be spelled out', () => {
  assert.equal(kind('nino', ['niño'], 'es'), 'accent')
  assert.equal(kind('strasse', ['Straße'], 'de'), 'exact')
  assert.equal(kind('ueber', ['über'], 'de'), 'exact')
  assert.equal(kind('uber', ['über'], 'de'), 'accent')
  assert.equal(kind('zolty', ['żółty'], 'pl'), 'accent')
})

test('й and и are different letters', () => {
  assert.notEqual(kind('мои', ['мой'], 'ru'), 'exact')
  assert.equal(kind('мои', ['мой'], 'ru'), 'wrong')
})

test('articles', () => {
  assert.equal(kind('run', ['to run'], 'en'), 'exact')
  assert.equal(kind('the dog', ['dog'], 'en'), 'exact')
  assert.equal(kind('Hund', ['der Hund'], 'de'), 'article')
  assert.equal(kind('die Hund', ['der Hund'], 'de'), 'wrong-article')
  assert.equal(kind('der Hund', ['Hund'], 'de'), 'exact')
  assert.equal(kind('der Hunt', ['der Hund'], 'de'), 'wrong') // four letters leave no room for a typo
  assert.equal(kind('der Schmeterling', ['der Schmetterling'], 'de'), 'typo')
  // An indefinite article of the same gender is as good as the definite one.
  assert.equal(kind('un perro', ['el perro'], 'es'), 'exact')
  assert.equal(kind('una perro', ['el perro'], 'es'), 'wrong-article')
  assert.equal(kind('ein Haus', ['das Haus'], 'de'), 'exact')
  assert.equal(kind('eine Haus', ['das Haus'], 'de'), 'wrong-article')
  assert.equal(kind('une eau', ["l'eau"], 'fr'), 'exact')
  assert.equal(kind('eau', ["l'eau"], 'fr'), 'article')
  assert.equal(kind('l’eau', ["l'eau"], 'fr'), 'exact')
})

test('numbers must match', () => {
  assert.equal(kind('1946 год', ['1945 год'], 'ru'), 'wrong')
})

test('right-to-left scripts', () => {
  assert.equal(kind('كتاب', ['كِتَابٌ'], 'ar'), 'exact')
  assert.equal(kind('احمر', ['أحمر'], 'ar'), 'accent')
  assert.equal(kind('שלום', ['שָׁלוֹם'], 'he'), 'exact')
  assert.equal(kind('מלח', ['לחם'], 'he'), 'wrong')
})

test('Chinese, Japanese and Korean', () => {
  assert.equal(kind('水', ['水'], 'zh'), 'exact')
  assert.equal(kind('冰', ['水'], 'zh'), 'wrong')
  assert.equal(kind('大学', ['大家'], 'zh'), 'wrong')
  assert.equal(kind('안녕 하세요', ['안녕하세요'], 'ko'), 'exact')
  assert.equal(kind('안넝하세요', ['안녕하세요'], 'ko'), 'typo')
})

test('Turkish dotted and dotless i', () => {
  assert.equal(kind('IŞIK', ['ışık'], 'tr'), 'exact')
  assert.equal(kind('İyi', ['iyi'], 'tr'), 'exact')
})

test('Hindi vowel signs are not treated as accents', () => {
  assert.notEqual(kind('पनी', ['पानी'], 'hi'), 'accent')
})

test('splitting translations', () => {
  assert.deepEqual(splitTranslations('собака,  пёс; Собака / псина'), ['собака', 'пёс', 'псина'])
  assert.deepEqual(splitTranslations('лук (овощ, растение), репка'), ['лук (овощ, растение)', 'репка'])
})
