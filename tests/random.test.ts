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
import { AppError, Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'
import { addDays, daysBetween, endOfLocalDay, localDay, localHour } from '../shared/days.ts'
import { nodeKind } from '../shared/economy.ts'
import { seeded } from '../shared/lesson.ts'
import type { Exercise, Lesson, Response } from '../shared/types.ts'

// Weeks of somebody's life in random order, with rules that have to hold after every step.

const ZONES = ['Europe/Moscow', 'Europe/Berlin', 'America/New_York', 'Pacific/Auckland', 'Asia/Kathmandu', 'Pacific/Kiritimati', 'America/Los_Angeles', 'Australia/Lord_Howe']
const answer = (ex: Exercise, ok: boolean): Response =>
  ex.type === 'fix' ? { index: ok ? ex.wrong : -1, text: ex.answer } : ex.type === 'intro' ? { seen: true } : ex.type === 'trueFalse' ? { bool: ex.truth === ok } : ex.type === 'match' ? { missed: ok ? [] : ex.wordIds }
    : ex.type === 'speed' ? { picks: ex.items.map((i) => (ok ? i.correct : 1 - i.correct)) } : 'options' in ex ? { choice: ok ? ex.correct : (ex.correct + 1) % ex.options.length } : { text: ok ? ex.accept[0]! : 'qqqqqq' }

async function life(seed: number, steps: number): Promise<Set<string>> {
  const rnd = seeded(seed)
  const pick = <T>(a: readonly T[]): T => { if (!a.length) throw new AppError('nothing-there'); return a[Math.floor(rnd() * a.length)]! }
  const clock = { now: Date.UTC(2026, pick([2, 9]), 20, 9) } // close to both changes of the clock
  const store = new Store(openDb(':memory:'), new Speech(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))), async (q) => [`${q}-перевод`], () => clock.now)
  const { db } = store
  store.ensureUser(1, 'A', 'ru', ZONES[0])
  store.updateSettings(1, { onboarded: true, chatOk: true, goal: 10 })
  const open: Lesson[] = []
  const done: [Lesson, ReturnType<typeof store.finishLesson>][] = []
  const seen = new Set<string>()
  let earned = 20
  const paid = (n: number) => { earned += n }
  const ids = () => store.courseRows(1).map((c) => c.id)
  const reminded = new Map<string, number>()
  const actions: Record<string, () => unknown> = {
    course: () => store.createCourse(1, pick(['es', 'en', 'ka']), 'ru'),
    select: () => store.selectCourse(1, pick(ids())),
    drop: () => { if (rnd() < 0.3) store.deleteCourse(1, pick(ids())) },
    restore: () => store.restoreCourse(1, pick(store.state(1).deleted).id),
    words: async () => { const r = await store.addWords(1, pick(ids()), Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => { const n = Math.floor(rnd() * 60); return { term: `palabra${n}`, translations: rnd() < 0.8 ? [`слово${n}`] : [], example: `Una palabra${n} muy larga aquí.` } })); paid([...r.finishedQuests, ...r.awards].reduce((s, x) => s + x.reward, 0)) },
    edit: () => { const w = pick(store.words(1, pick(ids()))); store.updateWord(1, w.id, pick([{ term: `otra${Math.floor(rnd() * 99)}` }, { translations: ['да', 'нет'] }, { example: '' }, { note: 'x' }])) },
    erase: () => store.deleteWord(1, pick(store.words(1, pick(ids()))).id),
    snooze: () => store.snooze(1, pick(store.words(1, pick(ids()))).id, rnd() < 0.5),
    undo: () => { const c = pick(ids()); store.undoBatch(1, c, pick(store.words(1, c)).createdAt) },
    lesson: async () => { open.push(await store.startLesson(1, pick(ids()), pick(['path', 'path', 'path', 'practice', 'review', 'sprint', 'welcome']))) },
    finish: () => {
      const l = pick(open)
      open.splice(open.indexOf(l), 1)
      const good = pick([1, 0.9, 0.5, 0])
      const r = store.finishLesson(1, l.id, l.exercises.map((e) => ({ id: e.id, attempt: 1, response: answer(e, rnd() < good) })))
      paid(r.buttons); done.push([l, r])
    },
    again: () => { const [l, r] = pick(done); assert.deepEqual(store.finishLesson(1, l.id, []), r); assert.equal(store.abandonLesson(1, l.id, [], clock.now).counted, 0) },
    leave: () => { const l = pick(open); const a = l.exercises.slice(0, 3).map((e) => ({ id: e.id, attempt: 1, response: answer(e, rnd() < 0.5) })); store.abandonLesson(1, l.id, a, clock.now - 3_600_000 * Math.floor(rnd() * 40)); assert.equal(store.abandonLesson(1, l.id, a, clock.now).counted, 0) },
    chest: () => { const c = pick(store.courseRows(1)); const had = nodeKind(c.path_pos) === 'chest'; const r = store.openChest(1, c.id); assert.ok(had); paid(r) },
    buy: () => { const before = store.user(1).buttons; store.buy(1, pick(['freeze', 'bow', 'party', 'scarf'])); paid(store.user(1).buttons - before) },
    quiz: () => { const q = store.quizWord(1); if (q) { assert.equal(new Set(q.options).size, 4); store.answerQuiz(1, q.word, rnd() < 0.5) } },
    remind: () => { for (const r of store.dueReminders()) { store.markReminded(1, r.day); reminded.set(r.day, (reminded.get(r.day) ?? 0) + 1); assert.ok(localHour(clock.now, r.user.tz) >= r.user.reminder_hour) } },
    fly: () => store.ensureUser(1, 'A', 'ru', pick(ZONES)),
    tidy: () => store.tidy(),
  }
  const names = [...Object.keys(actions), 'lesson', 'lesson', 'finish', 'finish', 'finish', 'finish', 'words', 'remind']
  for (let i = 0; i < steps; i++) {
    const name = i === 0 ? 'course' : pick(names)
    const was = store.user(1)
    try { await actions[name]!(); seen.add(name) } catch (e) {
      // Nothing to act upon, or refused. Everything else is a bug.
      if (!(e instanceof AppError)) throw new Error(`seed ${seed}, step ${i}, ${name}: ${(e as Error).stack}`)
    }
    const s = store.state(1)
    const u = store.user(1)
    const say = `seed ${seed}, step ${i}, ${name}`
    assert.equal(u.buttons, earned, `${say}: buttons`)
    assert.ok(u.buttons >= 0 && u.freezes >= 0 && u.freezes <= 2, say)
    assert.ok(u.streak <= u.best_streak && u.best_streak >= was.best_streak && u.xp >= was.xp, say)
    assert.equal(u.xp, (db.prepare('SELECT COALESCE(SUM(xp), 0) AS n FROM days').get() as { n: number }).n, `${say}: points`)
    // The streak is never longer than the days that were practised or frozen.
    const marks = (db.prepare('SELECT COUNT(*) AS n FROM days WHERE lessons > 0 OR frozen = 1').get() as { n: number }).n
    assert.ok(u.streak <= marks, `${say}: streak ${u.streak} of ${marks} days`)
    assert.ok((db.prepare('SELECT COUNT(*) AS n FROM days WHERE goal_paid > 1 OR (lessons > 0 AND frozen = 1 AND xp = 0)').get() as { n: number }).n === 0, say)
    assert.ok(s.today.endsAt > clock.now && s.today.endsAt - clock.now <= 25.5 * 3_600_000, `${say}: the day ends in ${(s.today.endsAt - clock.now) / 3_600_000} h`)
    for (const c of store.courseRows(1)) for (const w of store.words(1, c.id)) {
      assert.ok(w.translations.length > 0 && w.strength >= 0 && w.strength <= 5 && w.right <= w.seen && w.lapses <= w.reps, `${say}: ${JSON.stringify(w)}`)
      const m = db.prepare('SELECT stability, difficulty, last_review, due FROM words WHERE id = ?').get(w.id) as { stability: number; difficulty: number; last_review: number | null; due: number | null }
      assert.ok(Number.isFinite(m.stability) && (m.last_review === null) === (m.due === null) && (m.last_review === null || (m.due! > m.last_review && m.last_review <= clock.now)), `${say}: ${JSON.stringify(m)}`)
    }
    for (const n of reminded.values()) assert.equal(n, 1, `${say}: reminders`)
    clock.now += pick([0, 60_000, 60_000, 600_000, 3_600_000, 5 * 3_600_000, 11 * 3_600_000, 26 * 3_600_000, ...(rnd() < 0.1 ? [80 * 3_600_000, 400 * 3_600_000] : [])])
  }
  return seen
}

test('random lives break no rule', async () => {
  const seen = new Set<string>()
  for (let seed = 1; seed <= Number(process.env.LIVES ?? 12); seed++) for (const x of await life(seed, 220)) seen.add(x)
  assert.equal(seen.size, 19, [...seen].join())
})

test('every local day ends at its midnight, also when the clock changes', () => {
  for (const tz of ZONES) for (let h = 0; h < 24 * 380; h += 7) {
    const at = Date.UTC(2026, 0, 1) + h * 3_600_000
    const end = endOfLocalDay(at, tz)
    const day = localDay(at, tz)
    assert.equal(localDay(end - 1, tz), day)
    assert.equal(localDay(end, tz), addDays(day, 1), `${tz} ${new Date(at).toISOString()}`)
    assert.equal(daysBetween(day, localDay(end, tz)), 1)
  }
})
