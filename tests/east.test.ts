// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// What the seven newer languages brought to light: answers, lists and suggestions in Arabic, Japanese,
// Chinese, German, French and Spanish that were judged or read wrongly before.
import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { openDb } from '../server/db.ts'
import { Dictionary } from '../server/dictionary.ts'
import { Lexicon } from '../server/lexicon.ts'
import { Finder } from '../server/lookup.ts'
import { glossWords } from '../scripts/fetch-arabic.ts'
import { answerWords, checkAnswer } from '../shared/check.ts'
import { arrive, EMPTY } from '../shared/draft.ts'
import { parseWordList } from '../shared/list.ts'
import { teachingOf } from '../shared/fallback.ts'
import '../shared/locales/index.ts'

const lexicon = new Lexicon(path.join(import.meta.dirname, 'fixtures'), 0)
const judge = (input: string, want: string, lang: string) => checkAnswer(input, [want], lang, [], lexicon.hints(answerWords([want], lang), lang))

/** A dictionary file with these entries and readings. */
function dictionary(entries: [pair: string, word: string, senses: [string, string[]][]][], readings: [string, string, string][] = []): Dictionary {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-dict-'))
  const db = new DatabaseSync(path.join(dir, 'dict.db'))
  db.exec('CREATE TABLE entry (pair TEXT, word TEXT, senses TEXT, PRIMARY KEY (pair, word)); CREATE TABLE reading (lang TEXT, word TEXT, text TEXT, PRIMARY KEY (lang, word)); CREATE INDEX reading_text ON reading (lang, text)')
  for (const [pair, word, senses] of entries) db.prepare('INSERT INTO entry VALUES (?, ?, ?)').run(pair, word, JSON.stringify(senses.map(([pos, list]) => [pos, '', list, 100])))
  for (const r of readings) db.prepare('INSERT INTO reading VALUES (?, ?, ?)').run(...r)
  db.close()
  return new Dictionary(dir)
}
type Said = { main?: string; dict?: [pos: string, words: string[]][] }
/** The services: `say` knows what Google answers, as "from|to|text". MyMemory knows nothing. */
function finder(say: Record<string, Said>, d: Dictionary | null = null, words: Lexicon | null = null): Finder {
  const fetcher = (async (u: string) => {
    const url = new URL(u)
    if (!u.includes('google')) return new Response(JSON.stringify({ responseStatus: 200, matches: [] }))
    const p = url.searchParams
    const r = say[`${p.get('sl')}|${p.get('tl')}|${p.get('q')}`] ?? {}
    return new Response(JSON.stringify({ sentences: [{ trans: r.main ?? '' }], dict: r.dict?.map(([pos, list]) => ({ pos, entry: list.map((word, i) => ({ word, score: 0.5 / (i + 1) })) })), spell: {} }))
  }) as unknown as typeof fetch
  const f = new Finder(openDb(':memory:'), { fetcher, dictionary: d, lexicon: words })
  f.pause = 1
  return f
}

test('Arabic answers: every way to write a hamza, digits, the article, a preposition left out', () => {
  for (const [given, want] of [['اكل', 'أكل'], ['مسئول', 'مسؤول'], ['سوال', 'سؤال'], ['رييس', 'رئيس'], ['مدرسه', 'مدرسة'], ['علي', 'على'], ['كِتَابٌ', 'كتاب'], ['الكتاب', 'كتاب'], ['٥ أيام', '5 أيام'], ['يتظاهر', 'يتظاهر بـ']]) {
    assert.equal(judge(given!, want!, 'ar').ok, true, `${given} for ${want}`)
  }
})
test('Arabic answers: past and present are one verb, a writer is no book', () => {
  assert.equal(judge('كتب', 'يكتب', 'ar').kind, 'form')
  assert.equal(judge('يكتب', 'كتب', 'ar').kind, 'form')
  assert.equal(judge('كاتب', 'كتاب', 'ar').ok, false)
  assert.equal(judge('كلب', 'قلب', 'ar').ok, false)
})
test('Arabic words keep their neighbours: "and his book" is no misspelling', () => {
  for (const w of ['وكتابه', 'الكتاب', 'بالمدرسة', 'مدرستنا', 'للكلب']) {
    assert.equal(lexicon.isWord(w, 'ar'), true, w)
    assert.equal(lexicon.correct(w, 'ar'), null, w)
  }
  assert.equal(lexicon.isWord('زززز', 'ar'), false)
})

test('Japanese answers: kana for kanji, polite forms, な and する', () => {
  const d = dictionary([], [['ja', '猫', 'ねこ'], ['ja', '食べる', 'たべる'], ['ja', '良い', 'よい'], ['ja', '空', 'から'], ['ja-all', '空', 'から そら']])
  const ok = (given: string, want: string) => checkAnswer(given, [want], 'ja', [], { near: {}, forms: Object.fromEntries(answerWords([want], 'ja').map((w) => [w, d.spellings(w)])) }).ok
  for (const [given, want] of [['ねこ', '猫'], ['ネコ', '猫'], ['猫', 'ねこ'], ['たべる', '食べる'], ['食べます', '食べる'], ['書きます', '書く'], ['勉強します', '勉強する'], ['勉強', '勉強する'], ['静か', '静かな'], ['居心地のよい', '居心地の良い'], ['そら', '空'], ['ﾊﾟﾝ', 'パン']]) assert.equal(ok(given!, want!), true, `${given} for ${want}`)
  for (const [given, want] of [['いぬ', '猫'], ['悪い', '良い'], ['飲みます', '食べる']]) assert.equal(ok(given!, want!), false, `${given} for ${want}`)
})
test('Chinese adjectives with and without 的, but 目 is no 目的', () => {
  const ok = (given: string, want: string) => checkAnswer(given, [want], 'zh').ok
  assert.ok(ok('勇敢', '勇敢的') && ok('便宜的', '便宜') && ok('深', '深的'))
  assert.equal(ok('目', '目的'), false)
})
test('"sich", "se" and "œ" are no reason to call an answer wrong', () => {
  assert.equal(checkAnswer('freuen', ['sich freuen'], 'de').kind, 'usage')
  assert.equal(checkAnswer('souvenir', ['se souvenir'], 'fr').kind, 'usage')
  assert.equal(checkAnswer('échapper', ['s’échapper'], 'fr').kind, 'usage')
  assert.equal(checkAnswer('coeur', ['cœur'], 'fr', [], { forms: {}, near: {} }).kind, 'exact')
})

test('lists with the marks of every language', () => {
  const read = (t: string, lang: string, base: string) => parseWordList(t, { lang, base }).map((x) => `${x.term}=${x.translations.join('|')}${x.doubt ? '?' : ''}`)
  assert.deepEqual(read('awkward、気まずい\nspring ＝ 春；泉\n①light：光、明かり\nget－得る\ncat（猫）', 'en', 'ja'), ['awkward=気まずい', 'spring=春|泉', 'light=光|明かり', 'get=得る', 'cat=猫'])
  assert.deepEqual(read('「猫」：cat、kitty', 'ja', 'en'), ['猫=cat|kitty'])
  assert.deepEqual(read('book؛ كتاب\n٢) pen: قلم، ريشة\ndoor (باب)', 'en', 'ar'), ['book=كتاب', 'pen=قلم|ريشة', 'door=باب'])
  assert.deepEqual(read('« chat » : Katze', 'fr', 'de'), ['chat=Katze'])
  assert.deepEqual(read('苹果，香蕉，梨', 'zh', 'en'), ['苹果，香蕉，梨=?'])
})

test('what only the service says has to lead back to the word', async () => {
  // Really happened: "Feierabend" came out as "time to give up smoking".
  const f = finder({ 'de|ar|Feierabend': { main: 'وقت الإقلاع عن التدخين' }, 'ar|de|وقت الإقلاع عن التدخين': { main: 'Zeit, mit dem Rauchen aufzuhören' }, 'de|ar|Brot': { main: 'خبز' }, 'ar|de|خبز': { main: 'Brot' }, 'es|ja|sobremesa': { main: 'デスクトップ' }, 'ja|es|デスクトップ': { main: 'escritorio' } })
  assert.deepEqual((await f.translations('Feierabend', 'de', 'ar')).list, [])
  const bread = await f.translations('Brot', 'de', 'ar')
  assert.deepEqual([bread.list, bread.unsure], [['خبز'], undefined])
  const guess = await f.lookup('sobremesa', 'es', 'ja')
  assert.deepEqual([guess.suggestions, guess.unsure], [['デスクトップ'], true])
})
test('a guess is offered, but does not fill the form by itself', () => {
  const d = { ...EMPTY, term: 'sobremesa' }
  assert.equal(arrive(d, 'sobremesa', { suggestions: ['デスクトップ'], reading: null, unsure: true }, 'ja').tr, undefined)
  assert.equal(arrive(d, 'sobremesa', { suggestions: ['食後の談笑'], reading: null }, 'ja').tr, '食後の談笑')
})
test('the dictionaries find the way through English that the service lost', async () => {
  const d = dictionary([['it|en', 'abbiocco', [['sost', ['drowsiness']]]], ['en|ar', 'drowsiness', [['noun', ['نعاس']]]]])
  const f = finder({ 'it|ar|abbiocco': { main: 'أنا مدمن مخدرات' }, 'en|ar|drowsiness': { main: 'النعاس' } }, d)
  assert.deepEqual((await f.translations('abbiocco', 'it', 'ar')).list, ['نعاس'])
})
test('an English word with many meanings proves nothing', async () => {
  const d = dictionary([['es|en', 'echar de menos', [['verb', ['miss']]]], ['en|ja', 'miss', [['noun', ['お嬢さん']], ['verb', ['逃す']], ['verb', ['恋しく思う']], ['verb', ['外す']]]]])
  const f = finder({ 'es|ja|echar de menos': { main: '逃す' }, 'ja|es|逃す': { main: 'dejar escapar' }, 'en|ja|miss': { main: 'ミス', dict: [['verb', ['逃す']]] } }, d)
  assert.equal((await f.translations('echar de menos', 'es', 'ja')).unsure, true)
})
test('Arabic verbs come in the present, spelling variants are one answer', async () => {
  const d = dictionary([['en|ar', 'give up', [['verb', ['يستسلم']]]], ['de|ar', 'Schadenfreude'.toLowerCase(), [['noun', ['شماتة']]]]], [['ar-present', 'استسلم', 'يستسلم']])
  assert.deepEqual((await finder({ 'en|ar|give up': { main: 'يستسلم', dict: [['verb', ['استسلم']]] } }, d).translations('give up', 'en', 'ar')).list, ['يستسلم'])
  assert.deepEqual((await finder({ 'de|ar|Schadenfreude': { main: 'الشماته' } }, d).translations('Schadenfreude', 'de', 'ar')).list, ['شماتة'])
})
test('suggestions have the form of a dictionary', async () => {
  const d = dictionary([['ar|zh', 'صعب', [['adj', ['难']]]], ['es|ja', 'dificil', [['adj', ['むずかしい']]]], ['it|de', 'magari', [['avv', ['vielleicht']]]], ['de|en', 'vielleicht', [['Adverb', ['perhaps']], ['Substantiv', ['maybe']]]]], [['ja', '難しい', 'むずかしい'], ['zh', '目的', 'mù dì']])
  assert.deepEqual((await finder({ 'ar|zh-CN|صعب': { main: '难的' } }, d).translations('صعب', 'ar', 'zh')).list, ['难'])
  assert.deepEqual((await finder({ 'es|ja|difícil': { main: '難しい' } }, d).translations('difícil', 'es', 'ja')).list, ['難しい'])
  assert.deepEqual((await finder({ 'it|de|magari': { main: 'Vielleicht' } }, d).translations('magari', 'it', 'de')).list, ['vielleicht'])
  assert.deepEqual((await finder({ 'ar|es|مبروك': { main: '¡Felicitaciones!' }, 'es|ar|felicitaciones': { main: 'مبروك' } }).translations('مبروك', 'ar', 'es')).list, ['felicitaciones'])
})
test('Wiktionary explanations become single words', () => {
  assert.deepEqual(glossWords('to write, to compose (a letter); to draft'), ['write', 'compose', 'draft'])
  assert.deepEqual(glossWords('a traditional school for teaching the Qur\'an'), [])
})
test('words offered for learning Chinese stand without 的', () => {
  assert.ok(teachingOf('zh')!.themes.book.includes('勇敢的'))
})
