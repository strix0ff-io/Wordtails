// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Work done on the phone is never lost. A finished lesson waits here until the server has
// confirmed it, and a lesson left half-way waits until the end of the day to be continued.
import { signal } from '@preact/signals'
import type { FinishResponse } from '../../../shared/api.ts'
import type { Answer, Exercise, Lesson } from '../../../shared/types.ts'
import { api, ApiError } from '../api.ts'
import { state } from '../store.ts'
import { forget, keep, recall, recallAnywhere } from '../vault.ts'

// ---------------------------------------------------------------- waiting for the server

const KEY = 'pending-lessons'
interface Pending {
  lessonId: string
  answers: Answer[]
  /** Set for a lesson that was given up: the time of its last answer. */
  droppedAt?: number
}
const read = (): Pending[] => recall<Pending[]>(KEY) ?? []
const write = (p: Pending[]) => { if (p.length) keep(KEY, p); else forget(KEY) }
const put = (p: Pending) => write([...read().filter((x) => x.lessonId !== p.lessonId), p])
const drop = (id: string) => write(read().filter((x) => x.lessonId !== id))
/** The server has refused it for good, so keeping it would not help. */
export const hopeless = (e: unknown) => !(e instanceof ApiError && ['offline', 'expired', 'unauthorized', 'server', 'slow-down'].includes(e.code))

async function deliver<T>(p: Pending, send: () => Promise<T>): Promise<T> {
  put(p)
  for (let tries = 0; ; tries++) {
    try {
      const r = await send()
      drop(p.lessonId)
      return r
    } catch (e) {
      if (hopeless(e)) drop(p.lessonId)
      if (!(e instanceof ApiError && e.code === 'offline') || tries >= 2) throw e
      await new Promise((r) => setTimeout(r, 900 * (tries + 1)))
    }
  }
}
export function submit(p: Pending): Promise<FinishResponse> {
  if (open.value?.lesson.id === p.lessonId) clearOpen()
  return deliver(p, () => api.finish(p.lessonId, p.answers))
}
async function flushPending() {
  for (const p of read()) {
    try { state.value = p.droppedAt ? await api.abandon(p.lessonId, p.answers, p.droppedAt) : (await api.finish(p.lessonId, p.answers)).state; drop(p.lessonId) } catch (e) { if (hopeless(e)) drop(p.lessonId) }
  }
}

// ---------------------------------------------------------------- waiting to be continued

const LESSON = 'open-lesson'
const PROGRESS = 'open-progress'
export interface Progress {
  lessonId: string
  answers: Answer[]
  /** Exercises that were missed and come back at the end. */
  again: { ex: Exercise; attempt: number }[]
  pos: number
  combo: number
  spent: number
  at: number
  /** End of the local day the lesson belongs to. */
  until: number
}
export interface OpenLesson { lesson: Lesson; progress: Progress }
/** The unfinished lesson of today, if there is one. */
export const open = signal<OpenLesson | null>(null)

export function saveOpen(lesson: Lesson, progress: Progress): void {
  if (recall<Lesson>(LESSON)?.id !== lesson.id) keep(LESSON, lesson)
  keep(PROGRESS, progress)
  open.value = { lesson, progress }
}
export function clearOpen(): void { open.value = null; forget(LESSON); forget(PROGRESS) }

/** Gives the lesson up: the answers already given still count as reviews. */
export async function settleOpen(): Promise<boolean> {
  const o = open.value
  if (!o) return false
  clearOpen()
  const p: Pending = { lessonId: o.lesson.id, answers: o.progress.answers, droppedAt: o.progress.at }
  try { state.value = await deliver(p, () => api.abandon(p.lessonId, p.answers, o.progress.at)); return true } catch { return false }
}

/**
 * Called when the app opens or comes back. Answers true when an old lesson was settled because
 * its day is over.
 */
export async function catchUp(): Promise<boolean> {
  if (open.value === null) {
    const [lesson, progress] = [await recallAnywhere<Lesson>(LESSON), await recallAnywhere<Progress>(PROGRESS)]
    if (lesson && progress && progress.lessonId === lesson.id) open.value = { lesson, progress }
  }
  const waiting = await recallAnywhere<Pending[]>(KEY)
  if (waiting?.length && !read().length) write(waiting)
  const late = open.value && Date.now() >= open.value.progress.until ? await settleOpen() : false
  await flushPending()
  return late
}
