// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { baseStrength, isDue, lessonGrade, newMemory, retrievability, review, strength, WEIGHTS, type Evidence } from '../shared/srs.ts'

const DAY = 86_400_000
const T0 = Date.UTC(2026, 0, 10, 12)

const ev = (s: string): Evidence[] => s.split(' ').filter(Boolean).map((x) => {
  const [w, r] = [x[0], x.slice(1)]
  return { weight: w === 'r' ? 'recall' : w === 'c' ? 'choice' : 'guess', ok: r !== '-', clean: r === '+' }
})
const due = { isNew: false, due: true }
const early = { isNew: false, due: false }

test('a first meeting is judged by the share of right answers', () => {
  const fresh = { isNew: true, due: false }
  assert.equal(lessonGrade([], fresh), null)
  assert.equal(lessonGrade(ev('c+ g+'), fresh), 'good')
  assert.equal(lessonGrade(ev('c+ c+ g-'), fresh), 'hard')
  assert.equal(lessonGrade(ev('c+ c-'), fresh), 'again')
})

test('every exercise type weighs what it proves', () => {
  for (const [list, word, grade] of [
    // Written without help: full credit. A typo is forgiven, but the word returns sooner.
    ['r+', due, 'good'], ['c+ r+', due, 'good'], ['r~', due, 'hard'], ['r-', due, 'again'], ['c+ r-', due, 'again'], ['r+ r-', due, 'hard'],
    // One slip in the pairs next to a word written correctly: recalled with effort, not forgotten.
    ['r+ g-', due, 'hard'], ['r+ g-', early, 'hard'],
    // Chosen among four: partial credit.
    ['c+', due, 'hard'], ['c-', due, 'again'], ['c+ c+ g+', due, 'hard'],
    // Quick rounds and pairs never move a word that is not due.
    ['g+ g+ g+', early, null], ['g- g-', early, null], ['g+ g+', due, 'hard'], ['g+', due, null], ['g- g-', due, 'again'], ['g+ g-', due, null],
  ] as const) assert.equal(lessonGrade(ev(list), word), grade, `${list} ${word.due ? 'due' : 'early'}`)
  assert.equal(WEIGHTS.trueFalse, 'guess')
  assert.equal(WEIGHTS.speed, 'guess')
  assert.equal(WEIGHTS.match, 'guess')
  assert.equal(WEIGHTS.typeTerm, 'recall')
})

test('right answers on time keep the known rhythm: 1, 7, 32 and 118 days', () => {
  let m = review(newMemory(), 'good', T0)
  const gaps = [Math.round((m.due! - T0) / DAY)]
  for (let i = 0; i < 3; i++) { const at = m.due!; m = review(m, 'good', at); gaps.push(Math.round((m.due! - at) / DAY)) }
  assert.deepEqual(gaps, [1, 7, 32, 118])
})

test('a new word returns the next day whatever happened', () => {
  for (const g of ['again', 'hard', 'good'] as const) {
    const m = review(newMemory(), g, T0)
    assert.equal(m.due, T0 + DAY)
    assert.equal(baseStrength(m), 1)
  }
})

test('intervals grow when the word is remembered', () => {
  let m = review(newMemory(), 'good', T0)
  const gaps: number[] = []
  for (let i = 0; i < 5; i++) {
    const at = m.due!
    m = review(m, 'good', at)
    gaps.push(Math.round((m.due! - at) / DAY))
  }
  for (let i = 1; i < gaps.length; i++) assert.ok(gaps[i]! > gaps[i - 1]!, gaps.join())
  assert.ok(gaps[0]! >= 2)
  assert.equal(baseStrength(m), 5)
})

test('forgetting brings the word back tomorrow and weakens it', () => {
  let m = review(newMemory(), 'good', T0)
  for (let i = 0; i < 3; i++) m = review(m, 'good', m.due!)
  const before = m.stability
  const at = m.due!
  m = review(m, 'again', at)
  assert.ok(m.stability < before)
  assert.equal(m.lapses, 1)
  assert.equal(m.due! - at, DAY)
})

test('hard grows slower than good', () => {
  const a = review(newMemory(), 'good', T0)
  assert.ok(review(a, 'hard', a.due!).stability < review(a, 'good', a.due!).stability)
})

test('cramming on the same day does not inflate the interval, failing still counts', () => {
  const a = review(newMemory(), 'good', T0)
  assert.deepEqual(review(a, 'good', T0 + 3600_000), a)
  assert.ok(review(a, 'again', T0 + 3600_000).stability < a.stability)
})

test('practising an hour earlier than yesterday still counts as a day', () => {
  const a = review(newMemory(), 'good', T0)
  const early = review(a, 'good', T0 + 23 * 3600_000)
  const exact = review(a, 'good', T0 + DAY)
  assert.equal(early.stability, exact.stability)
})

test('recall probability falls and strength fades when overdue', () => {
  let m = review(newMemory(), 'good', T0)
  m = review(m, 'good', m.due!)
  m = review(m, 'good', m.due!)
  const at = m.lastReview!
  assert.ok(retrievability(m, at) > 0.99)
  assert.ok(retrievability(m, at + 200 * DAY) < retrievability(m, at + 20 * DAY))
  assert.equal(strength(m, at), baseStrength(m))
  assert.equal(strength(m, at + 1000 * DAY), baseStrength(m) - 1)
})

test('due words', () => {
  const m = review(newMemory(), 'good', T0)
  assert.equal(isDue(m, T0 + 3600_000), false)
  assert.equal(isDue(m, T0 + DAY), true)
  assert.equal(isDue(newMemory(), T0), false)
})
