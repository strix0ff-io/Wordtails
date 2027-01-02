// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Messages to the bot that are more than a word: sentences, pairs, own language, several lines.
import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test, type TestContext } from 'node:test'
import { Bot } from '../server/bot.ts'
import { openDb } from '../server/db.ts'
import type { Dictionary, Sense } from '../server/dictionary.ts'
import { Fit } from '../server/fit.ts'
import { Lexicon } from '../server/lexicon.ts'
import type { Finder } from '../server/lookup.ts'
import { Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'
import { dict } from '../shared/i18n/index.ts'
import { asPair, asSentence } from '../shared/text.ts'

const lexicon = new Lexicon(path.join(import.meta.dirname, 'fixtures', 'talk'), 0)
const entries: Record<string, string[]> = {
  'give up|en|ru': ['бросать', 'сдаться'], 'look forward to|en|ru': ['ждать с нетерпением'], 'how are you|en|ru': ['как дела?'], 'hand|de|ru': ['рука'], 'hand|de|en': ['hand'], '学生|ja|ru': ['студент'],
}
const dictionary = { senses: (w: string, f: string, t: string): Sense[] => (entries[`${w.toLowerCase().replace(/[?!.]/g, '')}|${f}|${t}`] ? [{ pos: f === 'de' ? 'Substantiv' : 'Noun', about: '', list: entries[`${w.toLowerCase().replace(/[?!.]/g, '')}|${f}|${t}`]!, score: 100 }] : []) } as unknown as Dictionary
const answers: Record<string, string[]> = {
  'Заяц>en': ['hare'],
  'заяц>en': ['hare', 'rabbit'], 'заяц>de': ['Hase'], 'зонтик>de': ['Regenschirm', 'Schirm'], 'зонтик>en': ['umbrella'], 'метро>de': ['U-Bahn'], 'неловкий>en': ['awkward'],
  here: ['здесь', 'тут'], change: ['изменять', 'менять'], mind: ['разум'], receive: ['получать'], recieve: [], 'give up': ['бросать'], Hand: ['рука'], hand: ['рука'], umbrella: ['зонтик'], "I'm here": ['я здесь'],
  'How are you?': ['как дела?'], awkward: ['неловкий'], '学生': ['студент'], 'changed his mind': ['передумал'], dog: ['собака'], cat: ['кошка'], hause: ['хаузе'], 'look forward to': ['ждать с нетерпением'],
}

type Markup = { inline_keyboard: { text: string; callback_data: string }[][] }
function talk(t: TestContext, courses: [string, string][], open: string, lang: 'ru' | 'en' = 'ru') {
  const store = new Store(openDb(':memory:'), new Speech(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))), async (q, from, to) => {
    if (q === 'offline') throw new Error('no service answered')
    return answers[`${q}>${to}`] ?? (from === 'ru' ? [] : answers[q] ?? [])
  }, Date.now, lexicon, { dictionary, examples: async () => [] } as unknown as Finder)
  let n = 0
  let last = { text: '', rows: [] as Markup['inline_keyboard'], id: 0 }
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const p = JSON.parse(String(init.body)) as { text?: string; reply_markup?: Markup; message_id?: number }
    if (/sendMessage|editMessageText/.test(url)) last = { text: p.text!, rows: p.reply_markup?.inline_keyboard ?? [], id: p.message_id ?? ++n }
    return new Response(JSON.stringify({ ok: true, result: { message_id: last.id } }))
  })
  store.ensureUser(5, 'Аня', lang, 'Europe/Moscow')
  const ids = Object.fromEntries(courses.map(([l, b]) => [l, store.createCourse(5, l, b)]))
  store.selectCourse(5, ids[open]!)
  const bot = new Bot('123456789:' + 'A'.repeat(35), store)
  const from = { id: 5, first_name: 'Аня', language_code: lang, is_bot: false }
  const chat = { id: 5, type: 'private' }
  return {
    store, ids,
    say: async (text: string, reply?: number) => { await bot.handle({ update_id: 1, message: { message_id: 900, text, chat, from, ...(reply ? { reply_to_message: { message_id: reply } } : {}) } }); return last },
    /** Presses the button with this text. */
    press: async (text: string, id = last.id) => {
      const b = last.rows.flat().find((x) => x.text === text)
      assert.ok(b, `no button "${text}" in ${JSON.stringify(last.rows)}`)
      await bot.handle({ update_id: 2, callback_query: { id: 'q', data: b.callback_data, from, message: { message_id: id, chat } } })
      return last
    },
    buttons: () => last.rows.flat().map((b) => b.text),
    words: () => Object.entries(ids).flatMap(([l, id]) => store.words(5, id).map((w) => `${l} ${w.term}=${w.translations.join(',')}`)),
    word: (l: string, term: string) => store.words(5, ids[l]!).find((w) => w.term === term),
  }
}
const three: [string, string][] = [['en', 'ru'], ['ja', 'ru'], ['de', 'ru']]

test('every language judges a text by its own rules', () => {
  const fit = new Fit(lexicon, dictionary)
  assert.ok(fit.of("I'm here", 'en') > 0.9)
  assert.ok(fit.of("I'm here", 'de') < 0.2, '"I\'m" is not the German "im"')
  assert.ok(Math.abs(fit.of('Hand', 'en') - fit.of('Hand', 'de')) < 0.15)
  assert.ok(fit.own('заяц', 'en', 'ru') && !fit.own('hare', 'en', 'ru'))
  assert.ok(fit.own('spoon', 'de', 'en') && !fit.own('Löffel', 'de', 'en') && !fit.own('Hand', 'de', 'en') && !fit.own('zzzz', 'de', 'en'))
  assert.ok(fit.single('der Hund', 'de') && fit.single('to give', 'en') && !fit.single('give up', 'en'))
  assert.ok(fit.expression('to give up', 'en') && fit.expression('look forward to sth', 'en') && !fit.expression('give up smoking', 'en'))
  assert.equal(fit.of('学生です', 'zh'), 0)
})

test('a sentence is never saved by itself, and its language does not depend on the open course', async (t) => {
  for (const open of ['de', 'ja', 'en']) {
    const x = talk(t, three, open)
    for (const s of ["I'm here", 'Where is my umbrella', "He's apparently changed his mind.", 'give up smoking', 'Yes, please', 'I am here - finally', 'He said: go home', '私は学生です', 'Ich bin müde', 'Я потерял зонтик в метро']) {
      await x.say(s)
      assert.deepEqual(x.words(), [], `${s} with ${open} open`)
      assert.equal(x.buttons().at(-1), 'Всё целиком')
    }
    await x.say("I'm here")
    assert.deepEqual(x.buttons(), ["I'm", 'here', 'Всё целиком'])
    assert.match((await x.press('here')).text, /^here: здесь\.\n/)
    assert.equal(x.word('en', 'here')!.example, "I'm here")
  }
})

test('the choice can be changed, removed and followed by another word', async (t) => {
  const x = talk(t, three, 'de')
  await x.say("He's apparently changed his mind.")
  assert.deepEqual(x.buttons(), ["he's", 'apparently', 'changed', 'his', 'mind', 'Всё целиком'])
  await x.press('changed')
  assert.deepEqual(x.buttons(), ['Другой перевод', 'Другой курс', 'Убрать', 'Взять ещё слово'])
  await x.press('Другой перевод'); await x.press('менять')
  assert.deepEqual(x.words(), ['en change=менять'])
  await x.press('Взять ещё слово')
  assert.ok(x.buttons().includes('✓ changed'))
  await x.press('mind'); await x.press('Убрать')
  assert.deepEqual(x.words(), ['en change=менять'])
  await x.press('Взять ещё слово')
  assert.ok(x.buttons().includes('mind'))
  // An unknown word leaves the question open.
  assert.ok((await x.press('apparently')).text.startsWith(dict('ru').bot.words.unknown('apparently')))
  assert.ok(x.buttons().includes('mind'))
})

test('a reply to the question is taken with the sentence as its example', async (t) => {
  const x = talk(t, three, 'de')
  const { id } = await x.say("He's apparently changed his mind.")
  await x.say('changed his mind', id)
  assert.deepEqual(x.words(), ['en changed his mind=передумал'])
  await x.say('mind - ум', id)
  assert.deepEqual([x.word('en', 'mind')!.translations, x.word('en', 'mind')!.example], [['ум'], "He's apparently changed his mind."])
})

test('a sentence in the own language: the word is translated and the sentence is no example', async (t) => {
  const x = talk(t, three, 'de')
  const { id } = await x.say('Я потерял зонтик в метро')
  await x.press('зонтик')
  assert.deepEqual(x.words(), ['de Regenschirm=зонтик'])
  assert.equal(x.word('de', 'Regenschirm')!.example, '')
  await x.press('Другой перевод'); await x.press('Schirm')
  assert.deepEqual(x.words(), ['de Schirm=зонтик'])
  await x.press('Другой курс'); await x.press('Английский')
  assert.deepEqual(x.words(), ['en umbrella=зонтик'])
  assert.equal(id > 0, true)
})
test('a word that was on the list before is neither moved nor removed by another card', async (t) => {
  const x = talk(t, three, 'de')
  await x.say('Schirm - абажур')
  await x.say('зонтик'); await x.press('Другой перевод'); await x.press('Schirm')
  assert.deepEqual(x.words(), ['de Schirm=абажур,зонтик'])
  assert.ok(!x.buttons().includes('Убрать') && !x.buttons().includes('Другой курс'))
})

test('words and known expressions are added at once, in the course they fit', async (t) => {
  const x = talk(t, three, 'de')
  await x.say('give up'); await x.say('look forward to'); await x.say('Hand'); await x.say('заяц'); await x.say('学生')
  assert.deepEqual(x.words(), ['en give up=бросать', 'en look forward to=ждать с нетерпением', 'ja 学生=студент', 'de Hand=рука', 'de Hase=заяц'])
  const y = talk(t, three, 'en')
  await y.say('Hand'); await y.say('Заяц')
  assert.deepEqual(y.words(), ['en hand=рука', 'en hare=заяц'])
})

test('a misspelled word is corrected with a way back, a phrase is never rewritten', async (t) => {
  const x = talk(t, three, 'de')
  assert.match((await x.say('Recieve')).text, /«Recieve»[\s\S]*receive: получать\./)
  await x.press('Оставить «Recieve»')
  assert.deepEqual(x.words(), ['en Recieve=получать'])
  const y = talk(t, three, 'de')
  await y.say('give up smokin')
  assert.deepEqual(y.words(), [])
  assert.ok(y.buttons().includes('smokin'))
})

test('a pair needs two sides in the two languages of the course', async (t) => {
  const x = talk(t, three, 'de')
  await x.say('awkward - неловкий'); await x.say('неловкий - clumsy'); await x.say('I am here - я здесь'); await x.say('How are you? - Как дела?')
  assert.deepEqual(x.words().sort(), ['en How are you?=Как дела?', 'en I am here=я здесь', 'en awkward=неловкий', 'en clumsy=неловкий'].sort())
  // One alphabet for both languages.
  const y = talk(t, [['de', 'en']], 'de', 'en')
  for (const s of ['Hund - dog', 'cat - Katze', 'Löffel, spoon', 'Hand - hand']) await y.say(s)
  assert.deepEqual(y.words(), ['de Hund=dog', 'de Katze=cat', 'de Löffel=spoon', 'de Hand=hand'])
  for (const s of ['Yes, please', 'I am here - finally', 'gestern - heute', 'Danke, gut', 'He said: go home']) { await y.say(s); assert.equal(y.words().length, 4, s); assert.equal(y.buttons().at(-1), 'All of it') }
})

test('several lines: words are a list, sentences are named', async (t) => {
  const x = talk(t, three, 'de')
  assert.match((await x.say('rain - дождь\nWhere is my umbrella?\ndog')).text, /2 слова[\s\S]*• Where is my umbrella\?/)
  assert.deepEqual(x.words(), ['en rain=дождь', 'en dog=собака'])
  assert.match((await x.say('Where is my umbrella?\nI lost it.')).text, /• Where is my umbrella\?\n• I lost it\./)
  assert.equal(x.words().length, 2)
  // Every line has the same form, so it is a list even though dog is not Russian.
  await x.say('Hund - dog\nKatze - cat')
  assert.deepEqual(x.words().slice(2), ['de Hund=dog', 'de Katze=cat'])
  // A sentence that was broken on its way.
  await x.say('He said that he lost his umbrella when\nhe was here')
  assert.equal(x.buttons().at(-1), 'Всё целиком')
  const y = talk(t, three, 'en')
  await y.say('заяц\nнеловкий')
  assert.deepEqual(y.words(), ['en hare=заяц', 'en awkward=неловкий'])
})

test('a service that does not answer is not "no translation", and answers have one mark at the end', async (t) => {
  const x = talk(t, three, 'en')
  assert.equal((await x.say('offline')).text, dict('ru').bot.words.noAnswer('offline'))
  assert.match((await x.say('How are you?')).text, /^How are you\? - как дела\?\n/)
  assert.equal(asSentence(asPair('awkward', 'неловкий')), 'awkward: неловкий.')
})
test('cards of an older version still work', async (t) => {
  const x = talk(t, three, 'en')
  const { id } = await x.say("I'm here")
  x.store.db.prepare('UPDATE bot_cards SET data = ? WHERE message_id = ?').run(JSON.stringify({ kind: 'pick', course: x.ids.en, text: 'The dog is here', words: ['dog', 'here'], ids: {} }), id)
  await x.press('here')
  assert.deepEqual(x.word('en', 'here')!.example, 'The dog is here')
})

test('look-alike letters of the other alphabet are repaired without a word about it', async (t) => {
  const { say, store, ids } = talk(t, [['en', 'ru']], 'en')
  const list = () => store.words(5, ids.en!).map((w) => [w.term, ...w.translations].join(' / ')).sort()
  // \u0441, \u043E and \u0430 are the Cyrillic "c", "o" and "a".
  const { text } = await say('\u0441at')
  assert.deepEqual(list(), ['cat / кошка'])
  store.deleteWord(5, store.words(5, ids.en!)[0]!.id)
  assert.equal((await say('cat')).text, text)
  await say('d\u043Eg - c\u043E\u0431\u0430\u043A\u0430')
  await say('\u0441\u0430r машина\numbrell\u0430 - \u0437o\u043D\u0442')
  assert.deepEqual(list(), ['car / машина', 'cat / кошка', 'dog / собака', 'umbrella / зонт'])
  // A reply to the card changes the translation.
  const card = await say('awkward')
  const changed = await say('\u043De\u0443\u043A\u043B\u044E\u0436\u0438\u0439', card.id)
  assert.match(changed.text, /неуклюжий/)
  assert.ok(list().includes('awkward / неуклюжий'))
  // The learner's own language, and another word for the one that was found.
  const own = await say('\u0437a\u044F\u0446')
  assert.ok(list().includes('hare / заяц'))
  const other = await say('r\u0430bbit', own.id)
  assert.ok(list().includes('rabbit / заяц') && !list().some((x) => x.startsWith('hare')))
  // The same word once more, with a wrong letter: it must not get lost.
  const same = await say('r\u0430bbit', other.id)
  assert.match(same.text, /rabbit/)
  assert.ok(list().includes('rabbit / заяц'))
})
