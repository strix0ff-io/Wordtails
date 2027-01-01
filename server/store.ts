// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { randomBytes, randomUUID } from 'node:crypto'
import type { AddResult, AppState, Award, CourseDetail, CourseSummary, DayMark, LessonResult, Lookup, Mistake, NewWord, Notice, Friend, Phrase, SeenScene, StubbornWord, WordView } from '../shared/api.ts'
import { addDays, daysBetween, endOfLocalDay, isTimeZone, localDay, localHour, offerRepair, practise, repairStreak, settleStreak, sharedStreak, type Repair, type Streak } from '../shared/days.ts'
import {
  ACHIEVEMENTS, achievementReward, advanceQuests, BET_DAY_MAX, BET_LESSON_MAX, BET_LOSS, BETS, CHEST_BUTTONS, DAILY_GOALS, dailyQuests, emptyStats, FREEZE_PRICE, GOAL_BUTTONS, ITEMS,
  lessonKindOfNode, lessonXp, MAX_FREEZES, NEXT_CHEST_BUTTONS, nextKind, nodeKind, onSale, OUTFITS, priceOf, sumXp, tierReached, unitOf, UNIT_NODES, WELCOME_BUTTONS, type PathLog, type Quest, type QuestEvent, type Stats,
} from '../shared/economy.ts'
import type { Hints } from '../shared/check.ts'
import { grade } from '../shared/grade.ts'
import { isLang, type Lang } from '../shared/i18n/index.ts'
import { isLanguage } from '../shared/languages.ts'
import { conceptRow, teachingOf } from '../shared/fallback.ts'
import '../shared/locales/index.ts'
import { buildLesson, buildTrial, findGap, makeExercise, possibleScenarios, seeded, selectWords, stripLead, STUBBORN, type Candidate } from '../shared/lesson.ts'
import { NEEDS_READING } from '../shared/reading.ts'
import { alreadyKnown, baseStrength, isDue, lessonGrade, retrievability, review, strength, WEIGHTS, type Evidence, type Memory } from '../shared/srs.ts'
import { repairLetters } from '../shared/lookalikes.ts'
import { normalize, splitTranslations } from '../shared/text.ts'
import { milestoneOf, nextScene } from '../shared/story/index.ts'
import { THEME_IDS } from '../shared/themes.ts'
import { SCENARIOS, type Answer, type Bet, type Exercise, type Lesson, type LessonKind, type NodeKind, type Outfits, type Scenario, type Slot, type Who, type WordNote, type WordSource } from '../shared/types.ts'
import { isDoubtful, isName, isPlain, isSmall, smallFirst, withCapital, type Written } from './capitals.ts'
import { log } from './config.ts'
import { tx, type Db } from './db.ts'
import { Fit } from './fit.ts'
import type { Lexicon } from './lexicon.ts'
import type { Finder, Health } from './lookup.ts'
import type { Speech } from './tts.ts'

/** The answer, or null when it takes longer. It is not broken off, so that it can be kept for the next time. */
const within = <T>(ms: number, answer: Promise<T>): Promise<T | null> => {
  let timer: NodeJS.Timeout
  return Promise.race([answer, new Promise<null>((go) => { timer = setTimeout(() => go(null), ms) })]).finally(() => clearTimeout(timer))
}

export class AppError extends Error {
  code: string
  status: number
  constructor(code: string, status = 400) { super(code); this.code = code; this.status = status }
}

export interface UserRow {
  id: number; name: string; lang: Lang; tz: string; created_at: number; onboarded: number; goal: number; theme: 'auto' | 'light' | 'dark'
  sound: number; listening: number; reminder: number; reminder_hour: number; last_reminder: string | null; chat_ok: number; course_id: number | null
  streak: number; best_streak: number; last_day: string | null; freezes: number; buttons: number; xp: number
  stats: string; owned: string; outfits: string; notice: string | null; repair: string | null; seen_day: string | null; goal_asked: number; scenes: string
}
export interface CourseRow { id: number; user_id: number; lang: string; base: Lang; created_at: number; path_pos: number; xp: number; path_log: string }
export interface WordRow {
  id: number; course_id: number; term: string; norm: string; translations: string; alts: string; example: string; example_tr: string; example_src: string; reading: string; enriched: number; next_up: number; note: string; snoozed_until: number; mistakes: string; created_at: number
  stability: number; difficulty: number; reps: number; lapses: number; last_review: number | null; due: number | null
  unit: number | null; seen: number; right_count: number; learned: number; forgotten: number
}
interface DayRow { user_id: number; day: string; xp: number; lessons: number; frozen: number; quests: string | null; goal_paid: number; answers: number; right_answers: number; idle: number; haggle: number; chests: number; voiced: number; grown: number }

const memoryOf = (w: WordRow): Memory => ({ stability: w.stability, difficulty: w.difficulty, reps: w.reps, lapses: w.lapses, lastReview: w.last_review, due: w.due })
const streakOf = (u: UserRow): Streak => ({ count: u.streak, best: u.best_streak, lastDay: u.last_day, freezes: u.freezes })
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0 }
/** One line of at most `n` characters. Control characters go, and no emoji is cut in half. */
function cut(s: unknown, n: number): string {
  if (typeof s !== 'string') return ''
  let out = s.replace(/[\s\p{Cc}]+/gu, ' ').trim().slice(0, n)
  // A sign like U+FDFA counts as the eighteen letters it stands for.
  const letters = out.normalize('NFKC').length
  if (letters > out.length * 2 + 40) out = out.slice(0, Math.floor((out.length * n) / letters))
  return out.toWellFormed().replace(/\uFFFD$/, '').trimEnd()
}

const mistakesOf = (w: { mistakes: string }) => (JSON.parse(w.mistakes) as Mistake[]).filter((x) => typeof x.given === 'string')
const strings = (json: string) => JSON.parse(json) as string[]
/** A word without a translation may turn out to be one of the learner's own language. */
const repairBare = (term: string, c: { lang: string; base: string }) => { const own = repairLetters(term, c.lang); return own === term ? repairLetters(term, c.base) : own }

/** New words from the last days get half of the places in a lesson. */
const RECENT = 3 * 86_400_000
const SOURCE = /^tatoeba:\d+(:[\p{L}\p{N}_.-]{1,40})?$/u

/** Far more than anybody learns, and little enough that nobody can fill the disk. */
export const MAX_WORDS = 5000
/** Letters in all translations of a word together: a dozen of them with explanations. */
const MAX_MEANINGS = 600
/** New recordings a person may cause per day. Longer lists get their sound over several days. */
export const VOICE_PER_DAY = 400
/** Translations looked up for lists and messages. Whoever needs more can still write them. */
export const TRANSLATIONS_PER_DAY = 1000
const SHARE_DAYS = 14

/** A deleted course can be brought back for this long. */
const KEEP_DELETED = 30 * 86_400_000
/** The newest copies win when somebody deletes a lot. */
const MAX_DELETED = 10
const MAX_DELETED_WORDS = 2 * MAX_WORDS
/** A phone holds one unfinished lesson, perhaps two; nobody has this many. */
const MAX_OPEN_LESSONS = 20
/** Results are kept to answer a repeated request, and only the latest can still be asked for. */
const MAX_DONE_LESSONS = 300
/** Unfinished lessons wait this long for a phone that was offline. */
const KEEP_LESSONS = 30 * 86_400_000
interface DeletedRow { id: number; user_id: number; lang: string; words: number; deleted_at: number; data: string }

/** Takes over only what an answer may consist of, each part in its own type. Null when there is none. */
function readResponse(raw: unknown): Answer['response'] | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const bet = r.bet === 'sure' || r.bet === 'unsure' ? { bet: r.bet as Bet } : {}
  const whole = (list: unknown[]) => list.map((x) => (Number.isSafeInteger(x) ? x as number : -1))
  if (r.skipped) return { skipped: true }
  if (r.seen) return { seen: true }
  if (Number.isSafeInteger(r.choice)) return { choice: r.choice as number, ...bet }
  if (typeof r.text === 'string') {
    const text = r.text.slice(0, 300)
    return Number.isSafeInteger(r.index) ? { index: r.index as number, text, ...bet } : { text, ...(r.appeal === true ? { appeal: true } : {}), ...(r.typed === true ? { typed: true } : {}), ...bet }
  }
  if (typeof r.bool === 'boolean') return { bool: r.bool }
  if (Array.isArray(r.missed)) return { missed: whole(r.missed) }
  if (Array.isArray(r.picks)) return { picks: whole(r.picks) }
  return { gaveUp: true }
}
function readAnswers(input: unknown[]): Answer[] {
  return input.flatMap((x) => {
    const a = (x ?? {}) as Partial<Answer>
    const response = readResponse(a.response)
    return typeof a.id === 'string' && response ? [{ id: a.id, response, attempt: 1 }] : []
  })
}

/** The text somebody gave or picked, when there is one. */
function wrongAnswer(ex: Exercise, r: Answer['response']): string {
  if ('text' in r) return cut(r.text, 60)
  if ('choice' in r && 'options' in ex && r.choice !== ex.correct) return ex.options[r.choice] ?? ''
  return ''
}

/** Throws when nothing was found only because a service did not answer. */
export type Suggester = (q: string, from: string, to: string) => Promise<string[]>

/** Every method takes the id of the authenticated user, and every query is limited to that user's rows. */
export class Store {
  db: Db
  speech: Speech
  suggester: Suggester
  now: () => number
  lexicon: Lexicon | null
  finder: Finder | null
  botName: string | null = null
  /** Where the bot notes whether Telegram answers. */
  health: Health | null = null
  /** Somebody with a chat chose another language. */
  onLang: ((userId: number, lang: Lang) => void) | null = null
  /** How long a list waits for its translations, in milliseconds. The phone gives up after 25 seconds. */
  patience = 12_000
  /** How long one word waits for the news how it is written. */
  moment = 1200

  constructor(db: Db, speech: Speech, suggester: Suggester, now: () => number = Date.now, lexicon: Lexicon | null = null, finder: Finder | null = null) {
    this.lexicon = lexicon
    this.finder = finder
    this.db = db
    this.speech = speech
    this.suggester = suggester
    this.now = now
  }

  // ---------------------------------------------------------------- users

  ensureUser(id: number, name: string, lang: Lang, tz?: string): UserRow {
    // Signs that turn the direction of writing would turn the sentence around the name as well.
    name = cut(name.replace(/[\u202A-\u202E\u2066-\u2069]/g, ''), 64)
    this.db.prepare('INSERT INTO users (id, name, lang, tz, created_at, stats) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name WHERE name <> excluded.name')
      .run(id, name, lang, isTimeZone(tz) ? tz : 'UTC', this.now(), JSON.stringify(emptyStats()))
    if (isTimeZone(tz)) this.db.prepare('UPDATE users SET tz = ? WHERE id = ? AND tz <> ?').run(tz, id, tz)
    return this.user(id)
  }
  user(id: number): UserRow {
    const u = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRow | undefined
    if (!u) throw new AppError('no-user', 404)
    return u
  }
  findUser(id: number): UserRow | undefined { return this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRow | undefined }
  /** Everything a user has goes with the row, deleted courses included. */
  removeUser(id: number) { this.db.prepare('DELETE FROM users WHERE id = ?').run(id) }
  setChatOk(id: number, ok: boolean) { this.db.prepare('UPDATE users SET chat_ok = ? WHERE id = ?').run(ok ? 1 : 0, id) }
  setReminder(id: number, on: boolean) { this.db.prepare('UPDATE users SET reminder = ? WHERE id = ?').run(on ? 1 : 0, id) }

  updateSettings(userId: number, s: Record<string, unknown>): void {
    const set = (col: string, v: string | number) => this.db.prepare(`UPDATE users SET ${col} = ? WHERE id = ?`).run(v, userId)
    if (isLang(s.lang)) {
      const u = this.user(userId)
      set('lang', s.lang)
      if (u.lang !== s.lang && u.chat_ok) this.onLang?.(userId, s.lang)
    }
    if (s.theme === 'auto' || s.theme === 'light' || s.theme === 'dark') set('theme', s.theme)
    if ((DAILY_GOALS as readonly unknown[]).includes(s.goal)) { set('goal', s.goal as number); set('goal_asked', 1) }
    for (const k of ['sound', 'listening', 'reminder'] as const) if (typeof s[k] === 'boolean') set(k, s[k] ? 1 : 0)
    if (Number.isInteger(s.reminderHour) && (s.reminderHour as number) >= 6 && (s.reminderHour as number) <= 23) set('reminder_hour', s.reminderHour as number)
    if (s.chatOk === true) set('chat_ok', 1)
    if (s.onboarded === true && !this.user(userId).onboarded) {
      this.db.prepare('UPDATE users SET onboarded = 1, buttons = buttons + ? WHERE id = ?').run(WELCOME_BUTTONS, userId)
    }
  }
  dismissNotice(userId: number) { this.db.prepare('UPDATE users SET notice = NULL WHERE id = ?').run(userId) }

  // ---------------------------------------------------------------- days

  private day(userId: number, day: string): DayRow {
    this.db.prepare('INSERT OR IGNORE INTO days (user_id, day) VALUES (?, ?)').run(userId, day)
    return this.db.prepare('SELECT * FROM days WHERE user_id = ? AND day = ?').get(userId, day) as unknown as DayRow
  }

  private saveStreak(userId: number, s: Streak, frozenDays: string[], notice: Notice | null) {
    this.db.prepare('UPDATE users SET streak = ?, best_streak = ?, last_day = ?, freezes = ? WHERE id = ?').run(s.count, s.best, s.lastDay, s.freezes, userId)
    for (const d of frozenDays) {
      this.day(userId, d)
      this.db.prepare('UPDATE days SET frozen = 1 WHERE user_id = ? AND day = ?').run(userId, d)
    }
    if (notice) this.db.prepare('UPDATE users SET notice = ? WHERE id = ?').run(JSON.stringify(notice), userId)
  }

  /** Brings streak and quests up to the current local day. Runs before anything else in a request. */
  private openDay(userId: number): { user: UserRow; today: DayRow } {
    const u = this.user(userId)
    const day = localDay(this.now(), u.tz)
    const settled = settleStreak(streakOf(u), day)
    if (settled.frozenDays.length || settled.lostStreak) {
      this.saveStreak(userId, settled.streak, settled.frozenDays,
        settled.lostStreak > 1 ? { kind: 'lost', streak: settled.lostStreak, ...this.comeback(u) } : settled.frozenDays.length ? { kind: 'freeze', days: settled.frozenDays.length } : null)
      if (settled.lostStreak) {
        const repair = offerRepair(settled.lostStreak, u.last_day!, day)
        this.db.prepare('UPDATE users SET repair = ? WHERE id = ?').run(repair && JSON.stringify(repair), userId)
      }
    }
    if (u.seen_day !== day) {
      const away = u.seen_day ? daysBetween(u.seen_day, day) : 0
      const back = this.comeback(u)
      if (away >= 4 && back.known > 0 && settled.lostStreak <= 1 && !settled.frozenDays.length) this.db.prepare('UPDATE users SET notice = ? WHERE id = ?').run(JSON.stringify({ kind: 'back', days: away, ...back } satisfies Notice), userId)
      this.db.prepare('UPDATE users SET seen_day = ? WHERE id = ?').run(day, userId)
    }
    let today = this.day(userId, day)
    if (!today.quests && u.course_id) {
      const course = this.courseRow(userId, u.course_id)
      const words = this.candidates(u, course)
      if (words.length) {
        const known = words.filter((w) => w.strength > 0)
        const quests = dailyQuests({
          due: known.filter((w) => w.due).length, stock: words.length - known.length, known: known.length,
          strong: known.filter((w) => w.strength >= 1).length, audio: !!u.listening && this.speech.supports(course.lang), goal: u.goal, firstDay: known.length === 0,
        }, seeded(hash(`${userId}:${day}`)))
        this.db.prepare('UPDATE days SET quests = ? WHERE user_id = ? AND day = ?').run(JSON.stringify(quests), userId, day)
        today = this.day(userId, day)
      }
    }
    return { user: this.user(userId), today }
  }

  /** How much of the open course is still there after a pause. */
  private comeback(u: UserRow): { known: number; due: number } {
    const row = u.course_id ? this.db.prepare('SELECT COUNT(*) AS known, COALESCE(SUM(due < ?), 0) AS due FROM words WHERE course_id = ? AND last_review IS NOT NULL AND snoozed_until <= ?').get(endOfLocalDay(this.now(), u.tz), u.course_id, this.now()) as { known: number; due: number } : null
    return { known: row?.known ?? 0, due: row?.due ?? 0 }
  }

  // ---------------------------------------------------------------- courses

  private courseRow(userId: number, courseId: unknown): CourseRow {
    const c = Number.isInteger(courseId)
      ? (this.db.prepare('SELECT * FROM courses WHERE id = ? AND user_id = ?').get(courseId as number, userId) as unknown as CourseRow | undefined)
      : undefined
    if (!c) throw new AppError('no-course', 404)
    return c
  }
  courseRows(userId: number): CourseRow[] {
    return this.db.prepare('SELECT * FROM courses WHERE user_id = ? ORDER BY created_at, id').all(userId) as unknown as CourseRow[]
  }
  createCourse(userId: number, lang: unknown, base: unknown): number {
    if (!isLanguage(lang)) throw new AppError('bad-language')
    if (!isLang(base) || base === lang) throw new AppError('bad-base')
    return tx(this.db, () => {
      const old = this.db.prepare('SELECT id FROM courses WHERE user_id = ? AND lang = ?').get(userId, lang) as { id: number } | undefined
      const id = old?.id ?? this.newId('courses')
      if (!old) this.db.prepare('INSERT INTO courses (id, user_id, lang, base, created_at) VALUES (?, ?, ?, ?, ?)').run(id, userId, lang, base, this.now())
      this.db.prepare('UPDATE users SET course_id = ? WHERE id = ?').run(id, userId)
      return id
    })
  }
  /**
   * A number nobody has had before. SQLite would give the one of a deleted row to the next, and
   * open lessons, cards in the chat and deleted courses would suddenly mean something else.
   */
  private newId(table: 'courses' | 'words'): number {
    return (this.db.prepare(`UPDATE ids SET last = MAX(last, (SELECT COALESCE(MAX(id), 0) FROM ${table})) + 1 WHERE name = ? RETURNING last`).get(table) as { last: number }).last
  }
  selectCourse(userId: number, courseId: unknown) {
    const c = this.courseRow(userId, courseId)
    this.db.prepare('UPDATE users SET course_id = ? WHERE id = ?').run(c.id, userId)
  }
  /** The course leaves every list at once, but its contents are kept for a month. */
  deleteCourse(userId: number, courseId: unknown) {
    const c = this.courseRow(userId, courseId)
    tx(this.db, () => {
      const words = this.rows(c.id)
      this.db.prepare('INSERT OR REPLACE INTO deleted_courses (id, user_id, lang, words, deleted_at, data) VALUES (?, ?, ?, ?, ?, ?)')
        .run(c.id, userId, c.lang, words.length, this.now(), JSON.stringify({ course: c, words }))
      this.trimDeleted()
      this.db.prepare('DELETE FROM courses WHERE id = ? AND user_id = ?').run(c.id, userId)
      const next = this.db.prepare('SELECT id FROM courses WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 1').get(userId) as { id: number } | undefined
      this.db.prepare('UPDATE users SET course_id = ? WHERE id = ? AND course_id = ?').run(next?.id ?? null, userId, c.id)
    })
  }
  private deletedRows(userId: number): DeletedRow[] {
    return this.db.prepare('SELECT * FROM deleted_courses WHERE user_id = ? AND deleted_at > ? ORDER BY deleted_at DESC').all(userId, this.now() - KEEP_DELETED) as unknown as DeletedRow[]
  }
  /** Brings a deleted course back; when the language was started anew meanwhile, the two become one. */
  restoreCourse(userId: number, id: unknown) {
    const row = this.deletedRows(userId).find((r) => r.id === id)
    if (!row) throw new AppError('no-course', 404)
    const { course, words } = JSON.parse(row.data) as { course: CourseRow; words: WordRow[] }
    tx(this.db, () => {
      let room = MAX_WORDS - this.wordCount(userId)
      const now = this.db.prepare('SELECT * FROM courses WHERE user_id = ? AND lang = ?').get(userId, course.lang) as unknown as CourseRow | undefined
      if (now) this.db.prepare('UPDATE courses SET path_pos = MAX(path_pos, ?), xp = xp + ? WHERE id = ?').run(course.path_pos, course.xp, now.id)
      else this.insert('courses', { ...course, id: this.free('courses', course.id) })
      const target = now?.id ?? (this.db.prepare('SELECT id FROM courses WHERE user_id = ? AND lang = ?').get(userId, course.lang) as { id: number }).id
      for (const w of words) {
        const twin = this.db.prepare('SELECT * FROM words WHERE course_id = ? AND norm = ?').get(target, w.norm) as unknown as WordRow | undefined
        if (!twin) { if (room-- <= 0) throw new AppError('too-many-words', 409); this.insert('words', { ...w, id: this.free('words', w.id), course_id: target }); continue }
        const all = JSON.stringify(this.cleanTranslations([...strings(twin.translations), ...strings(w.translations)], course.base))
        if (w.reps > twin.reps) {
          this.db.prepare('DELETE FROM words WHERE id = ?').run(twin.id)
          this.insert('words', { ...w, id: this.free('words', w.id), course_id: target, translations: all })
        } else this.db.prepare('UPDATE words SET translations = ? WHERE id = ?').run(all, twin.id)
      }
      this.db.prepare('DELETE FROM deleted_courses WHERE id = ?').run(row.id)
      this.db.prepare('UPDATE users SET course_id = ? WHERE id = ?').run(target, userId)
    })
  }
  /** Copies without words go first: they hold nothing that could be missed. */
  private trimDeleted(): void {
    this.db.prepare(`DELETE FROM deleted_courses WHERE id IN (SELECT id FROM (SELECT id, ROW_NUMBER() OVER w AS n, SUM(words) OVER w AS total
      FROM deleted_courses WINDOW w AS (PARTITION BY user_id ORDER BY words = 0, deleted_at DESC, id DESC)) WHERE n > 1 AND (n > ? OR total > ?))`).run(MAX_DELETED, MAX_DELETED_WORDS)
  }
  purgeDeleted(): void { this.db.prepare('DELETE FROM deleted_courses WHERE deleted_at <= ?').run(this.now() - KEEP_DELETED) }
  private insert(table: 'courses' | 'words', row: object) {
    // A row saved by an older release may lack new columns; their defaults fill in.
    const known = new Set((this.db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name))
    const entries = Object.entries(row).filter(([k, v]) => known.has(k) && v !== undefined) as [string, string | number | null][]
    this.db.prepare(`INSERT INTO ${table} (${entries.map(([k]) => k).join(', ')}) VALUES (${entries.map(() => '?').join(', ')})`).run(...entries.map(([, v]) => v))
  }
  /** The old id when nobody has taken it meanwhile. */
  private free(table: 'courses' | 'words', id: number): number {
    return this.db.prepare(`SELECT 1 FROM ${table} WHERE id = ?`).get(id) ? this.newId(table) : id
  }

  // ---------------------------------------------------------------- words

  private rows(courseId: number): WordRow[] {
    return this.db.prepare('SELECT * FROM words WHERE course_id = ? ORDER BY id').all(courseId) as unknown as WordRow[]
  }
  private candidates(u: UserRow, c: CourseRow): Candidate[] {
    const now = this.now()
    const end = endOfLocalDay(now, u.tz)
    const unit = unitOf(c.path_pos)
    return this.rows(c.id).map((w) => {
      const m = memoryOf(w)
      return {
        id: w.id, term: w.term, translations: strings(w.translations), alts: strings(w.alts), example: w.example, exampleTr: w.example_tr, reading: w.reading, strength: strength(m, now),
        audio: this.speech.ready(c.lang, w.term), due: isDue(m, end - 1), recall: retrievability(m, now), createdAt: w.created_at, inUnit: w.unit === unit, recent: w.created_at > now - RECENT, nextUp: !!w.next_up,
        note: w.note, missed: mistakesOf(w).reduce((n, x) => n + x.n, 0), snoozed: w.snoozed_until > now, confused: mistakesOf(w).map((x) => normalize(x.given, x.type === 'chooseTr' || x.type === 'typeTr' ? c.base : c.lang)), stubborn: w.lapses >= STUBBORN && baseStrength(m) <= 2,
      }
    })
  }
  words(userId: number, courseId: unknown): WordView[] {
    const u = this.user(userId)
    const c = this.courseRow(userId, courseId)
    const now = this.now()
    const end = endOfLocalDay(now, u.tz)
    return this.rows(c.id).map((w) => {
      const m = memoryOf(w)
      return {
        id: w.id, term: w.term, translations: strings(w.translations), alts: strings(w.alts), example: w.example, exampleTr: w.example_tr, exampleSrc: w.example_src, reading: w.reading, nextUp: !!w.next_up, note: w.note, snoozedUntil: w.snoozed_until > now ? w.snoozed_until : null, mistakes: mistakesOf(w), strength: strength(m, now), due: w.due, isDue: isDue(m, end - 1),
        reps: w.reps, lapses: w.lapses, seen: w.seen, right: w.right_count, createdAt: w.created_at, audio: this.speech.supports(c.lang),
      }
    })
  }

  /** `calm`: nobody waits at a phone, so that there is time to look up a whole shared list. */
  async addWords(userId: number, courseId: unknown, input: unknown, calm = false): Promise<AddResult> {
    const c = this.courseRow(userId, courseId)
    if (!Array.isArray(input) || !input.length || input.length > 500) throw new AppError('bad-words')
    await this.lexicon?.prepare(c.lang, c.base)
    const items = input.map((raw) => {
      const x = (raw ?? {}) as Partial<NewWord>
      const translations = this.cleanTranslations(x.translations, c.base)
      const term = cut(x.term, 100)
      return { term: translations.length ? repairLetters(term, c.lang) : repairBare(term, c), translations, cased: x.cased === true, ...this.extras(x) }
    }).filter((x) => x.term)
    if (!items.length) throw new AppError('need-term')

    // Bare words from a pasted list get a translation from the suggestion service.
    const bare = items.filter((x) => !x.translations.length).slice(0, calm ? 200 : 60)
    const known = (term: string) => !!this.db.prepare('SELECT 1 FROM words WHERE course_id = ? AND norm = ?').get(c.id, normalize(term, c.lang))
    let next = 0
    const until = performance.now() + this.patience * (calm ? 5 : 1)
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (next < bare.length && performance.now() < until) {
        const item = bare[next++]!
        if (known(item.term)) continue
        if (this.fit.own(item.term, c.lang, c.base)) {
          // "заяц" in a list of English words: the list asks for the English one.
          const word = (await this.suggest(userId, item.term, c.base, c.lang).catch(() => []))[0]
          if (word) { item.translations = [await this.lower(userId, item.term, c.base, c.lang, [word])]; item.term = word }
        } else item.translations = this.cleanTranslations((await this.suggest(userId, item.term, c.lang, c.base).catch(() => [])).slice(0, 1), c.base)
      }
    }))

    // Capitals of a phone. One word is saved at once, a list has the time that is left.
    const doubtful = items.filter((x) => !x.cased && x.translations.length && isDoubtful(x.term, c.lang) && !known(x.term))
    const end = items.length > 1 ? until : performance.now() + this.moment
    next = 0
    let silent = 0
    await Promise.all(Array.from({ length: 4 }, async () => {
      // A service that does not answer is left alone.
      while (next < doubtful.length && performance.now() < end && silent < 4) {
        const x = doubtful[next++]!
        const small = await within(end - performance.now(), this.writtenSmall(userId, x.term, c.lang, c.base, x.translations)).catch(() => { silent++; return null })
        if (small) x.term = smallFirst(x.term, c.lang)
      }
    }))
    for (const x of items) if (!x.cased && x.translations.length) x.term = this.capital(x.term, c.lang, c.base)

    return tx(this.db, () => {
      this.courseRow(userId, c.id) // it may have been deleted during the lookup
      this.openDay(userId)
      const at = this.now()
      let room = MAX_WORDS - this.wordCount(userId)
      let merged = 0
      const failed: NewWord[] = []
      const spoken: string[] = []
      const ids: number[] = []
      const terms: string[] = []
      for (const x of items) {
        const norm = normalize(x.term, c.lang)
        const old = this.db.prepare('SELECT * FROM words WHERE course_id = ? AND norm = ?').get(c.id, norm) as unknown as WordRow | undefined
        if (old) {
          const all = this.cleanTranslations([...strings(old.translations), ...x.translations], c.base)
          this.db.prepare('UPDATE words SET translations = ?, reading = ? WHERE id = ?').run(JSON.stringify(all), old.reading || x.reading, old.id)
          if (!old.example && x.example) this.db.prepare('UPDATE words SET example = ?, example_tr = ?, example_src = ? WHERE id = ?').run(x.example, x.exampleTr, x.exampleSrc, old.id)
          merged++
        } else if (!x.translations.length) failed.push(x)
        else {
          if (room-- <= 0) throw new AppError('too-many-words', 409)
          const id = this.newId('words')
          this.db.prepare('INSERT INTO words (id, course_id, term, norm, translations, example, example_tr, example_src, reading, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            .run(id, c.id, x.term, norm, JSON.stringify(x.translations), x.example, x.exampleTr, x.exampleSrc, x.reading, at)
          ids.push(id)
          terms.push(x.term)
          spoken.push(x.term)
        }
      }
      const added = ids.length
      this.speech.prefetch(c.lang, this.voiceable(userId, c.lang, spoken))
      this.openDay(userId)
      const finishedQuests = added ? this.questEvent(userId, { add: added }).finished : []
      const awards = this.checkAwards(userId)
      const next = added ? selectWords(this.candidates(this.user(userId), this.courseRow(userId, c.id)), 'learn').words : []
      if (added) this.enrichSoon()
      return { added, merged, failed, soon: next.some((w) => ids.includes(w.id)), batch: at, ids, terms, finishedQuests, awards, state: this.state(userId) }
    })
  }
  private asked = new Map<number, { n: number; until: number }>()
  /**
   * A translation somebody needs. The services are shared by everybody and may shut the door when
   * one person asks without end. Throws like a service that does not answer.
   */
  async suggest(userId: number, q: string, from: string, to: string): Promise<string[]> {
    if (!this.mayAsk(userId)) throw new Error('too many translations')
    return this.suggester(q, from, to)
  }
  private mayAsk(userId: number): boolean {
    const now = this.now()
    let a = this.asked.get(userId)
    if (!a || a.until < now) {
      if (this.asked.size > 10_000) this.asked.clear()
      this.asked.set(userId, a = { n: 0, until: now + 86_400_000 })
    }
    return ++a.n <= TRANSLATIONS_PER_DAY
  }
  /** Tells the languages apart. Made anew each time because tests swap the word lists. */
  get fit(): Fit { return new Fit(this.lexicon, this.finder?.dictionary ?? null) }
  /** Whether a word typed with a capital is written small. Throws when the service does not answer. */
  private async writtenSmall(userId: number, term: string, lang: string, to: string, translations: string[]): Promise<boolean | null> {
    const w = await this.written(userId, term, lang, to)
    return w && isSmall(w, lang, to, translations)
  }
  private async written(userId: number, term: string, lang: string, to: string): Promise<Written | null> {
    return await this.finder?.written(term, lang, to, () => this.mayAsk(userId)) ?? null
  }
  /** Takes away a capital that does not belong to the word, see capitals.ts. `guess`: without evidence as well. */
  async lower(userId: number, term: string, lang: string, to: string, translations: string[], guess = false): Promise<string> {
    if (!isDoubtful(term, lang)) return term
    const small = await within(this.moment, this.writtenSmall(userId, term, lang, to, translations)).catch(() => null)
    return small ?? guess ? smallFirst(term, lang) : term
  }
  /** Gives "american" its capital. Most words are typed small, so only an answer that is there already counts. */
  capital(term: string, lang: string, to: string): string {
    if (!isPlain(term)) return term
    try {
      const w = this.finder?.keptWritten(term, lang, to)
      return w ? withCapital(term, lang, w) : term
    } catch { return term } // a damaged entry of the cache keeps nobody from saving
  }
  /** The word is known to have a capital wherever it stands: "Monday", "London". */
  async isName(userId: number, word: string, lang: string, to: string): Promise<boolean> {
    if (!isDoubtful(word, lang)) return false
    const w = await within(this.moment, this.written(userId, word, lang, to)).catch(() => null)
    return !!w && isName(w)
  }

  private wordCount(userId: number): number {
    return (this.db.prepare('SELECT COUNT(*) AS n FROM words w JOIN courses c ON c.id = w.course_id WHERE c.user_id = ?').get(userId) as { n: number }).n
  }
  /** Texts that may be recorded today; what is on the disk already costs nothing. */
  private voiceable(userId: number, lang: string, texts: string[]): string[] {
    const missing = texts.filter((x) => this.speech.supports(lang) && !this.speech.ready(lang, x))
    if (!missing.length) return []
    const day = this.day(userId, localDay(this.now(), this.user(userId).tz))
    const list = missing.slice(0, Math.max(0, VOICE_PER_DAY - day.voiced))
    this.db.prepare('UPDATE days SET voiced = voiced + ? WHERE user_id = ? AND day = ?').run(list.length, userId, day.day)
    return list
  }
  private extras(x: Partial<NewWord>) {
    const example = cut(x.example, 300)
    return { example, exampleTr: example ? cut(x.exampleTr, 300) : '', exampleSrc: example && SOURCE.test(String(x.exampleSrc ?? '')) ? String(x.exampleSrc) : '', reading: cut(x.reading, 100) }
  }

  // Words from lists and from the chat arrive bare. An example and a reading are looked up for
  // them in the background, one word at a time, and never replace what the user wrote.
  private enriching = false
  enrichSoon(): void {
    if (this.enriching || !this.finder) return
    this.enriching = true
    // Without a catch one failed read of the disk would end the process.
    const next = (ms: number) => { setTimeout(() => void step().catch((e: unknown) => { this.enriching = false; log('enrich', e instanceof Error ? e.message : String(e)) }), ms).unref() }
    const step = async () => {
      const w = this.db.prepare('SELECT w.*, c.lang, c.base FROM words w JOIN courses c ON c.id = w.course_id WHERE w.enriched = 0 ORDER BY w.last_review IS NULL DESC, w.id DESC LIMIT 1').get() as unknown as (WordRow & { lang: string; base: Lang }) | undefined
      if (!w) { this.enriching = false; return }
      await this.enrich(w).catch(() => undefined)
      next(400)
    }
    next(1500)
  }
  async enrich(w: WordRow & { lang: string; base: Lang }): Promise<void> {
    this.db.prepare('UPDATE words SET enriched = 1 WHERE id = ?').run(w.id)
    await this.lexicon?.prepare(w.lang, w.base)
    const translations = strings(w.translations)
    if (!w.example && this.finder) {
      const known = new Set(translations.map((t) => normalize(t, w.base)))
      // A sentence with another meaning would teach the wrong thing.
      const hit = (await this.finder.examples(w.term, w.lang, w.base, translations, 6)).find((p) => p.meaning && known.has(normalize(p.meaning, w.base)) && findGap(w.term, p.text, w.lang))
      if (hit) this.db.prepare("UPDATE words SET example = ?, example_tr = ?, example_src = ? WHERE id = ? AND example = '' AND term = ?").run(hit.text, hit.tr, SOURCE.test(hit.src) ? hit.src : '', w.id, w.term)
    }
    if (!w.reading && this.finder && NEEDS_READING.includes(w.lang) && !/[(（]/.test(w.term)) {
      const r = (await this.finder.lookup(w.term, w.lang, w.base)).reading
      if (r) this.db.prepare("UPDATE words SET reading = ? WHERE id = ? AND reading = '' AND term = ?").run(r, w.id, w.term)
    }
  }

  private cleanTranslations(list: unknown, lang: string): string[] {
    if (!Array.isArray(list)) return []
    const seen = new Set<string>()
    const out: string[] = []
    let room = MAX_MEANINGS
    for (const t of list.slice(0, 100).flatMap((x) => splitTranslations(repairLetters(cut(x, 200), lang)))) {
      const n = normalize(t, lang)
      if (!n || seen.has(n)) continue
      if ((room -= t.length) < 0 && out.length) break
      seen.add(n)
      out.push(t.slice(0, 120))
    }
    return out.slice(0, 12)
  }

  private wordRow(userId: number, wordId: unknown): WordRow & { lang: string; base: Lang } {
    const w = Number.isInteger(wordId)
      ? this.db.prepare('SELECT w.*, c.lang, c.base FROM words w JOIN courses c ON c.id = w.course_id WHERE w.id = ? AND c.user_id = ?').get(wordId as number, userId)
      : undefined
    if (!w) throw new AppError('no-word', 404)
    return w as unknown as WordRow & { lang: string; base: Lang }
  }
  updateWord(userId: number, wordId: unknown, input: Partial<NewWord>): void {
    const w = this.wordRow(userId, wordId)
    const typed = input.term === undefined ? w.term : cut(input.term, 100)
    // The form sends the word along with every change. One that could not be repaired because its twin is on the list stays editable.
    const term = typed === w.term ? typed : repairLetters(typed, w.lang)
    const translations = input.translations === undefined ? (JSON.parse(w.translations) as string[]) : this.cleanTranslations(input.translations, w.base)
    const same = input.example === undefined || cut(input.example, 300) === w.example
    const extra = same ? { example: w.example, exampleTr: w.example_tr, exampleSrc: w.example_src } : this.extras(input)
    const reading = input.reading === undefined ? w.reading : cut(input.reading, 100)
    if (input.note !== undefined) this.db.prepare('UPDATE words SET note = ? WHERE id = ?').run(cut(input.note, 200), w.id)
    const alts = input.alts === undefined ? strings(w.alts) : this.cleanTranslations(input.alts, w.lang)
    if (!term) throw new AppError('need-term')
    if (!translations.length) throw new AppError('need-translation')
    const norm = normalize(term, w.lang)
    if (this.db.prepare('SELECT 1 FROM words WHERE course_id = ? AND norm = ? AND id <> ?').get(w.course_id, norm, w.id)) throw new AppError('exists', 409)
    this.db.prepare('UPDATE words SET term = ?, norm = ?, translations = ?, alts = ?, example = ?, example_tr = ?, example_src = ?, reading = ? WHERE id = ?')
      .run(term, norm, JSON.stringify(translations), JSON.stringify(alts.filter((a) => normalize(a, w.lang) !== norm)), extra.example, extra.exampleTr, extra.exampleSrc, reading, w.id)
    if (norm !== w.norm) this.speech.prefetch(w.lang, this.voiceable(userId, w.lang, [term]))
  }
  findWord(userId: number, wordId: number): (WordRow & { lang: string; base: Lang }) | null { try { return this.wordRow(userId, wordId) } catch { return null } }
  /** Takes back words that were added together, except those already met in a lesson. */
  undoBatch(userId: number, courseId: unknown, batch: unknown): number {
    const c = this.courseRow(userId, courseId)
    if (!Number.isInteger(batch)) return 0
    return Number(this.db.prepare('DELETE FROM words WHERE course_id = ? AND created_at = ? AND reps = 0').run(c.id, batch as number).changes)
  }
  deleteWords(userId: number, ids: unknown): number {
    if (!Array.isArray(ids) || !ids.length || ids.length > MAX_WORDS) throw new AppError('bad-words')
    // One that is gone already, perhaps from another phone, must not keep the others.
    const there = this.db.prepare('SELECT 1 FROM words WHERE id = ?')
    return tx(this.db, () => [...new Set(ids)].filter((id) => Number.isInteger(id) && there.get(id as number)).map((id) => this.deleteWord(userId, id)).length)
  }
  deleteWord(userId: number, wordId: unknown): void {
    this.db.prepare('DELETE FROM words WHERE id = ?').run(this.wordRow(userId, wordId).id)
  }
  /** Sound is served only for the user's own words, so the proxy cannot be used for anything else. */
  async wordAudio(userId: number, wordId: unknown): Promise<string | null> {
    const w = this.wordRow(userId, wordId)
    if (!this.speech.ready(w.lang, w.term) && !this.voiceable(userId, w.lang, [w.term]).length) return null
    return this.speech.get(w.lang, w.term)
  }
  async lookup(userId: number, courseId: unknown, q: unknown): Promise<Lookup> {
    const c = this.courseRow(userId, courseId)
    await this.lexicon?.prepare(c.lang, c.base)
    const text = repairBare(cut(q, 100), c)
    const old = this.db.prepare('SELECT id, term, translations FROM words WHERE course_id = ? AND norm = ?').get(c.id, normalize(text, c.lang)) as { id: number; term: string; translations: string } | undefined
    const found = this.finder ? await this.finder.lookup(text, c.lang, c.base) : { suggestions: await this.suggester(text, c.lang, c.base), spelling: null, reading: null, own: null, failed: false }
    return { ...found, ...(found.own?.length ? { asked: await this.lower(userId, text, c.base, c.lang, found.own) } : {}), existing: old ? { id: old.id, term: old.term, translations: strings(old.translations) } : null }
  }
  /** Called when the app is opened or the course changes: the next word will be one of this course. */
  warmUp(userId: number): void {
    const u = this.user(userId)
    if (u.course_id) { const c = this.courseRow(userId, u.course_id); this.finder?.prepare(c.lang, c.base) }
  }
  /** Sentences from the disk, within a moment. The article asks a service and comes separately. */
  async phrases(userId: number, courseId: unknown, q: unknown): Promise<{ phrases: Phrase[] }> {
    const c = this.courseRow(userId, courseId)
    await this.lexicon?.prepare(c.lang, c.base)
    const text = repairBare(cut(q, 100), c)
    return { phrases: this.finder && text ? await this.finder.examples(text, c.lang, c.base) : [] }
  }
  async article(userId: number, courseId: unknown, q: unknown): Promise<{ article: string | null }> {
    const c = this.courseRow(userId, courseId)
    return { article: this.finder ? await this.finder.article(repairBare(cut(q, 100), c), c.lang) : null }
  }
  /** Leaves a word out of lessons and reviews for a month. */
  snooze(userId: number, wordId: unknown, on: boolean): void {
    this.db.prepare('UPDATE words SET snoozed_until = ? WHERE id = ?').run(on ? this.now() + 30 * 86_400_000 : 0, this.wordRow(userId, wordId).id)
  }
  /** Puts a new word at the head of the queue, or takes it back from there. */
  learnNext(userId: number, wordId: unknown, on: boolean): void {
    this.db.prepare('UPDATE words SET next_up = ? WHERE id = ?').run(on ? 1 : 0, this.wordRow(userId, wordId).id)
  }

  // ---------------------------------------------------------------- lessons

  async startLesson(userId: number, courseId: unknown, source: unknown): Promise<Lesson> {
    const u = this.user(userId)
    const c = this.courseRow(userId, courseId)
    const onPath = source === 'path'
    const wanted: LessonKind | null = onPath
      ? lessonKindOfNode(this.nextKind(u, c))
      : (['learn', 'review', 'sprint', 'checkpoint', 'practice', 'welcome'] as const).find((k) => k === source) ?? null
    if (!wanted) throw new AppError('bad-lesson')
    await this.lexicon?.prepare(c.lang, c.base)
    const preview = selectWords(this.candidates(u, c), wanted).words
    if (!preview.length) throw new AppError('no-words')
    if (u.listening) await this.speech.ensure(c.lang, this.voiceable(userId, c.lang, preview.map((w) => w.term)), 2500)
    this.courseRow(userId, c.id) // it may have been deleted while the sound was fetched

    const all = this.candidates(u, c)
    const { kind, words } = selectWords(all, wanted)
    const scenario = onPath && (kind === 'learn' || kind === 'review') ? this.scenarioFor(c, words, !!u.listening) : undefined
    const exercises = buildLesson({ lang: c.lang, base: c.base, kind, words, all, scenario, listening: !!u.listening, rng: Math.random, hints: (list, lang) => this.hints(list, lang),
      similar: (w) => this.lexicon?.lookalikes(w, c.lang) ?? [], read: (w, lang) => this.finder?.dictionary?.read(w, lang) ?? null, phrasal: (n, side) => this.finder?.expressions(side === 'term' ? c.lang : c.base, n) ?? [] })
    if (!exercises.length) throw new AppError('no-words')
    const lesson: Lesson = { id: randomUUID(), courseId: c.id, lang: c.lang, base: c.base, kind: wanted, node: onPath ? c.path_pos : null, scenario, exercises, notes: this.notes(exercises, all) }
    tx(this.db, () => {
      this.db.prepare('DELETE FROM lessons WHERE user_id = ? AND finished_at IS NULL AND created_at < ?').run(userId, this.now() - KEEP_LESSONS)
      const trim = this.db.prepare('DELETE FROM lessons WHERE id IN (SELECT id FROM lessons WHERE user_id = ? AND (finished_at IS NULL) = ? ORDER BY created_at DESC LIMIT -1 OFFSET ?)')
      trim.run(userId, 1, MAX_OPEN_LESSONS - 1)
      trim.run(userId, 0, MAX_DONE_LESSONS)
      this.db.prepare('INSERT INTO lessons (id, user_id, course_id, payload, created_at) VALUES (?, ?, ?, ?, ?)').run(lesson.id, userId, c.id, JSON.stringify(lesson), this.now())
    })
    return lesson
  }

  private nextKind(u: UserRow, c: CourseRow): NodeKind {
    const all = this.candidates(u, c).filter((w) => !w.snoozed)
    return nextKind(c.path_pos, { fresh: all.filter((w) => w.strength === 0).length, due: all.filter((w) => w.due).length, known: all.filter((w) => w.strength > 0).length })
  }
  /** Every other lesson on the path tells a story, the four of them taking turns. The first unit explains itself without. */
  private scenarioFor(c: CourseRow, words: Candidate[], listening: boolean): Scenario | undefined {
    if (c.path_pos < 4 || c.path_pos % 2 === 0) return undefined
    const possible = possibleScenarios(words, c.lang, listening)
    const turn = Math.floor(c.path_pos / 2)
    for (let i = 0; i < SCENARIOS.length; i++) { const s = SCENARIOS[(turn + i) % SCENARIOS.length]!; if (possible.includes(s)) return s }
    return undefined
  }

  // ---------------------------------------------------------------- the first minute

  private samples(lang: string, base: string): WordSource[] {
    return [2, 5, 9, 4, 13].flatMap((i) => {
      const [term, tr] = [conceptRow(lang)[i], conceptRow(base)[i]]
      return term && tr ? [{ id: -i - 1, term, translations: [tr], example: '', strength: 0, audio: this.speech.ready(lang, term) }] : []
    })
  }
  /** A lesson to try the app with. It is neither saved nor counted. */
  async trialLesson(userId: number, courseId: unknown): Promise<Lesson> {
    const u = this.user(userId)
    const c = this.courseRow(userId, courseId)
    await this.lexicon?.prepare(c.lang, c.base)
    if (u.listening) await this.speech.ensure(c.lang, this.samples(c.lang, c.base).map((w) => w.term), 2500)
    const words = this.samples(c.lang, c.base)
    if (words.length < 5) throw new AppError('no-words')
    const exercises = buildTrial(words, { lang: c.lang, base: c.base, kind: 'learn', words, all: words, listening: !!u.listening, rng: Math.random, hints: (list, lang) => this.hints(list, lang) })
    return { id: `trial-${randomUUID()}`, courseId: c.id, lang: c.lang, base: c.base, kind: 'trial', node: null, exercises }
  }
  async sampleAudio(userId: number, courseId: unknown, n: number): Promise<string | null> {
    const c = this.courseRow(userId, courseId)
    const term = conceptRow(c.lang)[n - 1]
    return term ? this.speech.get(c.lang, term) : null
  }
  /** What the phone cannot know about the words of an answer. */
  private hints(words: string[], lang: string): Hints | undefined {
    const dictionary = this.finder?.dictionary
    if (lang !== 'ja' || !dictionary) return this.lexicon?.hints(words, lang)
    const forms = Object.fromEntries(words.map((w): [string, string[]] => [w, dictionary.spellings(w)]).filter(([, l]) => l.length))
    return { forms, near: {} }
  }
  /** A handful of words on a subject, for people who have none at hand. */
  async themeWords(userId: number, courseId: unknown, theme: unknown): Promise<NewWord[]> {
    const c = this.courseRow(userId, courseId)
    const id = THEME_IDS.find((x) => x === theme) ?? 'film'
    const list = (lang: string) => teachingOf(lang)?.themes[id]
    // Languages of the interface have the same words in the same order; for others the English one is looked up.
    return (await Promise.all(list(c.base)!.map(async (tr, i): Promise<NewWord | null> => {
      // As a word to learn "勇敢的" is "勇敢"; the ending only shows that a translation is an adjective.
      const own = list(c.lang)?.[i]
      const term = (c.lang === 'zh' ? own?.replace(/(?<=..)的$/u, '') : own) ?? (await this.suggester(list('en')![i]!, 'en', c.lang).catch(() => []))[0]
      return term ? { term: (await this.finder?.article(term, c.lang)) ?? term, translations: [tr], cased: true } : null
    }))).filter((x) => x !== null)
  }
  nameUnit(userId: number, courseId: unknown, unit: unknown, name: unknown): void {
    const c = this.courseRow(userId, courseId)
    if (!Number.isInteger(unit) || (unit as number) < 0 || (unit as number) > unitOf(c.path_pos) + 1) throw new AppError('bad-unit')
    const log = JSON.parse(c.path_log) as PathLog
    const names = { ...log.names, [unit as number]: cut(name, 30) }
    if (!names[unit as number]) delete names[unit as number]
    this.db.prepare('UPDATE courses SET path_log = ? WHERE id = ?').run(JSON.stringify({ ...log, names }), c.id)
  }

  private notes(exercises: Exercise[], all: Candidate[]): Record<number, WordNote> {
    const ids = new Set(exercises.flatMap((e) => e.wordIds))
    return Object.fromEntries(all.filter((w) => ids.has(w.id)).map((w) => [w.id, { term: w.term, translation: w.translations[0]!, example: w.example, exampleTr: w.exampleTr ?? '', reading: w.reading ?? '', audio: w.audio, note: w.note ?? '', missed: (w as Candidate).missed ?? 0 }]))
  }

  private lessonRow(userId: number, lessonId: unknown, input: unknown) {
    if (typeof lessonId !== 'string' || !Array.isArray(input) || input.length > 400) throw new AppError('bad-answers')
    const row = this.db.prepare('SELECT * FROM lessons WHERE id = ? AND user_id = ?').get(lessonId, userId) as
      { id: string; payload: string; result: string | null; course_id: number; settled: string | null; created_at: number } | undefined
    if (!row) throw new AppError('no-lesson', 404)
    return row
  }

  finishLesson(userId: number, lessonId: unknown, input: unknown): LessonResult {
    return tx(this.db, () => {
      const row = this.lessonRow(userId, lessonId, input)
      // A repeated request, for example after a lost reply, must not pay twice.
      if (row.result) return JSON.parse(row.result) as LessonResult
      const lesson = JSON.parse(row.payload) as Lesson
      const result = this.applyLesson(userId, lesson, readAnswers(input as unknown[]), new Set(row.settled ? JSON.parse(row.settled) as number[] : []))
      this.db.prepare('UPDATE lessons SET finished_at = ?, result = ?, payload = ? WHERE id = ?').run(this.now(), JSON.stringify(result), '{}', row.id)
      return result
    })
  }

  /**
   * A lesson that will not be finished: what was answered still counts as a review, everything
   * else (points, streak, quests) belongs to finished lessons. The words are remembered as
   * settled, so that the same answers sent again, here or with a late "finish", change nothing.
   */
  abandonLesson(userId: number, lessonId: unknown, input: unknown, at: unknown): { counted: number } {
    return tx(this.db, () => {
      const row = this.lessonRow(userId, lessonId, input)
      if (row.result || row.settled) return { counted: 0 }
      const lesson = JSON.parse(row.payload) as Lesson
      const { user: u } = this.openDay(userId)
      const j = this.judge(lesson, readAnswers(input as unknown[]), true)
      // The answers may arrive days later; the memory was tested when they were given.
      const when = Math.min(this.now(), Math.max(row.created_at, Number.isFinite(at) ? Number(at) : this.now()))
      this.saveMistakes(lesson, j.mistakes, when)
      const r = this.review(u, lesson, j.evidence, j.known, when, new Set())
      this.saveAppeals(lesson, j.appeals)
      this.db.prepare('UPDATE users SET stats = ? WHERE id = ?').run(JSON.stringify(r.stats), userId)
      this.db.prepare('UPDATE lessons SET settled = ? WHERE id = ?').run(JSON.stringify([...j.evidence.keys()]), row.id)
      return { counted: j.evidence.size }
    })
  }

  /** Judges all answers again: the client's verdicts are only for display. */
  private judge(lesson: Lesson, answers: Answer[], partial: boolean) {
    const first = new Map<string, Answer>()
    const appeals: { wordId: number; text: string; side: 'term' | 'translation' }[] = []
    const byId = new Map(lesson.exercises.map((ex) => [ex.id, ex]))
    for (const a of answers) {
      if (!first.has(a.id)) first.set(a.id, a)
      const ex = byId.get(a.id)
      if (!ex || !('appeal' in a.response) || a.response.appeal !== true || !('text' in a.response)) continue
      const g = grade(ex, a.response, lesson.lang, lesson.base)
      if (g.kind === 'appeal') appeals.push({ wordId: ex.wordIds[0]!, text: g.best, side: ex.type === 'typeTr' ? 'translation' : 'term' })
    }
    // "I know this word", proven by writing it.
    const known = new Set<number>()
    for (const ex of lesson.exercises) {
      const a = ex.type === 'intro' && ex.check ? first.get(ex.check.id) : undefined
      if (ex.type === 'intro' && ex.check && a && grade(ex.check, a.response, lesson.lang, lesson.base).ok) known.add(ex.wordIds[0]!)
    }
    const evidence = new Map<number, Evidence[]>()
    const mistakes: { wordId: number; given: string; type: string }[] = []
    const count = { total: 0, right: 0, typed: 0, listened: 0, speedRight: 0 }
    const order: { id: string; ok: boolean; bet?: Bet }[] = []
    for (const ex of lesson.exercises) {
      if (ex.type === 'intro') continue
      const a = first.get(ex.id)
      const listening = ex.type === 'listenChoose' || ex.type === 'listenType'
      if (!a || 'skipped' in a.response) {
        if (partial || (a && (listening || (ex.wordIds.length === 1 && known.has(ex.wordIds[0]!))))) continue
        throw new AppError('incomplete')
      }
      const g = grade(ex, a.response, lesson.lang, lesson.base)
      const given = wrongAnswer(ex, a.response)
      if (!g.ok && given) mistakes.push({ wordId: ex.wordIds[0]!, given, type: ex.type })
      for (const w of g.words) evidence.set(w.wordId, [...(evidence.get(w.wordId) ?? []), { weight: WEIGHTS[ex.type], ok: w.ok, clean: w.clean }])
      if (ex.type === 'match' || ex.type === 'speed') {
        count.total += g.words.length
        count.right += g.words.filter((w) => w.ok).length
        if (ex.type === 'speed') count.speedRight += g.words.filter((w) => w.ok).length
      } else { count.total++; if (g.ok) count.right++ }
      if (g.ok && WEIGHTS[ex.type] === 'recall') count.typed++
      if (g.ok && listening) count.listened++
      order.push({ id: ex.id, ok: g.ok, bet: lesson.scenario === 'haggle' && 'bet' in a.response ? a.response.bet : undefined })
    }
    const position = new Map(answers.map((a, i) => [a.id, i] as const).reverse())
    order.sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0))
    let combo = 0
    let run = 0
    let pot = 0
    for (const o of order) {
      run = o.ok ? run + 1 : 0
      combo = Math.max(combo, run)
      if (o.bet === 'sure' || o.bet === 'unsure') pot = Math.max(0, pot + (o.ok ? BETS[o.bet] : o.bet === 'sure' ? -BET_LOSS : 0))
    }
    for (const id of known) if (!evidence.has(id)) evidence.set(id, [])
    return { evidence, appeals, mistakes, known, combo, pot, ...count }
  }

  /** Remembers what was answered instead, for better wrong options and for the card of the word. */
  private saveMistakes(lesson: Lesson, list: { wordId: number; given: string; type: string }[], at: number) {
    for (const m of list) {
      const w = this.db.prepare('SELECT * FROM words WHERE id = ? AND course_id = ?').get(m.wordId, lesson.courseId) as unknown as WordRow | undefined
      if (!w) continue
      const old = mistakesOf(w)
      const same = old.find((x) => x.given.toLowerCase() === m.given.toLowerCase())
      const next = [{ given: m.given, type: m.type, n: (same?.n ?? 0) + 1, at }, ...old.filter((x) => x !== same)].slice(0, 8)
      this.db.prepare('UPDATE words SET mistakes = ? WHERE id = ?').run(JSON.stringify(next), w.id)
    }
  }

  private saveAppeals(lesson: Lesson, appeals: { wordId: number; text: string; side: 'term' | 'translation' }[]) {
    for (const a of appeals) {
      const w = this.db.prepare('SELECT * FROM words WHERE id = ? AND course_id = ?').get(a.wordId, lesson.courseId) as unknown as WordRow | undefined
      if (!w) continue
      const [column, old, lang] = a.side === 'term' ? ['alts', strings(w.alts), lesson.lang] as const : ['translations', strings(w.translations), lesson.base] as const
      if (a.side === 'term' && normalize(repairLetters(a.text, lang), lang) === w.norm) continue
      // A full list makes room: the new answer is the one the user has just asked for.
      const now = this.cleanTranslations([...old.slice(0, 11), cut(a.text, 100)], lang)
      this.db.prepare(`UPDATE words SET ${column} = ? WHERE id = ?`).run(JSON.stringify(now), w.id)
    }
  }

  /** Moves the schedule of every word that was tested. */
  private review(u: UserRow, lesson: Lesson, evidence: Map<number, Evidence[]>, known: Set<number>, when: number, settled: Set<number>) {
    const end = endOfLocalDay(when, u.tz)
    const c = this.courseRow(u.id, lesson.courseId)
    const stats = { ...emptyStats(), ...(JSON.parse(u.stats) as Partial<Stats>) }
    const changes: LessonResult['words'] = []
    const sum = { remembered: 0, dueDone: 0, met: 0, wanted: 0 }
    let stubborn: StubbornWord | null = null
    for (const [wordId, list] of evidence) {
      if (settled.has(wordId)) continue
      const w = this.db.prepare('SELECT * FROM words WHERE id = ? AND course_id = ?').get(wordId, c.id) as unknown as WordRow | undefined
      if (!w) continue // deleted during the lesson
      const m = memoryOf(w)
      const isNew = m.lastReview === null
      const wasDue = isDue(m, end - 1)
      const proven = isNew && known.has(wordId)
      if (isNew || wasDue) sum.wanted++
      const g = proven ? 'good' : lessonGrade(list, { isNew, due: wasDue })
      // Answers from an earlier day must not undo what has been learned since.
      const after = !g || (m.lastReview !== null && when < m.lastReview) ? m : proven ? alreadyKnown(when) : review(m, g, when)
      const good = g !== null && g !== 'again'
      if (good && (isNew || wasDue)) sum.remembered++
      if (good && wasDue) sum.dueDone++
      if (isNew) sum.met++
      const learnedNow = !w.learned && baseStrength(after) >= 3
      if (learnedNow) stats.learned++
      const rescued = !!w.forgotten && good && wasDue
      if (rescued) stats.rescued++
      const forgotten = g === 'again' && !isNew ? 1 : rescued ? 0 : w.forgotten
      this.db.prepare(`UPDATE words SET stability = ?, difficulty = ?, reps = ?, lapses = ?, last_review = ?, due = ?, unit = COALESCE(unit, ?),
        seen = seen + ?, right_count = right_count + ?, learned = ?, forgotten = ?, next_up = 0 WHERE id = ?`)
        .run(after.stability, after.difficulty, after.reps, after.lapses, after.lastReview, after.due, unitOf(lesson.node ?? c.path_pos),
          list.length, list.filter((x) => x.ok).length, learnedNow ? 1 : w.learned, forgotten, w.id)
      const ok = g ? good : list.every((x) => x.ok)
      changes.push({ id: w.id, term: w.term, translation: strings(w.translations)[0]!, before: strength(m, when), after: strength(after, when), ok, due: after.due })
      if (g === 'again' && after.lapses >= STUBBORN && (after.lapses - STUBBORN) % 2 === 0 && !stubborn) stubborn = this.stubbornWord(c, { ...w, lapses: after.lapses })
    }
    return { stats, changes, stubborn, ...sum }
  }
  private stubbornWord(c: CourseRow, w: WordRow): StubbornWord {
    const rows = this.rows(c.id)
    let confusedWith: StubbornWord['confusedWith'] = null
    for (const m of mistakesOf(w)) {
      const inBase = m.type === 'chooseTr' || m.type === 'typeTr'
      const key = normalize(m.given, inBase ? c.base : c.lang)
      const other = rows.find((x) => x.id !== w.id && (inBase ? strings(x.translations).some((t) => normalize(t, c.base) === key) : normalize(stripLead(x.term, c.lang), c.lang) === normalize(stripLead(m.given, c.lang), c.lang)))
      if (other) { confusedWith = { term: other.term, translation: strings(other.translations)[0]! }; break }
    }
    return { id: w.id, term: w.term, translation: strings(w.translations)[0]!, lapses: w.lapses, note: w.note, hasExample: !!w.example, confusedWith }
  }

  private applyLesson(userId: number, lesson: Lesson, answers: Answer[], settled: Set<number>): LessonResult {
    const now = this.now()
    const { user: u, today } = this.openDay(userId)
    const c = this.courseRow(userId, lesson.courseId)
    const { evidence, appeals, mistakes: wrongs, known, combo, pot, total, right, typed, listened, speedRight } = this.judge(lesson, answers, false)
    this.saveMistakes(lesson, wrongs, now)
    const { stats, changes, stubborn, remembered, dueDone, met, wanted } = this.review(u, lesson, evidence, known, now, settled)
    this.saveAppeals(lesson, appeals)

    const mistakes = total - right
    const accuracy = total ? right / total : 1
    const perfect = total >= 5 && mistakes === 0
    // Practising words that need no practice is welcome once a day; after that it earns next to nothing.
    const idle = wanted === 0 && settled.size === 0
    const tired = idle && today.idle > 0
    const xp = lessonXp({ remembered, perfect, speedRight, tired })
    const haggle = tired ? 0 : Math.min(pot, BET_LESSON_MAX, Math.max(0, BET_DAY_MAX - today.haggle))
    const xpTotal = sumXp(xp)
    const before = today.xp
    const reached = before < u.goal && before + xpTotal >= u.goal && !today.goal_paid
    const reward = reached ? GOAL_BUTTONS : 0
    this.db.prepare('UPDATE days SET xp = xp + ?, lessons = lessons + 1, answers = answers + ?, right_answers = right_answers + ?, goal_paid = MAX(goal_paid, ?), idle = idle + ?, haggle = haggle + ?, grown = grown + ? WHERE user_id = ? AND day = ?')
      .run(xpTotal, total, right, reached ? 1 : 0, idle ? 1 : 0, haggle, changes.filter((w) => w.after > w.before).length, userId, today.day)
    this.db.prepare('UPDATE users SET xp = xp + ?, buttons = buttons + ? WHERE id = ?').run(xpTotal, reward + haggle, userId)

    const pr = practise(streakOf(u), today.day)
    const fix = repairStreak(u.repair ? JSON.parse(u.repair) as Repair : null, pr.streak, today.day)
    this.saveStreak(userId, fix.streak, [], null)
    this.db.prepare('UPDATE users SET repair = ? WHERE id = ?').run(fix.repair && JSON.stringify(fix.repair), userId)

    const advance = lesson.node !== null && lesson.node === c.path_pos
    const log = JSON.parse(c.path_log) as PathLog
    const unit = unitOf(lesson.node ?? c.path_pos)
    const grown = changes.filter((w) => w.after > w.before && w.before > 0).map((w) => w.id)
    if (grown.length) log.grown = { ...log.grown, [unit]: [...new Set([...(log.grown?.[unit] ?? []), ...grown])].slice(-12) }
    if (advance && lesson.kind !== nodeKind(c.path_pos)) log.nodes = { ...log.nodes, [c.path_pos]: lesson.kind as NodeKind }
    this.db.prepare('UPDATE courses SET xp = xp + ?, path_pos = path_pos + ?, path_log = ? WHERE id = ?').run(xpTotal, advance ? 1 : 0, JSON.stringify(log), c.id)

    const unitDone = advance && c.path_pos % UNIT_NODES.length === UNIT_NODES.length - 1
    const seen = JSON.parse(u.scenes) as SeenScene[]
    // A round number of days is celebrated first; the story waits for the end of the next unit.
    const id = (pr.extended || fix.repaired) && milestoneOf(fix.streak.count, seen.map((x) => x.id)) || (unitDone ? nextScene(seen.map((x) => x.id)) : null)
    const strongest = [...changes].sort((a, b) => b.after - a.after)[0]
    const scene = id ? { id, word: strongest?.term ?? '' } : undefined
    if (scene) this.db.prepare('UPDATE users SET scenes = ? WHERE id = ?').run(JSON.stringify([...seen, scene]), userId)
    if (perfect && !idle) stats.perfect++
    if (!tired) {
      stats.typed += typed
      stats.listened += listened
      if (lesson.kind === 'sprint') stats.sprints++
    }
    this.db.prepare('UPDATE users SET stats = ? WHERE id = ?').run(JSON.stringify(stats), userId)

    const event: QuestEvent = { xp: xpTotal, lessons: 1, accuracy: accuracy >= 0.9 && total >= 5 ? 1 : 0, due: dueDone, typing: typed, listening: listened, combo, learn: met }
    const q = this.questEvent(userId, event)
    const awards = this.checkAwards(userId)
    return {
      lessonId: lesson.id, kind: lesson.kind, xp, xpTotal, accuracy, mistakes, words: changes, stubborn,
      streak: { count: fix.streak.count, extended: pr.extended, repaired: fix.repaired, repair: fix.repair }, haggle, tired, ...(lesson.scenario ? { scenario: lesson.scenario } : {}),
      goal: { target: u.goal, before, after: before + xpTotal, reached, reward },
      quests: q.after.map((quest, i) => ({ quest, before: q.before[i]!.progress })),
      awards, buttons: reward + haggle + q.finished.reduce((s, x) => s + x.reward, 0) + awards.reduce((s, a) => s + a.reward, 0),
      unitDone: unitDone ? unitOf(c.path_pos) + 1 : null, ...(scene ? { scene } : {}),
    }
  }

  openChest(userId: number, courseId: unknown): number {
    return tx(this.db, () => {
      const c = this.courseRow(userId, courseId)
      if (nodeKind(c.path_pos) !== 'chest') throw new AppError('no-chest')
      const { today } = this.openDay(userId)
      const reward = today.chests ? NEXT_CHEST_BUTTONS : CHEST_BUTTONS
      this.db.prepare('UPDATE days SET chests = chests + 1 WHERE user_id = ? AND day = ?').run(userId, today.day)
      this.db.prepare('UPDATE courses SET path_pos = path_pos + 1 WHERE id = ?').run(c.id)
      this.db.prepare('UPDATE users SET buttons = buttons + ? WHERE id = ?').run(reward, userId)
      return reward
    })
  }

  // ---------------------------------------------------------------- rewards

  private questEvent(userId: number, e: QuestEvent): { before: Quest[]; after: Quest[]; finished: Quest[] } {
    const u = this.user(userId)
    const day = this.day(userId, localDay(this.now(), u.tz))
    const before = day.quests ? (JSON.parse(day.quests) as Quest[]) : []
    const { quests: after, finished } = advanceQuests(before, e)
    if (!before.length) return { before, after, finished }
    this.db.prepare('UPDATE days SET quests = ? WHERE user_id = ? AND day = ?').run(JSON.stringify(after), userId, day.day)
    const reward = finished.reduce((s, q) => s + q.reward, 0)
    if (reward) this.db.prepare('UPDATE users SET buttons = buttons + ? WHERE id = ?').run(reward, userId)
    if (finished.length && after.every((q) => q.done)) {
      const stats = { ...emptyStats(), ...(JSON.parse(u.stats) as Partial<Stats>) }
      stats.questDays++
      this.db.prepare('UPDATE users SET stats = ? WHERE id = ?').run(JSON.stringify(stats), userId)
    }
    return { before, after, finished }
  }

  private stats(u: UserRow): Stats {
    const s = { ...emptyStats(), ...(JSON.parse(u.stats) as Partial<Stats>) }
    const added = (this.db.prepare('SELECT COUNT(*) AS n FROM words w JOIN courses c ON c.id = w.course_id WHERE c.user_id = ?').get(u.id) as { n: number }).n
    const courses = (this.db.prepare('SELECT COUNT(*) AS n FROM (SELECT c.id FROM courses c JOIN words w ON w.course_id = c.id WHERE c.user_id = ? AND w.last_review IS NOT NULL GROUP BY c.id HAVING COUNT(*) >= 5)').get(u.id) as { n: number }).n
    // Highest values ever, so that deleting and adding the same words earns nothing.
    return { ...s, added: Math.max(s.added, added), courses: Math.max(s.courses, courses), bestStreak: u.best_streak }
  }
  private checkAwards(userId: number): Award[] {
    const u = this.user(userId)
    const stats = this.stats(u)
    this.db.prepare('UPDATE users SET stats = ? WHERE id = ?').run(JSON.stringify(stats), userId)
    const have = this.tiers(userId)
    const out: Award[] = []
    for (const def of ACHIEVEMENTS) {
      const tier = tierReached(def, stats[def.key])
      const old = have[def.key] ?? 0
      if (tier <= old) continue
      let reward = 0
      for (let t = old + 1; t <= tier; t++) reward += achievementReward(t)
      out.push({ key: def.key, tier, reward })
      this.db.prepare('INSERT INTO achievements (user_id, key, tier, at) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, key) DO UPDATE SET tier = excluded.tier, at = excluded.at').run(userId, def.key, tier, this.now())
      this.db.prepare('UPDATE users SET buttons = buttons + ? WHERE id = ?').run(reward, userId)
    }
    return out
  }
  private tiers(userId: number): Record<string, number> {
    const rows = this.db.prepare('SELECT key, tier FROM achievements WHERE user_id = ?').all(userId) as { key: string; tier: number }[]
    return Object.fromEntries(rows.map((r) => [r.key, r.tier]))
  }

  buy(userId: number, item: unknown): void {
    tx(this.db, () => {
      const { user: u, today } = this.openDay(userId)
      if (item === 'freeze') {
        if (u.freezes >= MAX_FREEZES) throw new AppError('full', 409)
        if (u.buttons < FREEZE_PRICE) throw new AppError('no-money', 409)
        this.db.prepare('UPDATE users SET buttons = buttons - ?, freezes = freezes + 1 WHERE id = ?').run(FREEZE_PRICE, userId)
        return
      }
      const it = ITEMS.find((o) => o.id === item)
      if (!it || !onSale(it, today.day)) throw new AppError('no-item', 404)
      const price = priceOf(it, today.day)
      const owned = JSON.parse(u.owned) as string[]
      if (owned.includes(it.id)) throw new AppError('owned', 409)
      if (u.buttons < price) throw new AppError('no-money', 409)
      this.db.prepare('UPDATE users SET buttons = buttons - ?, owned = ? WHERE id = ?').run(price, JSON.stringify([...owned, it.id]), userId)
    })
  }
  wear(userId: number, who: unknown, slot: unknown, item: unknown): void {
    const u = this.user(userId)
    if (!['dog', 'cat', 'fox', 'hedgehog'].includes(who as string) || !['head', 'eyes', 'neck'].includes(slot as string)) throw new AppError('bad-outfit')
    const outfits = JSON.parse(u.outfits) as Outfits
    const mine = { ...outfits[who as Who] }
    if (item === null) delete mine[slot as Slot]
    else {
      const it = OUTFITS.find((o) => o.id === item)
      if (!it || it.slot !== slot || !(JSON.parse(u.owned) as string[]).includes(it.id)) throw new AppError('bad-outfit')
      mine[slot as Slot] = it.id
    }
    outfits[who as Who] = mine
    this.db.prepare('UPDATE users SET outfits = ? WHERE id = ?').run(JSON.stringify(outfits), userId)
  }

  // ---------------------------------------------------------------- everything the client shows

  state(userId: number): AppState {
    return tx(this.db, () => {
      const { user: u, today } = this.openDay(userId)
      const now = this.now()
      const end = endOfLocalDay(now, u.tz)
      const rows = this.db.prepare(`SELECT c.*, COUNT(w.id) AS words, COALESCE(SUM(w.due IS NOT NULL AND w.due < ? AND w.snoozed_until <= ?), 0) AS due
        FROM courses c LEFT JOIN words w ON w.course_id = c.id WHERE c.user_id = ? GROUP BY c.id ORDER BY c.created_at, c.id`).all(end, now, userId) as unknown as (CourseRow & { words: number; due: number })[]
      const courses: CourseSummary[] = rows.map((c) => ({ id: c.id, lang: c.lang, base: c.base, words: c.words, due: c.due, audio: this.speech.supports(c.lang) }))
      let course: CourseDetail | null = null
      const cur = rows.find((r) => r.id === u.course_id)
      if (cur) {
        const list = this.rows(cur.id)
        const log = JSON.parse(cur.path_log) as PathLog
        const units = new Map<number, string[]>()
        for (const w of list) if (w.unit !== null && w.last_review !== null) units.set(w.unit, [...(units.get(w.unit) ?? []), w.term])
        course = {
          ...courses.find((c) => c.id === cur.id)!, pathPos: cur.path_pos, xp: cur.xp,
          fresh: list.filter((w) => w.last_review === null).length, known: list.filter((w) => w.last_review !== null).length,
          learned: list.filter((w) => baseStrength(memoryOf(w)) >= 3).length,
          units: [...new Set([...units.keys(), ...Object.keys(log.grown ?? {}).map(Number), ...Object.keys(log.names ?? {}).map(Number)])].sort((a, b) => a - b).map((index) => ({
            index, words: (units.get(index) ?? []).slice(0, 8), name: log.names?.[index],
            grown: (log.grown?.[index] ?? []).slice(-8).flatMap((id) => list.find((w) => w.id === id)?.term ?? []),
          })),
          next: this.nextKind(u, cur), kinds: log.nodes ?? {},
        }
      }
      const from = addDays(today.day, -41)
      const marks = this.db.prepare('SELECT day, lessons, frozen FROM days WHERE user_id = ? AND day >= ? AND (lessons > 0 OR frozen = 1) ORDER BY day').all(userId, from) as { day: string; lessons: number; frozen: number }[]
      const acc = this.db.prepare('SELECT SUM(answers) AS a, SUM(right_answers) AS r FROM days WHERE user_id = ?').get(userId) as { a: number | null; r: number | null }
      return {
        user: {
          name: u.name, lang: u.lang, tz: u.tz, onboarded: !!u.onboarded, goal: u.goal, theme: u.theme, sound: !!u.sound, listening: !!u.listening,
          reminder: !!u.reminder, reminderHour: u.reminder_hour, chatOk: !!u.chat_ok, goalAsked: !!u.goal_asked,
        },
        streak: { count: u.streak, best: u.best_streak, freezes: u.freezes, doneToday: u.streak > 0 && u.last_day !== null && daysBetween(u.last_day, today.day) <= 0, repair: this.openRepair(u, today.day) },
        notice: u.notice ? (JSON.parse(u.notice) as Notice) : null,
        today: { day: today.day, xp: today.xp, endsAt: end, quests: today.quests ? (JSON.parse(today.quests) as Quest[]) : [] },
        buttons: u.buttons, xp: u.xp, accuracy: acc.a ? (acc.r ?? 0) / acc.a : null,
        courses, course, deleted: this.deletedRows(userId).map((d) => ({ id: d.id, lang: d.lang, words: d.words, daysLeft: Math.max(1, Math.ceil((d.deleted_at + KEEP_DELETED - now) / 86_400_000)) })), stats: this.stats(u), achievements: this.tiers(userId), owned: JSON.parse(u.owned) as string[], outfits: JSON.parse(u.outfits) as Outfits,
        calendar: marks.map((m): DayMark => ({ day: m.day, state: m.lessons > 0 ? 'done' : 'frozen' })), bot: this.botName, friend: this.friend(userId), scenes: JSON.parse(u.scenes) as SeenScene[],
      }
    })
  }

  private openRepair(u: UserRow, day: string): Repair | null {
    const r = u.repair ? JSON.parse(u.repair) as Repair : null
    return r && daysBetween(day, r.until) >= 0 ? r : null
  }

  // ---------------------------------------------------------------- friends and shared lists

  /** One friend, a first name, whether they practised today: nothing more is shown to either. */
  friend(userId: number): Friend | null {
    const f = this.db.prepare('SELECT * FROM friends WHERE user_id = ?').get(userId) as { friend_id: number; since: string; best: number } | undefined
    const other = f && this.findUser(f.friend_id)
    if (!f || !other) return null
    const days = (id: number) => new Set((this.db.prepare('SELECT day FROM days WHERE user_id = ? AND day >= ? AND lessons > 0').all(id, f.since) as { day: string }[]).map((r) => r.day))
    const theirs = days(other.id)
    const today = localDay(this.now(), this.user(userId).tz)
    const streak = sharedStreak(days(userId), theirs, f.since, today)
    if (streak > f.best) this.db.prepare('UPDATE friends SET best = ? WHERE user_id IN (?, ?)').run(streak, userId, other.id)
    return { name: other.name, today: theirs.has(localDay(this.now(), other.tz)), streak, best: Math.max(streak, f.best) }
  }
  private share(userId: number, kind: 'friend' | 'list', data: unknown): string {
    this.db.prepare('DELETE FROM shares WHERE at < ?').run(this.now() - SHARE_DAYS * 86_400_000)
    // Only the latest twenty links of a person work, so links cannot pile up either.
    this.db.prepare('DELETE FROM shares WHERE user_id = ? AND token NOT IN (SELECT token FROM shares WHERE user_id = ? ORDER BY at DESC LIMIT 19)').run(userId, userId)
    const token = randomBytes(9).toString('base64url')
    this.db.prepare('INSERT INTO shares (token, user_id, kind, data, at) VALUES (?, ?, ?, ?, ?)').run(token, userId, kind, JSON.stringify(data), this.now())
    return token
  }
  inviteFriend(userId: number): string {
    if (this.friend(userId)) throw new AppError('has-friend', 409)
    return `f_${this.share(userId, 'friend', {})}`
  }
  shareWords(userId: number, courseId: unknown, ids: unknown): { start: string; count: number; lang: string } {
    const c = this.courseRow(userId, courseId)
    const want = Array.isArray(ids) && ids.length ? new Set(ids) : null
    const words = this.rows(c.id).filter((w) => !want || want.has(w.id)).slice(0, 200)
    if (!words.length) throw new AppError('no-words')
    const start = `l_${this.share(userId, 'list', { lang: c.lang, base: c.base, words: words.map((w): NewWord => ({ term: w.term, translations: strings(w.translations), example: w.example, exampleTr: w.example_tr, exampleSrc: w.example_src, reading: w.reading })) })}`
    return { start, count: words.length, lang: c.lang }
  }
  /** What a link leads to. Links expire, and an invitation works for one person. */
  shared(start: string): { kind: 'friend'; from: UserRow } | { kind: 'list'; from: UserRow; lang: string; base: Lang; words: NewWord[] } | null {
    const m = /^([fl])_([\w-]{12})$/.exec(start)
    const row = m && this.db.prepare('SELECT * FROM shares WHERE token = ? AND kind = ? AND at > ?').get(m[2]!, m[1] === 'f' ? 'friend' : 'list', this.now() - SHARE_DAYS * 86_400_000) as { user_id: number; kind: 'friend' | 'list'; data: string } | undefined
    const from = row ? this.findUser(row.user_id) : undefined
    if (!row || !from) return null
    return row.kind === 'friend' ? { kind: 'friend', from } : { kind: 'list', from, ...(JSON.parse(row.data) as { lang: string; base: Lang; words: NewWord[] }) }
  }
  acceptFriend(userId: number, start: string): 'ok' | 'self' | 'busy' | 'gone' {
    return tx(this.db, () => {
      const s = this.shared(start)
      if (s?.kind !== 'friend') return 'gone'
      if (s.from.id === userId) return 'self'
      if (this.friend(userId) || this.friend(s.from.id)) return 'busy'
      const add = this.db.prepare('INSERT OR REPLACE INTO friends (user_id, friend_id, since) VALUES (?, ?, ?)')
      add.run(userId, s.from.id, localDay(this.now(), this.user(userId).tz))
      add.run(s.from.id, userId, localDay(this.now(), s.from.tz))
      this.db.prepare("DELETE FROM shares WHERE user_id IN (?, ?) AND kind = 'friend'").run(userId, s.from.id)
      return 'ok'
    })
  }
  leaveFriend(userId: number): void {
    const f = this.db.prepare('SELECT friend_id FROM friends WHERE user_id = ?').get(userId) as { friend_id: number } | undefined
    if (f) this.db.prepare('DELETE FROM friends WHERE user_id IN (?, ?)').run(userId, f.friend_id)
  }

  // ---------------------------------------------------------------- learning inside the chat

  /** One due word with four answers, or null when nothing is due. */
  quizWord(userId: number): { course: number; lang: string; base: Lang; word: number; term: string; options: string[]; correct: number } | null {
    const u = this.user(userId)
    if (!u.course_id) return null
    const c = this.courseRow(userId, u.course_id)
    const all = this.candidates(u, c)
    const w = all.filter((x) => x.due && x.strength > 0 && !x.snoozed && x.term.length <= 60).sort((a, b) => a.recall - b.recall)[0]
    const ex = w && makeExercise('chooseTr', w, { lang: c.lang, base: c.base, kind: 'review', words: [w], all, listening: false, rng: Math.random })
    return ex?.type === 'chooseTr' && ex.options.length === 4 ? { course: c.id, lang: c.lang, base: c.base, word: w!.id, term: ex.term, options: ex.options, correct: ex.correct } : null
  }
  /** An answer from the chat is half a review and nothing else: lessons keep their meaning. */
  answerQuiz(userId: number, wordId: number, ok: boolean): void {
    const w = this.findWord(userId, wordId)
    if (!w || w.last_review === null) return
    const now = this.now()
    const m = memoryOf(w)
    const g = lessonGrade([{ weight: 'choice', ok, clean: ok }], { isNew: false, due: isDue(m, endOfLocalDay(now, this.user(userId).tz) - 1) })
    if (!g) return
    const after = review(m, g, now)
    this.db.prepare('UPDATE words SET stability = ?, difficulty = ?, reps = ?, lapses = ?, last_review = ?, due = ?, seen = seen + 1, right_count = right_count + ?, forgotten = ? WHERE id = ?')
      .run(after.stability, after.difficulty, after.reps, after.lapses, after.lastReview, after.due, ok ? 1 : 0, ok ? w.forgotten : 1, w.id)
  }
  /** The last seven days in two numbers and one word; null when there is nothing to tell. */
  weekOf(userId: number): { grown: number; lessons: number; hardest: { term: string; translation: string } | null } | null {
    const u = this.user(userId)
    const from = addDays(localDay(this.now(), u.tz), -6)
    const r = this.db.prepare('SELECT COALESCE(SUM(grown), 0) AS grown, COALESCE(SUM(lessons), 0) AS lessons FROM days WHERE user_id = ? AND day >= ?').get(userId, from) as { grown: number; lessons: number }
    if (!r.lessons || !u.course_id) return null
    const since = this.now() - 7 * 86_400_000
    const worst = this.rows(u.course_id).map((w) => ({ w, n: mistakesOf(w).filter((x) => x.at >= since).reduce((n, x) => n + x.n, 0) })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n)[0]
    return { ...r, hardest: worst ? { term: worst.w.term, translation: strings(worst.w.translations)[0]! } : null }
  }

  /** Daily tidying: rows that nobody will ask for again. */
  tidy(): void {
    const day = 86_400_000
    this.purgeDeleted()
    this.db.prepare('DELETE FROM shares WHERE at < ?').run(this.now() - SHARE_DAYS * day)
    this.db.prepare('DELETE FROM bot_cards WHERE at < ?').run(this.now() - 60 * day)
    this.db.prepare('DELETE FROM lessons WHERE finished_at IS NOT NULL AND finished_at < ?').run(this.now() - 90 * day)
    this.db.prepare('DELETE FROM suggestions WHERE at < ?').run(this.now() - 180 * day)
    this.db.prepare('DELETE FROM bot_messages WHERE at < ?').run(this.now() - 60 * day)
    for (const t of ['bot_cards', 'bot_messages']) this.db.prepare(`DELETE FROM ${t} WHERE rowid IN (SELECT rowid FROM (SELECT rowid, ROW_NUMBER() OVER (PARTITION BY chat_id ORDER BY at DESC) AS n FROM ${t}) WHERE n > 500)`).run()
    // Whatever is asked of the services again is kept; far more than all the words of everybody.
    this.db.prepare('DELETE FROM suggestions WHERE key IN (SELECT key FROM suggestions ORDER BY at DESC LIMIT -1 OFFSET 100000)').run()
    this.trimDeleted()
  }

  // ---------------------------------------------------------------- reminders

  /** Users to remind right now: at most once per local day, and only while the daily goal is open. */
  dueReminders(): { user: UserRow; kind: 'remindStreak' | 'remindGoal' | 'remindStart' | 'remindAway'; streak: number; xpLeft: number; day: string }[] {
    const now = this.now()
    const users = this.db.prepare('SELECT * FROM users WHERE reminder = 1 AND chat_ok = 1 AND onboarded = 1 AND course_id IS NOT NULL').all() as unknown as UserRow[]
    const out: ReturnType<Store['dueReminders']> = []
    for (const u of users) {
      const day = localDay(now, u.tz)
      const hour = localHour(now, u.tz)
      // After a longer outage it is better to stay silent than to write at night.
      if (u.last_reminder === day || hour < u.reminder_hour || hour > u.reminder_hour + 2) continue
      const d = this.db.prepare('SELECT xp FROM days WHERE user_id = ? AND day = ?').get(u.id, day) as { xp: number } | undefined
      const xp = d?.xp ?? 0
      if (xp >= u.goal) continue
      const { streak } = settleStreak(streakOf(u), day)
      const last = this.db.prepare('SELECT MAX(day) AS day FROM days WHERE user_id = ? AND lessons > 0').get(u.id) as { day: string | null }
      const away = daysBetween(last.day ?? localDay(u.created_at, u.tz), day)
      const doneToday = streak.count > 0 && streak.lastDay === day
      const kind = doneToday ? 'remindGoal' : streak.count > 0 ? 'remindStreak' : away >= 3 ? 'remindAway' : 'remindStart'
      // Someone who has left hears from us once a week, and after two months no more.
      if (away > 60 || (away > 7 && away % 7 !== 0)) continue
      out.push({ user: u, kind, streak: streak.count, xpLeft: u.goal - xp, day })
    }
    return out
  }
  markReminded(userId: number, day: string) { this.db.prepare('UPDATE users SET last_reminder = ? WHERE id = ?').run(day, userId) }

  kvGet(key: string): string | null { return (this.db.prepare('SELECT value FROM kv WHERE key = ?').get(key) as { value: string } | undefined)?.value ?? null }
  kvSet(key: string, value: string) { this.db.prepare('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)').run(key, value) }
}
