// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { AddResult, AppState, FinishResponse, Lookup, NewWord, Phrase, WordView } from '../../shared/api.ts'
import type { Answer, Lesson } from '../../shared/types.ts'
import { tg } from './tg.ts'

export class ApiError extends Error {
  code: string
  constructor(code: string) { super(code); this.code = code }
}

// The development login is answered only by server/dev.ts, which listens on this machine alone.
const params = new URLSearchParams(location.search)
const dev = !tg && location.hostname === 'localhost' ? params.get('dev') : null
/** Keeps what is stored on the phone apart when several accounts share one app. */
export const account = String(tg?.initDataUnsafe.user?.id ?? dev ?? 'nobody')
export const hasIdentity = !!tg || !!dev
const devDays = () => sessionStorage.getItem('days') ?? params.get('days') ?? '0'
const headers = (): Record<string, string> => ({
  authorization: tg ? `tma ${tg.initData}` : `dev ${dev} ${params.get('lang') ?? 'ru'}`,
  'x-timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
  ...(dev ? { 'x-dev-days': devDays() } : {}),
})

/** AbortSignal.timeout is missing in older WebViews. */
function timeout(ms: number): AbortSignal {
  const c = new AbortController()
  setTimeout(() => c.abort(), ms)
  return c.signal
}

async function call<T>(method: string, path: string, body?: unknown, ms = 25_000): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/${path}`, {
      method, headers: { ...headers(), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body), signal: timeout(ms),
    })
  } catch { throw new ApiError('offline') }
  // 5xx without JSON comes from the tunnel while the server restarts.
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null
  if (!res.ok || !data) throw new ApiError(data?.error ?? 'offline')
  return data
}

/** Asks again, quietly, when an answer got lost. Null when it never came or nobody waits for it any more. */
export async function patiently<T>(ask: () => Promise<T>, wanted: () => boolean, good: (r: T) => boolean = () => true): Promise<T | null> {
  let last: T | null = null
  for (const wait of [0, 1000, 2500]) {
    if (wait) await new Promise((go) => setTimeout(go, wait))
    if (!wanted()) return null
    try { last = await ask(); if (good(last)) return last } catch { /* the next try may work */ }
  }
  return last
}

export const api = {
  state: () => call<AppState>('GET', 'state'),
  settings: (s: Record<string, unknown>) => call<AppState>('POST', 'settings', s),
  dismissNotice: () => call<AppState>('POST', 'notice', {}),
  createCourse: (lang: string, base: string) => call<AppState>('POST', 'courses', { lang, base }),
  selectCourse: (id: number) => call<AppState>('POST', `courses/${id}/select`, {}),
  restoreCourse: (id: number) => call<AppState>('POST', `courses/${id}/restore`, {}),
  exportWords: () => call<{ ok: true }>('POST', 'export', {}),
  deleteCourse: (id: number) => call<AppState>('DELETE', `courses/${id}`),
  words: (id: number) => call<{ words: WordView[] }>('GET', `courses/${id}/words`).then((r) => r.words),
  addWords: (id: number, words: NewWord[]) => call<AddResult>('POST', `courses/${id}/words`, { words }),
  lookup: (id: number, q: string) => call<Lookup>('GET', `courses/${id}/suggest?q=${encodeURIComponent(q)}`, undefined, 12_000),
  phrases: (id: number, q: string) => call<{ phrases: Phrase[] }>('GET', `courses/${id}/phrases?q=${encodeURIComponent(q)}`),
  article: (id: number, q: string) => call<{ article: string | null }>('GET', `courses/${id}/article?q=${encodeURIComponent(q)}`),
  snooze: (id: number, on: boolean) => call<AppState>('POST', `words/${id}/snooze`, { on }),
  learnNext: (id: number, on: boolean) => call<AppState>('POST', `words/${id}/next`, { on }),
  updateWord: (id: number, w: Partial<NewWord>) => call<AppState>('PATCH', `words/${id}`, w),
  deleteWords: (ids: number[]) => call<AppState>('POST', 'words/delete', { ids }),
  undo: (course: number, batch: number) => call<{ undone: number; state: AppState }>('POST', `courses/${course}/undo`, { batch }),
  shareWords: (course: number, ids: number[]) => call<{ url: string; count: number }>('POST', `courses/${course}/share`, { ids }),
  inviteFriend: () => call<{ url: string }>('POST', 'friend/invite', {}),
  leaveFriend: () => call<AppState>('DELETE', 'friend'),
  deleteWord: (id: number) => call<AppState>('DELETE', `words/${id}`),
  lesson: (courseId: number, source: string) => call<{ lesson: Lesson }>('POST', `courses/${courseId}/lesson`, { source }).then((r) => r.lesson),
  finish: (lessonId: string, answers: Answer[]) => call<FinishResponse>('POST', 'finish', { lessonId, answers }),
  abandon: (lessonId: string, answers: Answer[], at: number) => call<AppState>('POST', 'abandon', { lessonId, answers, at }),
  chest: (id: number) => call<{ reward: number; state: AppState }>('POST', `courses/${id}/chest`, {}),
  buy: (item: string) => call<AppState>('POST', 'shop/buy', { item }),
  wear: (who: string, slot: string, item: string | null) => call<AppState>('POST', 'shop/wear', { who, slot, item }),
  trial: (id: number) => call<{ lesson: Lesson }>('POST', `courses/${id}/trial`, {}).then((r) => r.lesson),
  theme: (id: number, name: string) => call<{ words: NewWord[] }>('GET', `courses/${id}/theme?name=${name}`).then((r) => r.words),
  nameUnit: (id: number, unit: number, name: string) => call<AppState>('POST', `courses/${id}/unit`, { unit, name }),
  /** Negative ids are the sample words of the first minute, which belong to the course and not to the list. */
  audio: async (wordId: number, course = 0): Promise<ArrayBuffer> => {
    const res = await fetch(wordId < 0 ? `/api/courses/${course}/sample/${-wordId}/audio` : `/api/words/${wordId}/audio`, { headers: headers(), signal: timeout(9000) })
    if (!res.ok) throw new ApiError('no-audio')
    return res.arrayBuffer()
  },
}
