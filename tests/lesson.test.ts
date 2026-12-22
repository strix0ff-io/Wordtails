// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conceptRow } from '../shared/fallback.ts'
import { grade } from '../shared/grade.ts'
import { LANGUAGES } from '../shared/languages.ts'
import { buildLesson, findGap, makeExercise, pickFresh, seeded, selectWords, wrongOptions, type Candidate } from '../shared/lesson.ts'
import { editDistance, isWithin, normalize } from '../shared/text.ts'
import type { Exercise, Response } from '../shared/types.ts'

const word = (id: number, term: string, tr: string, p: Partial<Candidate> = {}): Candidate => ({
  id, term, translations: tr.split(', '), example: '', strength: 0, audio: true, due: false, recall: 0, createdAt: id, inUnit: false, ...p,
})
const ES = [word(1, 'perro', 'собака, пёс'), word(2, 'gato', 'кот'), word(3, 'correr', 'бежать'), word(4, 'azul', 'синий'), word(5, 'mariposa', 'бабочка'), word(6, 'llave', 'ключ')]
const build = (words: Candidate[], o: Partial<Parameters<typeof buildLesson>[0]> = {}, seed = 1) =>
  buildLesson({ lang: 'es', base: 'ru', kind: 'learn', words, all: words, listening: true, rng: seeded(seed), ...o })

export function rightAnswer(ex: Exercise): Response {
  switch (ex.type) {
    case 'intro': return { seen: true }
    case 'trueFalse': return { bool: ex.truth }
    case 'tiles': return { text: ex.accept[0]! }
    case 'typeTerm': case 'listenType': case 'typeTr': return { text: ex.accept[0]! }
    case 'fix': return { index: ex.wrong, text: ex.answer }
    case 'match': return { missed: [] }
    case 'speed': return { picks: ex.items.map((i) => i.correct) }
    default: return { choice: ex.correct }
  }
}

test('every generated exercise is solvable and has unambiguous options', () => {
  for (let seed = 1; seed <= 60; seed++) {
    for (const strength of [0, 1, 2, 4]) {
      const words = ES.map((w) => ({ ...w, strength, example: w.term === 'gato' ? 'El gato duerme.' : '' }))
      for (const kind of ['learn', 'review', 'sprint', 'checkpoint'] as const) {
        for (const ex of build(words, { kind }, seed)) {
          assert.ok(grade(ex, rightAnswer(ex), 'es', 'ru').ok, JSON.stringify(ex))
          if ('options' in ex) {
            assert.equal(new Set(ex.options.map((o) => normalize(o, 'es'))).size, ex.options.length)
            assert.ok(ex.options.length >= 2)
            for (let i = 0; i < ex.options.length; i++) if (i !== ex.correct) assert.equal(grade(ex, { choice: i }, 'es', 'ru').ok, false)
          }
        }
      }
    }
  }
})

test('lessons mix types and go from recognition to recall', () => {
  const ex = build(ES.slice(0, 4))
  const types = new Set(ex.map((e) => e.type))
  assert.ok(types.size >= 6, [...types].join())
  const intro = ex.findIndex((e) => e.type === 'intro' && e.wordIds[0] === 1)
  const first = ex.findIndex((e) => e.type !== 'intro' && e.type !== 'match' && e.wordIds[0] === 1)
  assert.ok(intro >= 0 && intro < first)
  assert.ok(['chooseTr', 'trueFalse', 'listenChoose'].includes(ex[first]!.type))
})

test('strong words are asked by recall', () => {
  const ex = build(ES.map((w) => ({ ...w, strength: 4 }))).filter((e) => e.type !== 'match' && e.type !== 'speed')
  const recall = ex.filter((e) => ['typeTerm', 'typeTr', 'listenType'].includes(e.type))
  assert.equal(recall.length, ex.length)
})

test('one single word still makes a lesson with plausible options from outside the list', () => {
  for (const lang of LANGUAGES.map((l) => l.code).filter((l) => l !== 'ru')) {
    const w = word(1, conceptRow(lang)[3]!, conceptRow('ru')[3]!)
    const ex = buildLesson({ lang, base: 'ru', kind: 'learn', words: [w], all: [w], listening: false, rng: seeded(3) })
    assert.ok(ex.length >= 4, `${lang}: ${ex.length}`)
    assert.ok(!ex.some((e) => e.type === 'match' || e.type === 'speed'))
    for (const e of ex) assert.ok(grade(e, rightAnswer(e), lang, 'ru').ok, `${lang} ${JSON.stringify(e)}`)
  }
})

test('synonyms are never offered as wrong options', () => {
  const all = [word(1, 'big', 'большой'), word(2, 'large', 'большой, крупный'), word(3, 'huge', 'огромный'), word(4, 'small', 'маленький')]
  for (let s = 0; s < 40; s++) {
    const c = { lang: 'en', base: 'ru', all, rng: seeded(s) }
    assert.ok(!wrongOptions(all[0]!, 'term', 3, c).some((o) => /large|big/i.test(o)))
    assert.ok(!wrongOptions(all[0]!, 'translation', 3, c).some((o) => /большой|крупный/i.test(o)))
  }
  const ex = makeExercise('typeTerm', all[0]!, { lang: 'en', base: 'ru', kind: 'learn', words: all, all, listening: true, rng: seeded(1) })!
  assert.ok(grade(ex, { text: 'large' }, 'en', 'ru').ok)
})

test('no listening exercises without sound', () => {
  for (let s = 0; s < 30; s++) {
    assert.ok(!build(ES.map((w) => ({ ...w, audio: false, strength: 3 })), {}, s).some((e) => e.type.startsWith('listen')))
    assert.ok(!build(ES, { listening: false }, s).some((e) => e.type.startsWith('listen')))
  }
})

test('gap finds the word, also inflected, and leaves context', () => {
  assert.deepEqual(findGap('el gato', 'Mi gato duerme.', 'es'), { before: 'Mi ', answer: 'gato', after: ' duerme.' })
  assert.deepEqual(findGap('книга', 'Я читаю книгу вечером', 'ru'), { before: 'Я читаю ', answer: 'книгу', after: ' вечером' })
  assert.deepEqual(findGap('水', '我喝水。', 'zh'), { before: '我喝', answer: '水', after: '。' })
  assert.equal(findGap('cat', 'The category is wrong', 'en'), null)
  assert.equal(findGap('cat', 'Cat!', 'en'), null)
  assert.equal(findGap('c++ (lang)', 'I like (it', 'en'), null)
})

test('word selection: due words come first, new ones are limited by the backlog', () => {
  const fresh = Array.from({ length: 10 }, (_, i) => word(i + 1, `n${i}`, `н${i}`))
  const due = Array.from({ length: 25 }, (_, i) => word(i + 50, `d${i}`, `д${i}`, { strength: 2, due: true, recall: i / 30 }))
  assert.equal(selectWords(fresh, 'learn').words.length, 4)
  assert.deepEqual(selectWords(fresh, 'learn').words.map((w) => w.id), [1, 2, 3, 4])
  const busy = selectWords([...fresh, ...due], 'learn').words
  assert.equal(busy.filter((w) => w.strength === 0).length, 1)
  assert.deepEqual(busy.filter((w) => w.due).map((w) => w.id), [50, 51, 52, 53, 54])
  assert.equal(selectWords([...fresh, ...due], 'practice').words.every((w) => w.due), true)
  assert.equal(selectWords(fresh, 'sprint').kind, 'learn')
  assert.deepEqual(selectWords([], 'learn').words, [])
})

test('new words: asked for first, then half recent and half from the stock', () => {
  const stock = Array.from({ length: 300 }, (_, i) => word(i + 1, `n${i}`, `н${i}`, { createdAt: 1000 }))
  const today = [word(900, 'mariposa', 'бабочка', { createdAt: 9000, recent: true }), word(901, 'nube', 'облако', { createdAt: 9500, recent: true }), word(902, 'rana', 'лягушка', { createdAt: 9000, recent: true })]
  assert.deepEqual(pickFresh([...stock, ...today], 4).map((w) => w.id), [901, 900, 1, 2])
  assert.deepEqual(pickFresh([...stock.map((w) => (w.id === 200 ? { ...w, nextUp: true } : w)), ...today], 4).map((w) => w.id), [200, 901, 900, 1])
  // A list pasted today goes in its own order, and nothing is picked twice.
  assert.deepEqual(pickFresh(stock.map((w) => ({ ...w, recent: true })), 4).map((w) => w.id), [1, 2, 3, 4])
  assert.deepEqual(pickFresh(today, 4).map((w) => w.id), [901, 900, 902])
  assert.deepEqual(selectWords([...stock, ...today], 'learn').words.slice(0, 2).map((w) => w.id), [901, 900])
})

test('kana and pinyin answer a word written in characters', () => {
  const w = word(1, '犬', 'собака', { reading: 'いぬ', strength: 3 })
  const ex = makeExercise('typeTerm', w, { lang: 'ja', base: 'ru', kind: 'learn', words: [w], all: [w], listening: false, rng: seeded(1) })!
  assert.ok(grade(ex, { text: 'いぬ' }, 'ja', 'ru').ok)
  assert.ok(!grade(ex, { text: 'ねこ' }, 'ja', 'ru').ok)
  const z = word(1, '狗', 'собака', { reading: 'gǒu', strength: 3 })
  const zx = makeExercise('typeTerm', z, { lang: 'zh', base: 'ru', kind: 'learn', words: [z], all: [z], listening: false, rng: seeded(1) })!
  assert.ok(grade(zx, { text: 'gou' }, 'zh', 'ru').ok)
})

test('wrong options look like the right one', () => {
  const all = [
    word(1, 'to read', 'читать', { strength: 2 }), word(2, 'to borrow', 'одолжить', { strength: 2 }), word(3, 'to lend', 'давать взаймы', { strength: 2 }), word(4, 'figure out', 'выяснить', { strength: 2 }),
    word(5, 'give up', 'сдаться', { strength: 2 }), word(6, 'look after', 'присматривать', { strength: 2 }), word(7, 'ship', 'корабль', { strength: 2 }), word(8, 'road', 'дорога', { strength: 2 }),
  ]
  const input = (seed: number) => ({ lang: 'en', base: 'ru', kind: 'learn' as const, words: all, all, listening: true, rng: seeded(seed), similar: (w: string) => (w === 'ship' ? ['sheep', 'shop', 'chip'] : []) })
  for (let s = 0; s < 40; s++) {
    // Nobody can pick the only option without "to".
    const gap = makeExercise('gap', { ...all[0]!, example: "I can't read this map." }, input(s))!
    assert.ok(gap.type === 'gap' && gap.options[gap.correct] === 'read' && gap.options.every((o) => !o.startsWith('to ')), JSON.stringify(gap))
    const choose = makeExercise('chooseTerm', all[1]!, input(s))!
    assert.ok(choose.type === 'chooseTerm' && [0, choose.options.length].includes(choose.options.filter((o) => o.startsWith('to ')).length), JSON.stringify(choose))
    // An expression stands among expressions.
    const phrase = makeExercise('chooseTerm', all[3]!, input(s))!
    assert.ok(phrase.type === 'chooseTerm' && phrase.options.filter((o) => o.includes(' ')).length >= 3, JSON.stringify(phrase))
    const heard = makeExercise('listenChoose', all[6]!, input(s))!
    assert.ok(heard.type === 'listenChoose' && heard.options.some((o) => ['sheep', 'shop', 'chip'].includes(o)), JSON.stringify(heard))
  }
})

test('articles do not give the answer away, and the user is offered what they confuse', () => {
  const all = [word(1, 'el perro', 'собака', { strength: 2, example: 'El perro duerme.' }), word(2, 'gato', 'кот', { strength: 2 }), word(3, 'la casa', 'дом', { strength: 2 }), word(4, 'sol', 'солнце', { strength: 2 }), word(5, 'mesa', 'стол', { strength: 2 })]
  for (let s = 0; s < 30; s++) {
    const c = { lang: 'es', base: 'ru', kind: 'learn' as const, words: all, all, listening: true, rng: seeded(s) }
    const gap = makeExercise('gap', all[0]!, c)!
    assert.ok(gap.type === 'gap' && gap.before === 'El ' && gap.answer === 'perro' && gap.options.every((o) => !o.includes(' ')), JSON.stringify(gap))
    assert.ok(wrongOptions({ ...all[0]!, confused: ['mesa'] }, 'term', 2, c).includes('mesa'))
    assert.ok(wrongOptions({ ...all[0]!, confused: ['стол'] }, 'translation', 2, c).includes('стол'))
  }
})

test('an inflected word in a sentence is offered in its dictionary form', () => {
  const w = word(1, 'книга', 'book', { strength: 2, example: 'Я читаю книгу вечером.' })
  const ex = makeExercise('gap', w, { lang: 'ru', base: 'en', kind: 'learn', words: [w], all: [w], listening: false, rng: seeded(2) })!
  assert.ok(ex.type === 'gap' && ex.answer === 'книгу' && ex.options[ex.correct] === 'книга')
})

test('a stubborn word is shown again before it is asked', () => {
  const words = ES.map((w, i) => ({ ...w, strength: 2, stubborn: i === 0, note: i === 0 ? 'Перро хвостатый' : '' }))
  const ex = build(words)
  const card = ex.findIndex((e) => e.type === 'intro')
  assert.ok(card >= 0)
  const intro = ex[card]!
  assert.ok(intro.type === 'intro' && intro.again && intro.note === 'Перро хвостатый' && intro.wordIds[0] === 1)
  assert.equal(ex.findIndex((e) => e.type !== 'intro' && e.type !== 'match' && e.wordIds[0] === 1) > card, true)
})

test('stories: every one is solvable and keeps its own rules', () => {
  const words = ES.map((w, i) => ({ ...w, strength: i < 2 ? 0 : 2, example: `Una ${w.term} muy grande.`, exampleTr: 'Очень большая.' }))
  for (let s = 1; s <= 30; s++) {
    for (const scenario of ['route', 'radio', 'haggle', 'edit'] as const) {
      const ex = build(words, { scenario, kind: 'review' }, s)
      assert.ok(ex.length >= 8, `${scenario} ${ex.length}`)
      for (const e of ex) assert.ok(grade(e, rightAnswer(e), 'es', 'ru').ok, JSON.stringify(e))
      assert.equal(new Set(ex.map((e) => e.who)).size, 1)
      if (scenario === 'route') {
        const houses = ex.map((e) => e.house)
        assert.deepEqual(houses, [...houses].sort())
        for (const h of new Set(houses)) assert.equal(new Set(ex.filter((e) => e.house === h).map((e) => e.wordIds[0])).size, 1)
      }
      if (scenario === 'radio') assert.ok(ex.every((e) => ['intro', 'listenChoose', 'listenType', 'match'].includes(e.type)))
      if (scenario === 'edit') assert.ok(ex.filter((e) => e.type === 'fix').length >= 2)
    }
  }
})

test('a sentence to correct has one wrong word, and only the right place with the right word counts', () => {
  const w = word(1, 'bank', 'берег', { strength: 2, example: 'We sat on the bank, happily.', exampleTr: 'Мы сидели на берегу.' })
  const all = [w, word(2, 'road', 'дорога', { strength: 2 })]
  for (let s = 0; s < 40; s++) {
    const ex = makeExercise('fix', w, { lang: 'en', base: 'ru', kind: 'review', words: all, all, listening: false, rng: seeded(s) })
    assert.ok(ex?.type === 'fix')
    assert.equal(ex.words.length, 6)
    assert.equal(ex.wrong, 4)
    assert.ok(ex.words[4]!.endsWith(',') && ex.words[4] !== 'bank,')
    assert.ok(grade(ex, { index: 4, text: 'bank' }, 'en', 'ru').ok)
    assert.ok(!grade(ex, { index: 3, text: 'bank' }, 'en', 'ru').ok)
    assert.ok(!grade(ex, { index: 4, text: 'road' }, 'en', 'ru').ok)
  }
})

test('letters written with the keyboard are judged like writing, tapped ones as before', () => {
  const all = [word(1, 'receive', 'получать'), word(2, 'relieve', 'облегчать'), word(3, 'café', 'кафе')]
  const tiles = (id: number) => makeExercise('tiles', all[id - 1]!, { lang: 'en', base: 'ru', kind: 'learn', words: all, all, listening: false, rng: seeded(1), hints: (list) => ({ forms: { receive: ['received'] }, near: Object.fromEntries(list.map((w) => [w, w === 'receive' ? ['deceive'] : []])) }) }) as Extract<Exercise, { type: 'tiles' }>
  const ex = tiles(1)
  assert.equal(ex.type, 'tiles')
  const typed = (text: string, e: Exercise = ex, more = {}) => grade(e, { text, typed: true, ...more } as Response, 'en', 'ru')
  assert.deepEqual([typed('receive').kind, typed('Receive ').kind, typed('recieve').kind, typed('received').kind], ['exact', 'exact', 'typo', 'form'])
  assert.deepEqual([typed('deceive').kind, typed('relieve').kind, typed('zzz').ok], ['real-word', 'other-word', false])
  assert.equal(typed('cafe', tiles(3)).kind, 'accent')
  assert.deepEqual([typed('obtain', ex, { appeal: true }).kind, typed('obtain', ex, { appeal: true }).ok], ['appeal', true])
  // With letters a misplaced one stays a mistake, and there is nothing to argue about.
  assert.equal(grade(ex, { text: 'recieve' }, 'en', 'ru').ok, false)
  assert.equal(grade(ex, { text: 'obtain', appeal: true }, 'en', 'ru').ok, false)
  // A lesson that was made before this release has neither list.
  const { others: _, hints: __, ...old } = ex
  assert.deepEqual([typed('receive', old).kind, typed('recieve', old).kind, grade(old, { text: 'receive' }, 'en', 'ru').ok], ['exact', 'typo', true])
  assert.equal(typed('mushrom soup', { ...ex, term: 'mushroom soup', accept: ['mushroom soup'], joiner: ' ', tiles: ['mushroom', 'soup'] }).kind, 'typo')
})

test('being within a few slips is the same question as the number of slips', () => {
  const rng = seeded(5)
  const word = () => Array.from({ length: Math.floor(rng() * 9) }, () => 'abcd'[Math.floor(rng() * 4)]!)
  for (let i = 0; i < 40_000; i++) {
    const [a, b, max] = [word(), word(), 1 + Math.floor(rng() * 4)]
    assert.equal(isWithin(a, b, max), editDistance(a, b) <= max, `${a.join('')} ${b.join('')} ${max}`)
  }
})
