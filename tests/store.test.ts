// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { openDb } from '../server/db.ts'
import { AppError, MAX_WORDS, Store, VOICE_PER_DAY } from '../server/store.ts'
import { CHAPTERS } from '../shared/story/index.ts'
import { Speech } from '../server/tts.ts'
import { ITEMS, nodeKind, OUTFITS, showcase } from '../shared/economy.ts'
import type { Exercise, Lesson, Response } from '../shared/types.ts'

const DAY = 86_400_000
const START = Date.UTC(2026, 4, 4, 9) // Monday, 12:00 in Moscow

function setup() {
  const clock = { now: START }
  const mp3 = new Uint8Array(900)
  const speech = new Speech(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-')), (async () => new globalThis.Response(mp3, { headers: { 'content-type': 'audio/mpeg' } })) as typeof fetch)
  const store = new Store(openDb(':memory:'), speech, async (q) => (q === 'unknown' ? [] : [`перевод ${q}`]), () => clock.now)
  store.ensureUser(1, 'A', 'ru', 'Europe/Moscow')
  store.ensureUser(2, 'B', 'en', 'America/New_York')
  return { store, clock }
}
const right = (ex: Exercise): Response =>
  ex.type === 'fix' ? { index: ex.wrong, text: ex.answer } : ex.type === 'intro' ? { seen: true } : ex.type === 'trueFalse' ? { bool: ex.truth } : ex.type === 'match' ? { missed: [] }
    : ex.type === 'speed' ? { picks: ex.items.map((i) => i.correct) } : ex.type === 'tiles' || ex.type === 'typeTerm' || ex.type === 'typeTr' || ex.type === 'listenType' ? { text: ex.accept[0]! } : { choice: ex.correct }
const wrong = (ex: Exercise): Response =>
  ex.type === 'fix' ? { index: ex.wrong, text: ex.answer } : ex.type === 'intro' ? { seen: true } : ex.type === 'trueFalse' ? { bool: !ex.truth } : ex.type === 'match' ? { missed: ex.wordIds }
    : ex.type === 'speed' ? { picks: ex.items.map((i) => 1 - i.correct) } : 'options' in ex ? { choice: (ex.correct + 1) % ex.options.length } : { text: 'zzzzzz' }
const answers = (l: Lesson, f = right) => l.exercises.map((ex) => ({ id: ex.id, response: f(ex), attempt: 1 }))
const list = (s: string) => s.split('; ').map((x) => { const [term, tr] = x.split('='); return { term: term!, translations: [tr!] } })
const ES = list('perro=собака; gato=кот; casa=дом; sol=солнце; mesa=стол')
const DE = list('der Hund=собака; die Katze=кошка; das Haus=дом; die Sonne=солнце; der Tisch=стол')

test('two courses never share words, options, reviews or progress', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  const de = store.createCourse(1, 'de', 'ru')
  await store.addWords(1, es, ES)
  await store.addWords(1, de, DE)
  const esTerms = new Set(ES.map((w) => w.term))
  const deTerms = new Set(DE.map((w) => w.term))
  const deWords = new Set(DE.flatMap((w) => [w.term, w.term.split(' ')[1]!]))
  for (let i = 0; i < 12; i++) {
    for (const [course, own, foreign] of [[es, esTerms, deWords], [de, deTerms, esTerms]] as const) {
      store.selectCourse(1, course)
      if (nodeKind(store.state(1).course!.pathPos) === 'chest') store.openChest(1, course)
      const l = await store.startLesson(1, course, i % 2 ? 'practice' : 'path')
      const ids = new Set(store.words(1, course).map((w) => w.id))
      for (const ex of l.exercises) {
        for (const id of ex.wordIds) assert.ok(ids.has(id))
        if ('term' in ex) assert.ok(own.has(ex.term))
        const texts = 'options' in ex ? ex.options : ex.type === 'match' ? ex.pairs.map((p) => p.term) : ex.type === 'speed' ? ex.items.flatMap((x) => [x.prompt, ...x.options]) : ex.type === 'tiles' && ex.joiner ? ex.tiles : []
        for (const t of texts) assert.ok(!foreign.has(t), `${t} leaked into another course`)
      }
      if (course === es) store.finishLesson(1, l.id, answers(l))
    }
    clock.now += DAY
  }
  const st = store.state(1)
  assert.equal(st.courses.find((c) => c.id === de)!.due, 0)
  assert.ok(store.words(1, es).every((w) => w.strength > 0))
  assert.ok(store.words(1, de).every((w) => w.strength === 0 && w.reps === 0))
  store.selectCourse(1, de)
  assert.equal(store.state(1).course!.pathPos, 0)
  assert.equal(store.state(1).course!.xp, 0)
  store.selectCourse(1, es)
  assert.ok(store.state(1).course!.pathPos > 0)
  // The streak belongs to the person.
  assert.equal(store.state(1).streak.best, 12)
})

test('nobody can reach the data of another user', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const word = store.words(1, es)[0]!.id
  const lesson = await store.startLesson(1, es, 'path')
  const denied = (f: () => unknown) => assert.throws(f, (e) => e instanceof AppError && e.status === 404)
  denied(() => store.words(2, es))
  denied(() => store.selectCourse(2, es))
  denied(() => store.deleteCourse(2, es))
  denied(() => store.updateWord(2, word, { term: 'x' }))
  denied(() => store.deleteWord(2, word))
  denied(() => store.finishLesson(2, lesson.id, answers(lesson)))
  denied(() => store.openChest(2, es))
  await assert.rejects(store.addWords(2, es, ES))
  await assert.rejects(store.startLesson(2, es, 'path'))
  await assert.rejects(store.wordAudio(2, word))
  await assert.rejects(store.lookup(2, es, 'sol'))
  assert.equal(store.words(1, es).length, 5)
})

test('a finished lesson updates XP, streak, goal, quests and the path exactly once', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const before = store.state(1)
  const l = await store.startLesson(1, es, 'path')
  const r = store.finishLesson(1, l.id, answers(l))
  assert.deepEqual(store.finishLesson(1, l.id, answers(l, wrong)), r)
  const st = store.state(1)
  assert.equal(st.xp, r.xpTotal)
  assert.equal(st.today.xp, r.xpTotal)
  assert.equal(st.course!.pathPos, 1)
  assert.deepEqual([st.streak.count, st.streak.doneToday], [1, true])
  assert.equal(st.buttons, before.buttons + r.buttons)
  assert.equal(r.accuracy, 1)
  assert.equal(r.xp.remembered, 4)
})

test('wrong answers are judged by the server and weaken the words', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  let l = await store.startLesson(1, es, 'path')
  const r = store.finishLesson(1, l.id, answers(l, wrong))
  assert.equal(r.accuracy, 0)
  assert.equal(r.xp.remembered, 0)
  assert.ok(r.words.every((w) => !w.ok))
  clock.now += DAY
  assert.equal(store.state(1).course!.due, 4)
  l = await store.startLesson(1, es, 'practice')
  assert.equal(store.finishLesson(1, l.id, answers(l)).words.filter((w) => w.ok).length, 4)
})

test('an unfinished lesson pays nothing', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const l = await store.startLesson(1, es, 'path')
  assert.throws(() => store.finishLesson(1, l.id, answers(l).slice(0, 3)), /incomplete/)
  assert.equal(store.state(1).xp, 0)
  // Skipping is possible for listening only.
  assert.throws(() => store.finishLesson(1, l.id, l.exercises.map((e) => ({ id: e.id, attempt: 1, response: { skipped: true } }))), /incomplete/)
})

test('missed days: freezes are used, then the streak ends', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const play = async () => { const l = await store.startLesson(1, es, 'practice'); return store.finishLesson(1, l.id, answers(l)) }
  await play(); clock.now += DAY; await play()
  store.db.exec('UPDATE users SET buttons = 500')
  store.buy(1, 'freeze')
  assert.equal(store.state(1).streak.freezes, 1)
  clock.now += 2 * DAY
  let st = store.state(1)
  assert.deepEqual([st.streak.count, st.streak.freezes, st.streak.doneToday], [2, 0, false])
  assert.deepEqual(st.notice, { kind: 'freeze', days: 1 })
  assert.deepEqual(st.calendar.map((d) => d.state), ['done', 'done', 'frozen'])
  store.dismissNotice(1)
  await play()
  assert.equal(store.state(1).streak.count, 3)
  clock.now += 2 * DAY
  st = store.state(1)
  assert.deepEqual([st.streak.count, st.streak.best], [0, 3])
  assert.deepEqual(st.notice, { kind: 'lost', streak: 3, known: 4, due: 0 })
})

test('lists: translations are filled in, duplicates merge, failures are reported', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  const r = await store.addWords(1, es, [{ term: 'luna', translations: [] }, { term: 'unknown', translations: [] }, { term: 'Sol', translations: ['солнце'] }, { term: 'sol', translations: ['солнышко, солнце'] }])
  assert.deepEqual([r.added, r.merged, r.failed.map((f) => f.term)], [2, 1, ['unknown']])
  assert.deepEqual(store.words(1, es).find((w) => w.term === 'Sol')!.translations, ['солнце', 'солнышко'])
  assert.throws(() => store.updateWord(1, store.words(1, es)[0]!.id, { term: 'SOL' }), /exists/)
})

test('reminders: one a day, only while the goal is open, never when switched off', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  store.updateSettings(1, { onboarded: true, chatOk: true, goal: 10 })
  assert.equal(store.dueReminders().length, 0) // noon
  clock.now = Date.UTC(2026, 4, 4, 16, 5) // 19:05 in Moscow
  const [r] = store.dueReminders()
  assert.equal(r!.kind, 'remindStart')
  store.markReminded(1, r!.day)
  assert.equal(store.dueReminders().length, 0)
  clock.now += DAY
  store.updateSettings(1, { reminder: false })
  assert.equal(store.dueReminders().length, 0)
  store.updateSettings(1, { reminder: true })
  assert.equal(store.dueReminders().length, 1)
  const l = await store.startLesson(1, es, 'path')
  store.finishLesson(1, l.id, answers(l))
  assert.equal(store.dueReminders().length, 0) // goal met
  clock.now += DAY
  const [s] = store.dueReminders()
  assert.deepEqual([s!.kind, s!.streak], ['remindStreak', 1])
  clock.now += 5 * 3_600_000
  assert.equal(store.dueReminders().length, 0) // midnight
})

test('outfits can only be worn when owned', () => {
  const { store } = setup()
  assert.throws(() => store.wear(1, 'dog', 'head', 'crown'), /bad-outfit/)
  assert.throws(() => store.buy(1, 'crown'), /no-money/)
  store.db.exec('UPDATE users SET buttons = 300')
  store.buy(1, 'crown')
  store.wear(1, 'dog', 'head', 'crown')
  assert.deepEqual(store.state(1).outfits.dog, { head: 'crown' })
  assert.throws(() => store.wear(1, 'dog', 'neck', 'crown'), /bad-outfit/)
})

test('a lesson given up half-way counts as reviews and pays nothing', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const l = await store.startLesson(1, es, 'path')
  const half = answers(l).slice(0, 4) // two words introduced and asked once
  assert.equal(store.abandonLesson(1, l.id, half, clock.now).counted, 2)
  const st = store.state(1)
  assert.deepEqual([st.xp, st.today.xp, st.streak.count, st.course!.pathPos, st.course!.known], [0, 0, 0, 0, 2])
  const seen = store.words(1, es).filter((w) => w.reps > 0)
  assert.deepEqual(seen.map((w) => [w.reps, w.seen]), [[1, 1], [1, 1]])
  // The same answers sent again change nothing.
  assert.equal(store.abandonLesson(1, l.id, half, clock.now).counted, 0)
  assert.deepEqual(store.words(1, es).filter((w) => w.reps > 0), seen)
})

test('a lesson finished after it was given up pays once and reviews no word twice', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const l = await store.startLesson(1, es, 'path')
  store.abandonLesson(1, l.id, answers(l, wrong).slice(0, 4), clock.now)
  const settled = store.words(1, es).filter((w) => w.reps > 0)
  clock.now += 3_600_000
  const r = store.finishLesson(1, l.id, answers(l))
  assert.equal(r.streak.count, 1)
  assert.equal(r.xp.remembered, 2) // only the two words that were not settled before
  for (const w of settled) assert.deepEqual(store.words(1, es).find((x) => x.id === w.id), w)
  assert.deepEqual(store.finishLesson(1, l.id, answers(l)), r)
  assert.equal(store.abandonLesson(1, l.id, answers(l), clock.now).counted, 0)
  assert.equal(store.state(1).xp, r.xpTotal)
})

test('answers of an abandoned lesson are dated by the day they were given', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const l = await store.startLesson(1, es, 'path')
  const then = clock.now + 60_000
  clock.now += 3 * DAY
  store.abandonLesson(1, l.id, answers(l).slice(0, 4), then)
  const w = store.words(1, es).find((x) => x.reps > 0)!
  assert.equal(w.due, then + DAY)
  // A clock that is wrong on the phone cannot put a review into the future or before the lesson.
  const l2 = await store.startLesson(1, es, 'practice')
  store.abandonLesson(1, l2.id, answers(l2), clock.now + 50 * DAY)
  assert.ok(store.words(1, es).every((x) => x.due === null || x.due <= clock.now + 60 * DAY))
})

test('"my answer is also right" counts and is remembered with the word', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, list('perro=собака; gato=кот'))
  store.db.exec('UPDATE words SET stability = 30, difficulty = 5, last_review = 1, due = 2, reps = 3') // asked by recall only
  let l = await store.startLesson(1, es, 'practice')
  const insist = (ex: Exercise): Response => (ex.type === 'typeTr' ? { text: 'барбос', appeal: true } : ex.type === 'typeTerm' ? { text: 'chucho', appeal: true } : right(ex))
  assert.ok(l.exercises.some((e) => e.type === 'typeTr') && l.exercises.some((e) => e.type === 'typeTerm'))
  const r = store.finishLesson(1, l.id, answers(l, insist))
  assert.equal(r.mistakes, 0)
  assert.ok(r.words.every((w) => w.ok))
  const words = store.words(1, es)
  assert.ok(words.some((w) => w.translations.includes('барбос')) && words.some((w) => w.alts.includes('chucho')))
  // From now on both are accepted without insisting.
  l = await store.startLesson(1, es, 'practice')
  for (const ex of l.exercises) {
    const w = words.find((x) => x.id === ex.wordIds[0])!
    if (ex.type === 'typeTerm' && w.alts.length) assert.ok(ex.accept.includes('chucho'))
    if (ex.type === 'typeTr' && w.translations.length > 1) assert.ok(ex.accept.includes('барбос'))
  }
  // An empty answer is nothing to insist on.
  l = await store.startLesson(1, es, 'practice')
  assert.ok(store.finishLesson(1, l.id, answers(l, (ex) => ('accept' in ex ? { text: '', appeal: true } : right(ex)))).mistakes > 0)
})

test('a deleted course comes back within 30 days, also next to a new one', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const l = await store.startLesson(1, es, 'path')
  store.finishLesson(1, l.id, answers(l))
  const before = store.words(1, es)
  store.deleteCourse(1, es)
  assert.equal(store.state(1).courses.length, 0)
  assert.deepEqual(store.state(1).deleted, [{ id: es, lang: 'es', words: 5, daysLeft: 30 }])
  assert.throws(() => store.restoreCourse(2, es), /no-course/)
  store.restoreCourse(1, es)
  assert.deepEqual(store.words(1, es), before)
  assert.deepEqual([store.state(1).course!.pathPos, store.state(1).deleted], [1, []])

  store.deleteCourse(1, es)
  const fresh = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, fresh, list('perro=псина; nuevo=новый'))
  store.restoreCourse(1, es)
  const words = store.words(1, fresh)
  assert.equal(words.length, 6)
  const perro = words.find((w) => w.term === 'perro')!
  assert.deepEqual([perro.translations, perro.reps], [['псина', 'собака'], 1])
  assert.equal(store.state(1).courses.length, 1)

  store.deleteCourse(1, fresh)
  clock.now += 31 * DAY
  store.purgeDeleted()
  assert.deepEqual(store.state(1).deleted, [])
  assert.throws(() => store.restoreCourse(1, fresh), /no-course/)
})

test('words from a list get an example and a reading in the background, but only with the right meaning', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  const phrases = [{ text: 'El banco está cerrado.', tr: 'Банк закрыт.', meaning: 'банк', src: 'tatoeba:1:ana' }, { text: 'Me senté en el banco.', tr: 'Я сел на скамейку.', meaning: 'скамейка', src: 'tatoeba:2:ana' }]
  store.finder = { examples: async () => phrases, lookup: async () => ({ suggestions: [], spelling: null, reading: null }) } as never
  const row = (term: string) => store.db.prepare('SELECT w.*, c.lang, c.base FROM words w JOIN courses c ON c.id = w.course_id WHERE term = ?').get(term) as never
  const real = store.enrichSoon
  store.enrichSoon = () => undefined
  await store.addWords(1, es, [{ term: 'banco', translations: ['скамейка'] }, { term: 'silla', translations: ['стул'] }])
  await store.enrich(row('banco'))
  await store.enrich(row('silla'))
  store.enrichSoon = real
  const [banco, silla] = store.words(1, es)
  assert.deepEqual([banco!.example, banco!.exampleTr, banco!.exampleSrc], ['Me senté en el banco.', 'Я сел на скамейку.', 'tatoeba:2:ana'])
  assert.equal(silla!.example, '')
  // An example typed by hand loses the old translation and credit.
  store.updateWord(1, banco!.id, { example: 'Un banco verde.' })
  const now = store.words(1, es)[0]!
  assert.deepEqual([now.example, now.exampleTr, now.exampleSrc], ['Un banco verde.', '', ''])
})

test('a whole addition can be taken back, except for words already met', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  clock.now += 1000
  const r = await store.addWords(1, es, list('uno=один; dos=два; tres=три'))
  assert.equal(r.soon, true)
  store.db.exec("UPDATE words SET reps = 1 WHERE term = 'uno'")
  assert.equal(store.undoBatch(1, es, r.batch), 2)
  assert.equal(store.words(1, es).length, 6)
  assert.throws(() => store.undoBatch(2, es, r.batch), /no-course/)
})

test('"I know this" is believed after the word has been written, and the word rests for two weeks', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const l = await store.startLesson(1, es, 'path')
  const intros = l.exercises.filter((e) => e.type === 'intro')
  const [a, b] = intros as [Extract<Exercise, { type: 'intro' }>, Extract<Exercise, { type: 'intro' }>]
  assert.ok(a.check && b.check)
  const list = l.exercises.filter((ex) => !(ex.type !== 'intro' && ex.wordIds.length === 1 && ex.wordIds[0] === a.wordIds[0])).map((ex) => ({ id: ex.id, response: right(ex), attempt: 1 }))
  const skipped = l.exercises.filter((ex) => ex.type !== 'intro' && ex.wordIds.length === 1 && ex.wordIds[0] === a.wordIds[0]).map((ex) => ({ id: ex.id, response: { skipped: true } as Response, attempt: 1 }))
  // The first one is written correctly, the second is not and stays an ordinary new word.
  const r = store.finishLesson(1, l.id, [...list, ...skipped, { id: a.check.id, response: { text: a.term }, attempt: 1 }, { id: b.check.id, response: { text: 'zzz' }, attempt: 1 }])
  const words = store.words(1, es)
  const of = (id: number) => words.find((w) => w.id === id)!
  assert.equal(of(a.wordIds[0]!).due, clock.now + 14 * DAY)
  assert.equal(of(b.wordIds[0]!).due, clock.now + DAY)
  assert.equal(r.mistakes, 0)
  // Skipping without the proof is not possible.
  const l2 = await store.startLesson(1, es, 'practice')
  assert.throws(() => store.finishLesson(1, l2.id, l2.exercises.map((e) => ({ id: e.id, response: { skipped: true }, attempt: 1 }))), /incomplete/)
})

test('a word forgotten four times gets help, can rest for a month, and its mistakes are remembered', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, list('perro=собака; gato=кот; casa=дом'))
  const id = store.words(1, es)[0]!.id
  const other = store.words(1, es)[1]!
  const miss = (ex: Exercise): Response => {
    if (!ex.wordIds.includes(id) || ex.wordIds.length > 1) return right(ex)
    if (ex.type === 'typeTerm') return { text: other.term }
    return 'options' in ex && ex.type !== 'gap' ? { choice: Math.max(0, ex.options.findIndex((_, i) => i !== ex.correct)) } : ex.type === 'intro' ? { seen: true } : ex.type === 'trueFalse' ? { bool: !ex.truth } : { text: 'zzzzzz' }
  }
  const seen: (number | undefined)[] = []
  for (let day = 0; day < 6; day++) {
    const l = await store.startLesson(1, es, 'practice')
    const r = store.finishLesson(1, l.id, answers(l, miss))
    seen.push(r.stubborn?.lapses)
    if (r.stubborn) assert.equal(r.stubborn.id, id)
    clock.now += DAY
  }
  assert.deepEqual(seen.slice(0, 5), [undefined, undefined, undefined, undefined, 4])
  const w = store.words(1, es)[0]!
  assert.ok(w.mistakes.length > 0 && w.mistakes.every((m) => m.given && m.n > 0))
  store.updateWord(1, id, { note: 'Пёс Перро' })
  const l = await store.startLesson(1, es, 'practice')
  const card = l.exercises.find((e) => e.type === 'intro')
  assert.ok(card?.type === 'intro' && card.again && card.note === 'Пёс Перро')
  store.snooze(1, id, true)
  const due = store.state(1).course!.due
  assert.ok(!(await store.startLesson(1, es, 'practice')).exercises.some((e) => e.wordIds.length === 1 && e.wordIds[0] === id))
  clock.now += 31 * DAY
  assert.equal(store.state(1).course!.due, due + 1 + (2 - due))
  store.snooze(1, id, false)
  assert.equal(store.words(1, es)[0]!.snoozedUntil, null)
  assert.throws(() => store.snooze(2, id, true), /no-word/)
})

test('"I can\'t recall" is a mistake in every kind of exercise', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const l = await store.startLesson(1, es, 'path')
  const r = store.finishLesson(1, l.id, answers(l, (ex) => (ex.type === 'intro' ? { seen: true } : ex.wordIds.length > 1 ? right(ex) : { gaveUp: true })))
  assert.ok(r.mistakes >= 4)
  assert.ok(store.words(1, es).every((w) => w.mistakes.length === 0))
})

test('a lost streak comes back after three lessons within two days', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const play = async () => { const l = await store.startLesson(1, es, 'practice'); return store.finishLesson(1, l.id, answers(l)) }
  for (let i = 0; i < 4; i++) { await play(); clock.now += DAY }
  clock.now += DAY // one day without a lesson
  assert.deepEqual(store.state(1).streak, { count: 0, best: 4, freezes: 0, doneToday: false, repair: { streak: 4, until: '2026-05-10', lessons: 0 } })
  await play()
  assert.equal((await play()).streak.repair!.lessons, 2)
  clock.now += DAY
  const r = await play()
  assert.deepEqual([r.streak.repaired, r.streak.count], [true, 6])
  assert.deepEqual([store.state(1).streak.count, store.state(1).streak.best, store.state(1).streak.repair], [6, 6, null])
  // Too late: the chance is gone after two days.
  clock.now += 4 * DAY
  assert.equal(store.state(1).streak.repair, null)
  await play(); await play(); await play()
  assert.equal(store.state(1).streak.count, 1)
})

test('after a pause the app starts with what is still known, and the first lesson is easy', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const l = await store.startLesson(1, es, 'path')
  store.finishLesson(1, l.id, answers(l))
  store.state(1)
  clock.now += 9 * DAY
  assert.deepEqual(store.state(1).notice, { kind: 'back', days: 9, known: 4, due: 4 })
  const w = await store.startLesson(1, es, 'welcome')
  assert.ok(w.exercises.length > 0 && !w.exercises.some((e) => e.type === 'intro' || e.type === 'typeTerm' || e.type === 'listenType'))
  store.dismissNotice(1)
  clock.now += DAY
  assert.equal(store.state(1).notice, null)
})

test('practising words that need no practice pays in full only once a day', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const play = async (f = right) => { const l = await store.startLesson(1, es, 'practice'); return store.finishLesson(1, l.id, answers(l, f)) }
  await play() // four new words
  const perfect = store.state(1).stats.perfect
  const first = await play()
  assert.ok(first.xpTotal >= 10 && !first.tired)
  const second = await play()
  assert.deepEqual([second.xpTotal, second.tired], [3, true])
  assert.equal(store.state(1).stats.perfect, perfect)
  assert.ok(!store.state(1).today.quests.some((q) => q.kind === 'xp'))
})

test('the path turns to what the course needs and remembers it', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, list('perro=собака; gato=кот; casa=дом; sol=солнце'))
  const play = async () => { const l = await store.startLesson(1, es, 'path'); store.finishLesson(1, l.id, answers(l)); return l }
  assert.equal(store.state(1).course!.next, 'learn')
  assert.equal((await play()).kind, 'learn')
  // No new words are left: the second lesson of the unit becomes a review.
  assert.equal(store.state(1).course!.next, 'review')
  clock.now += DAY
  assert.equal((await play()).kind, 'review')
  const c = store.state(1).course!
  assert.deepEqual(c.kinds, { 1: 'review' })
  assert.equal(c.units[0]!.grown!.length, 4)
  store.nameUnit(1, es, 0, '  Сериал  ')
  assert.equal(store.state(1).course!.units[0]!.name, 'Сериал')
  store.nameUnit(1, es, 0, '')
  assert.equal(store.state(1).course!.units[0]!.name, undefined)
  assert.throws(() => store.nameUnit(2, es, 0, 'x'), /no-course/)
})

test('bets pay for confidence that was justified, within limits', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const bet = async (f: (ex: Exercise) => Response, b: 'sure' | 'unsure') => {
    const l = await store.startLesson(1, es, 'practice')
    store.db.prepare("UPDATE lessons SET payload = json_set(payload, '$.scenario', 'haggle') WHERE id = ?").run(l.id)
    return store.finishLesson(1, l.id, l.exercises.map((ex) => ({ id: ex.id, attempt: 1, response: ex.wordIds.length === 1 && ex.type !== 'intro' ? { ...f(ex), bet: b } as Response : f(ex) })))
  }
  assert.equal((await bet(right, 'sure')).haggle, 15)
  assert.equal((await bet(wrong, 'sure')).haggle, 0)
  // Without the story there is nothing to bet on.
  const l = await store.startLesson(1, es, 'practice')
  assert.equal(store.finishLesson(1, l.id, answers(l, (ex) => ({ ...right(ex), bet: 'sure' }) as Response)).haggle, 0)
})

test('the stall changes every week, and everything bought stays', async () => {
  const { store, clock } = setup()
  store.db.exec('UPDATE users SET buttons = 100000')
  const weeks = new Set<string>()
  const bargains = new Set<string>()
  for (let w = 0; w < 6; w++) {
    const day = new Date(clock.now).toISOString().slice(0, 10)
    const s = showcase(day)
    weeks.add(s.set); bargains.add(s.bargain)
    for (const it of OUTFITS.filter((i) => i.set)) {
      if (it.set !== s.set) assert.throws(() => store.buy(1, it.id), /no-item|owned/)
    }
    clock.now += 7 * DAY
  }
  assert.equal(weeks.size, 3)
  assert.ok(bargains.size >= 4)
  const s = showcase(new Date(clock.now).toISOString().slice(0, 10))
  const bargain = ITEMS.find((i) => i.id === s.bargain)!
  const before = store.state(1).buttons
  store.buy(1, bargain.id)
  assert.ok(before - store.state(1).buttons < bargain.price)
  store.buy(1, 'room-dog' === bargain.id ? 'room-cat' : 'room-dog')
  clock.now += 100 * DAY
  assert.equal(store.state(1).owned.length, 2)
  // Winter things are sold in winter.
  assert.throws(() => store.buy(1, 'earmuffs'), /no-item/)
})

test('the trial lesson has sound of its own and leaves nothing behind', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  const l = await store.trialLesson(1, es)
  assert.ok(l.exercises.length <= 10 && new Set(l.exercises.flatMap((e) => e.wordIds)).size === 5)
  assert.ok(l.exercises.every((e) => e.wordIds.every((id) => id < 0)))
  assert.ok(await store.sampleAudio(1, es, -l.exercises[0]!.wordIds[0]!))
  assert.equal(await store.sampleAudio(1, es, 99), null)
  const st = store.state(1)
  assert.deepEqual([st.xp, st.course!.words, st.streak.count], [0, 0, 0])
})

test('limits: words per person and new recordings per day', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  store.db.exec(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ${MAX_WORDS - 1}) INSERT INTO words (course_id, term, norm, translations, created_at) SELECT ${es}, 'w' || i, 'w' || i, '["п' || i || '"]', 1 FROM n`)
  await store.addWords(1, es, list('uno=один'))
  await assert.rejects(store.addWords(1, es, list('dos=два')), /too-many-words/)
  // More meanings for a word that is there already always fit.
  assert.equal((await store.addWords(1, es, list('uno=единица'))).merged, 1)
  // Somebody else is not affected.
  const other = store.createCourse(2, 'es', 'en')
  await store.addWords(2, other, list('dos=two'))

  const voiced = () => (store.db.prepare('SELECT voiced FROM days WHERE user_id = 1 ORDER BY day DESC').get() as { voiced: number }).voiced
  store.db.exec(`UPDATE days SET voiced = ${VOICE_PER_DAY - 1} WHERE user_id = 1`)
  const ids = store.words(1, es).slice(100, 103).map((w) => w.id)
  assert.ok(await store.wordAudio(1, ids[0]))
  assert.equal(await store.wordAudio(1, ids[1]), null)
  assert.ok(await store.wordAudio(1, ids[0]), 'what has been recorded stays available')
  assert.equal(voiced(), VOICE_PER_DAY)
  clock.now += DAY
  assert.ok(await store.wordAudio(1, ids[1]))
})

test('with a full list the server still answers quickly', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, Array.from({ length: 500 }, (_, i) => ({ term: `palabra${i}`, translations: [`слово${i}`] })))
  await store.addWords(1, es, Array.from({ length: 100 }, (_, i) => ({ term: `cosa${i}`, translations: [`вещь${i}`] })))
  const time = (f: () => unknown) => { const t = performance.now(); for (let i = 0; i < 10; i++) f(); return (performance.now() - t) / 10 }
  store.state(1)
  // Less than 10 ms here. 400 and more when every word reads the whole list again or makes its own date formatter.
  const [state, words] = [time(() => store.state(1)), time(() => store.words(1, es))]
  assert.ok(state < 250 && words < 250, `state ${Math.round(state)} ms, words ${Math.round(words)} ms`)
})

test('a streak for two counts the days on which both practised', async () => {
  const { store, clock } = setup()
  const courses = { 1: store.createCourse(1, 'es', 'ru'), 2: store.createCourse(2, 'de', 'en') } as Record<number, number>
  await store.addWords(1, courses[1], ES)
  await store.addWords(2, courses[2], DE)
  const play = async (u: number) => { const l = await store.startLesson(u, courses[u], 'practice'); store.finishLesson(u, l.id, answers(l)) }
  const link = store.inviteFriend(1)
  assert.equal(store.acceptFriend(1, link), 'self')
  assert.equal(store.acceptFriend(2, 'f_aaaaaaaaaaaa'), 'gone')
  assert.equal(store.acceptFriend(2, link), 'ok')
  store.ensureUser(3, 'C', 'en')
  assert.equal(store.acceptFriend(3, link), 'gone') // an invitation is for one
  assert.throws(() => store.inviteFriend(1), /has-friend/)
  await play(1)
  assert.deepEqual(store.state(2).friend, { name: 'A', today: true, streak: 0, best: 0 })
  await play(2)
  assert.equal(store.state(1).friend!.streak, 1)
  clock.now += DAY
  assert.deepEqual(store.state(1).friend, { name: 'B', today: false, streak: 1, best: 1 })
  await play(1); await play(2)
  assert.equal(store.state(2).friend!.streak, 2)
  clock.now += DAY; await play(1)
  clock.now += DAY; await play(1); await play(2) // the second one missed a day
  assert.deepEqual([store.state(1).friend!.streak, store.state(1).friend!.best], [1, 2])
  store.leaveFriend(2)
  assert.deepEqual([store.state(1).friend, store.state(2).friend], [null, null])
  assert.ok(store.state(1).streak.count >= 4)
})

test('shared lists carry words without progress and expire', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const ids = store.words(1, es).slice(0, 2).map((w) => w.id)
  const { start, count } = store.shareWords(1, es, ids)
  assert.equal(count, 2)
  const s = store.shared(start)
  assert.ok(s?.kind === 'list' && s.words.length === 2 && !JSON.stringify(s.words).includes('stability'))
  assert.throws(() => store.shareWords(2, es, ids), /no-course/)
  clock.now += 15 * DAY
  assert.equal(store.shared(start), null)
})

test('the story opens scene by scene at the end of units, and round days have their own', async () => {
  const { store, clock } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const scenes: string[] = []
  for (let day = 0; day < 9; day++) {
    for (let i = 0; i < 2; i++) {
      if (store.state(1).course!.next === 'chest') store.openChest(1, es)
      const l = await store.startLesson(1, es, 'path')
      const r = store.finishLesson(1, l.id, answers(l))
      if (r.scene) { scenes.push(r.scene.id); assert.ok(r.scene.word) }
    }
    clock.now += DAY
  }
  assert.deepEqual(scenes.filter((s) => !s.startsWith('day')), CHAPTERS.slice(0, scenes.length - 1))
  assert.equal(scenes.filter((s) => s === 'day7').length, 1)
  assert.deepEqual(store.state(1).scenes.map((s) => s.id), scenes)
})

test('several words can be deleted at once, but only own ones', async () => {
  const { store } = setup()
  const es = store.createCourse(1, 'es', 'ru')
  await store.addWords(1, es, ES)
  const ids = store.words(1, es).map((w) => w.id)
  assert.throws(() => store.deleteWords(2, ids), /no-word/)
  assert.equal(store.deleteWords(1, ids.slice(0, 3)), 3)
  assert.equal(store.words(1, es).length, 2)
})

test('a lesson written with the keyboard brings the same points, streak and schedule as one with letters', async () => {
  const results = []
  for (const typed of [false, true]) {
    const { store, clock } = setup()
    const course = store.createCourse(1, 'es', 'ru')
    await store.addWords(1, course, [{ term: 'ventana', translations: ['окно'] }])
    const lesson = await store.startLesson(1, course, 'learn')
    // The same lesson both times, with a letter exercise in it, as an older version would have sent it.
    const row = store.db.prepare('SELECT payload FROM lessons WHERE id = ?').get(lesson.id) as { payload: string }
    const first = lesson.exercises.find((e) => e.type !== 'intro')!
    const w = store.words(1, course).find((x) => x.id === first.wordIds[0])!
    const exercises = [{ id: 'x1', type: 'tiles', who: 'cat', wordIds: [w.id], translation: w.translations[0]!, term: w.term, accept: [w.term], tiles: [...w.term], joiner: '', audio: false }]
    store.db.prepare('UPDATE lessons SET payload = ? WHERE id = ?').run(JSON.stringify({ ...JSON.parse(row.payload) as object, exercises }), lesson.id)
    const result = store.finishLesson(1, lesson.id, [{ id: 'x1', attempt: 1, response: { text: w.term, ...(typed ? { typed: true as const } : {}) } }])
    const after = store.words(1, course).find((x) => x.id === w.id)!
    results.push([result.xpTotal, result.streak.count, result.accuracy, after.term, after.due! - clock.now, after.reps])
  }
  assert.deepEqual(results[1], results[0])
})
