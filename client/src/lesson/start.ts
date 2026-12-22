// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { lesson as playing, busy, report, sheet, state, toasts } from '../store.ts'
import { api } from '../api.ts'
import { open, settleOpen } from './pending.ts'

/** Opens a new lesson. One that was left half-way is settled first: its answers count as reviews. */
export async function startLesson(source: string): Promise<void> {
  const c = state.value?.course
  if (!c || busy.value) return
  if (!c.words) { sheet.value = { kind: 'add' }; return }
  // The next step may hold a chest instead of a lesson.
  if (source === 'path' && c.next === 'chest') { sheet.value = { kind: 'node', pos: c.pathPos }; return }
  busy.value = true
  try {
    await settleOpen()
    const lesson = await api.lesson(c.id, source)
    sheet.value = null
    toasts.value = []
    playing.value = { lesson }
  } catch (e) { report(e) } finally { busy.value = false }
}

export function resumeLesson(): void {
  const o = open.value
  if (!o) return
  sheet.value = null
  toasts.value = []
  playing.value = { lesson: o.lesson, from: o.progress }
}
