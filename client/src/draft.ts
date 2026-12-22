// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Whatever has been typed into "Add words" stays there until it is saved, also when the sheet is
// closed by accident or the app goes away.
import { signal } from '@preact/signals'
import { EMPTY, type Draft } from '../../shared/draft.ts'
import { forget, keep, recall } from './vault.ts'

const drafts = signal<Record<number, Draft>>({})
const key = (course: number) => `draft-${course}`
export const draftOf = (course: number): Draft => drafts.value[course] ?? recall<Draft>(key(course)) ?? EMPTY
export function setDraft(course: number, change: Partial<Draft>): void {
  const next = { ...EMPTY, ...draftOf(course), ...change }
  drafts.value = { ...drafts.value, [course]: next }
  if (Object.values(next).some((x) => typeof x === 'string' && x)) keep(key(course), next); else forget(key(course))
}
