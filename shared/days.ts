// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Calendar days in the user's own time zone, and the streak built on them.

// A formatter is a heavy object outside the JavaScript heap, and finding the end of a day asks for
// the date some twenty times. One per time zone is enough.
const formatters = new Map<string, Intl.DateTimeFormat>()
function formatter(kind: 'day' | 'hour', tz: string): Intl.DateTimeFormat {
  const key = `${kind}:${tz}`
  let f = formatters.get(key)
  if (!f) {
    // "Europe/Berlin" may be written in thousands of ways, and the name comes from outside.
    if (formatters.size >= 400) formatters.clear()
    f = kind === 'day' ? new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }) : new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' })
    formatters.set(key, f)
  }
  return f
}
export const zoneCount = (): number => formatters.size
/** Local date as YYYY-MM-DD. */
export const localDay = (ts: number, tz: string): string => formatter('day', tz).format(ts)
export const localHour = (ts: number, tz: string): number => Number(formatter('hour', tz).format(ts))
export function isTimeZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false
  if (formatters.has(`day:${tz}`)) return true
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true } catch { return false }
}

const serial = (day: string) => Math.round(Date.parse(day + 'T00:00:00Z') / 86_400_000)
export const daysBetween = (from: string, to: string): number => serial(to) - serial(from)
export const addDays = (day: string, n: number): string => new Date((serial(day) + n) * 86_400_000).toISOString().slice(0, 10)

/** First instant after the local day that contains `ts`, correct across daylight-saving changes. */
export function endOfLocalDay(ts: number, tz: string): number {
  const today = localDay(ts, tz)
  let lo = ts
  let hi = ts + 27 * 3_600_000
  while (hi - lo > 1000) {
    const mid = Math.floor((lo + hi) / 2)
    if (localDay(mid, tz) > today) hi = mid; else lo = mid
  }
  return Math.floor(hi / 1000) * 1000
}

export interface Streak {
  count: number
  best: number
  /** Last day that counts towards the streak, practised or frozen. */
  lastDay: string | null
  freezes: number
}
export interface Settled { streak: Streak; frozenDays: string[]; lostStreak: number }

/**
 * Brings the streak up to date with the calendar: missed days use up freezes, and the streak
 * ends when there are not enough of them. Today itself is never counted as missed.
 */
export function settleStreak(s: Streak, today: string): Settled {
  if (!s.lastDay || s.count === 0) return { streak: s, frozenDays: [], lostStreak: 0 }
  const missed = daysBetween(s.lastDay, today) - 1
  if (missed <= 0) return { streak: s, frozenDays: [], lostStreak: 0 }
  if (missed <= s.freezes) {
    const frozenDays = Array.from({ length: missed }, (_, i) => addDays(s.lastDay!, i + 1))
    return { streak: { ...s, freezes: s.freezes - missed, lastDay: addDays(today, -1) }, frozenDays, lostStreak: 0 }
  }
  // Freezes that cannot save the streak are kept.
  return { streak: { ...s, count: 0 }, frozenDays: [], lostStreak: s.count }
}

/** A streak that has just been lost can be won back with a few lessons, if one hurries. */
export interface Repair { streak: number; until: string; lessons: number }
export const REPAIR_LESSONS = 3
/** The streak ended with the day after `lastDay`; the two days after that are the chance. */
export function offerRepair(lost: number, lastDay: string, today: string): Repair | null {
  const until = addDays(lastDay, 3)
  return lost >= 2 && daysBetween(today, until) >= 0 ? { streak: lost, until, lessons: 0 } : null
}
/** Counts a finished lesson towards the repair; call it after `practise`. */
export function repairStreak(r: Repair | null, s: Streak, today: string): { repair: Repair | null; streak: Streak; repaired: boolean } {
  if (!r || daysBetween(today, r.until) < 0) return { repair: null, streak: s, repaired: false }
  const lessons = r.lessons + 1
  if (lessons < REPAIR_LESSONS) return { repair: { ...r, lessons }, streak: s, repaired: false }
  const count = r.streak + s.count
  return { repair: null, streak: { ...s, count, best: Math.max(s.best, count) }, repaired: true }
}

/** Days on which both friends practised, counted back from today; today itself may still be open. */
export function sharedStreak(a: ReadonlySet<string>, b: ReadonlySet<string>, since: string, today: string): number {
  const both = (d: string) => a.has(d) && b.has(d)
  let day = both(today) ? today : addDays(today, -1)
  let n = 0
  while (daysBetween(since, day) >= 0 && both(day)) { n++; day = addDays(day, -1) }
  return n
}

/** Registers a finished lesson. Flying west may repeat a date; that neither adds nor breaks anything. */
export function practise(s: Streak, today: string): { streak: Streak; extended: boolean } {
  const { streak } = settleStreak(s, today)
  if (streak.count > 0 && streak.lastDay && daysBetween(streak.lastDay, today) <= 0) return { streak, extended: false }
  const count = streak.count + 1
  return { streak: { ...streak, count, best: Math.max(streak.best, count), lastDay: today }, extended: true }
}
