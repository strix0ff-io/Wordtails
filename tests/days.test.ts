// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, daysBetween, endOfLocalDay, isTimeZone, localDay, localHour, practise, settleStreak, type Streak } from '../shared/days.ts'

const at = (iso: string) => Date.parse(iso)
const S = (p: Partial<Streak> = {}): Streak => ({ count: 0, best: 0, lastDay: null, freezes: 0, ...p })

test('the local day depends on the time zone', () => {
  const t = at('2026-03-10T22:30:00Z')
  assert.equal(localDay(t, 'UTC'), '2026-03-10')
  assert.equal(localDay(t, 'Europe/Moscow'), '2026-03-11')
  assert.equal(localDay(t, 'America/Los_Angeles'), '2026-03-10')
  assert.equal(localDay(t, 'Pacific/Kiritimati'), '2026-03-11')
  assert.equal(localHour(t, 'Europe/Moscow'), 1)
  assert.equal(localHour(at('2026-03-10T00:10:00Z'), 'UTC'), 0)
})

test('end of the local day, also on days with a clock change', () => {
  assert.equal(endOfLocalDay(at('2026-01-05T10:00:00Z'), 'Europe/Moscow'), at('2026-01-05T21:00:00Z'))
  // Berlin, 29 March 2026 lasts 23 hours.
  assert.equal(endOfLocalDay(at('2026-03-29T00:30:00Z'), 'Europe/Berlin'), at('2026-03-29T22:00:00Z'))
  assert.equal(endOfLocalDay(at('2026-10-25T00:30:00Z'), 'Europe/Berlin'), at('2026-10-25T23:00:00Z'))
})

test('day arithmetic crosses months and years', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2028-03-01', -1), '2028-02-29')
  assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2)
})

test('time zone validation', () => {
  assert.ok(isTimeZone('Asia/Tokyo'))
  for (const bad of ['Mars/Base', '', 5, null]) assert.equal(isTimeZone(bad), false)
})

test('two lessons on one local day count once, the next local day extends', () => {
  let r = practise(S(), '2026-05-01')
  assert.deepEqual([r.streak.count, r.extended], [1, true])
  r = practise(r.streak, '2026-05-01')
  assert.deepEqual([r.streak.count, r.extended], [1, false])
  r = practise(r.streak, '2026-05-02')
  assert.deepEqual([r.streak.count, r.extended, r.streak.best], [2, true, 2])
})

test('lessons at 23:50 and 00:10 Moscow time are two days although UTC says one', () => {
  const a = localDay(at('2026-05-01T20:50:00Z'), 'Europe/Moscow')
  const b = localDay(at('2026-05-01T21:10:00Z'), 'Europe/Moscow')
  assert.equal(practise(practise(S(), a).streak, b).streak.count, 2)
})

test('a missed day ends the streak and the next lesson starts a new one', () => {
  const s = S({ count: 5, best: 9, lastDay: '2026-05-01' })
  const settled = settleStreak(s, '2026-05-03')
  assert.deepEqual([settled.streak.count, settled.lostStreak, settled.streak.best], [0, 5, 9])
  assert.equal(practise(s, '2026-05-03').streak.count, 1)
})

test('yesterday is not missed while today is still running', () => {
  const s = S({ count: 5, lastDay: '2026-05-01' })
  assert.equal(settleStreak(s, '2026-05-02').streak.count, 5)
})

test('freezes cover missed days', () => {
  const s = S({ count: 5, lastDay: '2026-05-01', freezes: 2 })
  const one = settleStreak(s, '2026-05-03')
  assert.deepEqual([one.streak.count, one.streak.freezes, one.frozenDays], [5, 1, ['2026-05-02']])
  // Settling twice on the same day takes nothing more.
  assert.deepEqual(settleStreak(one.streak, '2026-05-03').frozenDays, [])
  const two = settleStreak(s, '2026-05-04')
  assert.deepEqual([two.streak.count, two.streak.freezes, two.frozenDays.length], [5, 0, 2])
  assert.equal(practise(s, '2026-05-04').streak.count, 6)
})

test('freezes that cannot save the streak are kept', () => {
  const r = settleStreak(S({ count: 5, lastDay: '2026-05-01', freezes: 1 }), '2026-05-04')
  assert.deepEqual([r.streak.count, r.streak.freezes, r.lostStreak], [0, 1, 5])
})

test('travelling west, where the date repeats, changes nothing', () => {
  const s = S({ count: 5, lastDay: '2026-05-02' })
  const r = practise(s, '2026-05-01')
  assert.deepEqual([r.streak.count, r.extended, r.streak.lastDay], [5, false, '2026-05-02'])
})
