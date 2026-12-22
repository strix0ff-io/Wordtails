// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { ExType } from './types.ts'
import { createEmptyCard, fsrs, generatorParameters, State, type Card } from 'ts-fsrs'

// Review scheduling on top of FSRS. One lesson gives one review per word, however many
// exercises the word appeared in.

const DAY = 86_400_000
const params = generatorParameters({ enable_fuzz: false, enable_short_term: false, request_retention: 0.9 })
const scheduler = fsrs(params)

export interface Memory {
  stability: number
  difficulty: number
  reps: number
  lapses: number
  lastReview: number | null
  due: number | null
}
export const newMemory = (): Memory => ({ stability: 0, difficulty: 0, reps: 0, lapses: 0, lastReview: null, due: null })

export type Grade = 'again' | 'hard' | 'good'
const RATING = { again: 1, hard: 2, good: 3 } as const

/**
 * How much an exercise says about memory. Recalling a word unaided is the real test, choosing it
 * among four or building it from given letters is half of one, and a guess out of two or the last
 * pair left on the screen proves next to nothing.
 */
export type Weight = 'recall' | 'choice' | 'guess'
export const WEIGHTS: Record<Exclude<ExType, 'intro'>, Weight> = {
  typeTerm: 'recall', typeTr: 'recall', listenType: 'recall', fix: 'recall',
  chooseTr: 'choice', chooseTerm: 'choice', listenChoose: 'choice', gap: 'choice', tiles: 'choice',
  trueFalse: 'guess', match: 'guess', speed: 'guess',
}
/** One first attempt. `clean` is false for an accepted answer with a slip. */
export interface Evidence { weight: Weight; ok: boolean; clean: boolean }

/** How a word went in one lesson, or null when the lesson says nothing new about it. */
export function lessonGrade(list: Evidence[], word: { isNew: boolean; due: boolean }): Grade | null {
  if (!list.length) return null
  const wrong = list.filter((x) => !x.ok).length
  if (word.isNew) return !wrong ? 'good' : wrong * 2 < list.length ? 'hard' : 'again'

  const recall = list.filter((x) => x.weight === 'recall')
  if (recall.length) {
    if (!recall.some((x) => x.ok)) return 'again'
    // A slip of the finger elsewhere cannot outweigh a word that was written correctly.
    return wrong || recall.some((x) => !x.clean) ? 'hard' : 'good'
  }
  const choice = list.filter((x) => x.weight === 'choice')
  if (choice.length) return choice.filter((x) => !x.ok).length * 2 >= choice.length ? 'again' : 'hard'
  // Quick rounds are practice: they never move a word that is not due yet.
  if (!word.due) return null
  if (!wrong && list.length >= 2) return 'hard'
  return wrong === list.length && list.length >= 2 ? 'again' : null
}

export function review(m: Memory, grade: Grade, now: number): Memory {
  // Practising again before the word is due, within the same day, must not inflate the
  // interval: only forgetting counts then.
  if (m.lastReview !== null && grade !== 'again' && now - m.lastReview < DAY / 2) return m
  const card: Card = m.lastReview === null
    ? createEmptyCard(new Date(now))
    : {
        ...createEmptyCard(new Date(m.lastReview)),
        stability: m.stability, difficulty: m.difficulty, reps: m.reps, lapses: m.lapses,
        state: State.Review, last_review: new Date(m.lastReview), due: new Date(m.due ?? now),
      }
  // The library floors elapsed time to whole days; someone who practises a little earlier
  // than yesterday has still waited for a day.
  const elapsed = m.lastReview === null ? 0 : Math.max(1, Math.round((now - m.lastReview) / DAY))
  const at = m.lastReview === null ? now : m.lastReview + elapsed * DAY
  const next = scheduler.next(card, new Date(at), RATING[grade]).card
  // The first meeting is mostly recognition, so a new word always returns the next day.
  // So does a forgotten one: the scheduler alone would let it rest for several days.
  const days = m.lastReview === null || grade === 'again' ? 1 : Math.max(1, next.scheduled_days)
  return {
    stability: next.stability,
    difficulty: next.difficulty,
    reps: m.reps + 1,
    lapses: m.lapses + (grade === 'again' && m.lastReview !== null ? 1 : 0),
    lastReview: now,
    due: now + days * DAY,
  }
}

/** A new word the user turned out to know already: it comes back in two weeks to make sure. */
export function alreadyKnown(now: number): Memory {
  return { stability: 15, difficulty: 4.5, reps: 1, lapses: 0, lastReview: now, due: now + 14 * DAY }
}

/** Probability of still remembering the word right now. */
export function retrievability(m: Memory, now: number): number {
  if (m.lastReview === null) return 0
  return scheduler.model.forgettingCurve({ stability: m.stability, difficulty: m.difficulty }, Math.max(0, (now - m.lastReview) / DAY))
}

/** A word counts as due from the start of the local day it falls on. */
export const isDue = (m: Memory, endOfToday: number): boolean => m.due !== null && m.due <= endOfToday

const STEPS = [3, 10, 25, 60]
/** Strength without forgetting: 0 is a new word, 5 is known by heart. */
export function baseStrength(m: Memory): number {
  if (m.lastReview === null) return 0
  return 1 + STEPS.filter((s) => m.stability >= s).length
}
/** What the user sees: overdue words visibly fade by one level. */
export function strength(m: Memory, now: number): number {
  const b = baseStrength(m)
  return b > 1 && retrievability(m, now) < 0.8 ? b - 1 : b
}
