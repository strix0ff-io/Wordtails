// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Plays months in seconds to see how schedule and rewards balance:
// node scripts/simulate.ts [days] [words] [goal] [share of right answers] [lessons a day, 0 = until the goal]
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { openDb } from '../server/db.ts'
import { Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'
import { ITEMS, nodeKind, OUTFITS, ROOMS } from '../shared/economy.ts'
import { seeded } from '../shared/lesson.ts'
import type { Exercise, Response } from '../shared/types.ts'

const [days = 90, words = 300, goal = 20, skill = 0.9, perDay = 0] = process.argv.slice(2).map(Number)
const rng = seeded(7)
const clock = { now: Date.UTC(2026, 0, 5, 18) }
const mp3 = new Uint8Array(900)
const speech = new Speech(fs.mkdtempSync(path.join(os.tmpdir(), 'sim-')), (async () => new globalThis.Response(mp3, { headers: { 'content-type': 'audio/mpeg' } })) as typeof fetch)
const store = new Store(openDb(':memory:'), speech, async () => [], () => clock.now)
store.ensureUser(1, 'S', 'ru', 'UTC')
const course = store.createCourse(1, 'es', 'ru')
// Made-up words of two to four syllables, different enough not to be mistaken for one another.
const syllable = () => 'bcdfglmnprstv'[Math.floor(rng() * 13)]! + 'aeiou'[Math.floor(rng() * 5)]!
const invent = () => Array.from({ length: 2 + Math.floor(rng() * 3) }, syllable).join('')
const rus = (s: string) => s.replace(/[a-z]/g, (c) => ({ a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', i: 'и', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в' })[c] ?? c)
const list = [...new Set(Array.from({ length: words * 2 }, invent))].slice(0, words).map((term) => ({ term, translations: [rus(invent())], example: `Una ${term} muy grande.` }))
for (let i = 0; i < list.length; i += 100) await store.addWords(1, course, list.slice(i, i + 100))
store.updateSettings(1, { onboarded: true, goal })

const answer = (ex: Exercise): Response => {
  const ok = () => rng() < skill
  switch (ex.type) {
    case 'fix': return { index: ex.wrong, text: ok() ? ex.answer : 'zzzzzz' }
    case 'intro': return { seen: true }
    case 'trueFalse': return { bool: ok() ? ex.truth : !ex.truth }
    case 'match': return { missed: ex.pairs.filter(() => rng() > 1 - (1 - skill) / 2).map((p) => p.wordId) }
    case 'speed': return { picks: ex.items.map((i) => (ok() ? i.correct : 1 - i.correct)) }
    case 'tiles': case 'typeTerm': case 'typeTr': case 'listenType': return { text: ok() ? ex.accept[0]! : 'zzzzzz' }
    default: { const e = ex as Extract<Exercise, { correct: number; options: string[] }>; return { choice: ok() ? e.correct : (e.correct + 1) % e.options.length } }
  }
}

const marks = new Set([1, 2, 7, 14, 30, 60, days])
const types: Record<string, number> = {}
const stories: Record<string, number> = {}
let lessons = 0
let peak = 0
console.log('day  xp     buttons  introduced  due  holding  lessons')
for (let day = 1; day <= days; day++) {
  for (let n = 0; perDay ? n < perDay : store.state(1).today.xp < goal; n++) {
    const s = store.state(1)
    if (nodeKind(s.course!.pathPos) === 'chest') { store.openChest(1, course); continue }
    const l = await store.startLesson(1, course, 'path')
    if (day > 5) for (const ex of l.exercises) types[ex.type] = (types[ex.type] ?? 0) + 1
    const result = store.finishLesson(1, l.id, l.exercises.map((ex) => ({ id: ex.id, response: l.scenario === 'haggle' && ex.wordIds.length === 1 && ex.type !== 'intro' ? { ...answer(ex), bet: 'sure' } as Response : answer(ex), attempt: 1 })))
    lessons++
    stories[result.scenario ?? l.kind] = (stories[result.scenario ?? l.kind] ?? 0) + 1
    clock.now += 600_000
  }
  const s = store.state(1)
  peak = Math.max(peak, s.course!.due)
  if (marks.has(day)) console.log([day, s.xp, s.buttons, s.course!.known, s.course!.due, s.course!.learned, lessons].map((x, i) => String(x).padEnd([5, 7, 9, 12, 5, 9, 7][i]!)).join(''))
  clock.now = Date.UTC(2026, 0, 5 + day, 18)
}
const lapses = store.words(1, course).map((w) => w.lapses)
console.log(`peak of due words after practice: ${peak}; forgotten 4+ times: ${lapses.filter((x) => x >= 4).length}, most: ${Math.max(...lapses)}`)
console.log('lessons:', Object.entries(stories).map(([k, v]) => `${k} ${v}`).join(', '))
console.log(`the whole stall costs ${ITEMS.reduce((n, i) => n + i.price, 0)} buttons: basics ${OUTFITS.filter((i) => !i.set && !i.season).reduce((n, i) => n + i.price, 0)}, rooms ${ROOMS.reduce((n, i) => n + i.price, 0)}`)
const all = Object.values(types).reduce((a, b) => a + b, 0)
console.log('exercise types after day 5:', Object.entries(types).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((v / all) * 100)}%`).join(', '))
