// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { locale, type Lang } from '../i18n/index.ts'
import type { Mood, Who } from '../types.ts'

// One scene opens at the end of every unit, in order, and a special one on round days of the
// streak. {word} stands for a word the user has just practised.
export interface Scene { title: string; lines: [Who, Mood, string][] }
export type Story = Record<string, Scene>

export const MILESTONES = [7, 30, 50, 100, 200, 365]
/** Chapters in the order in which they are told. */
export const CHAPTERS = [
  'letter', 'headphones', 'pencil', 'button', 'handwriting', 'postcards', 'thunder', 'mistake', 'bell',
  'second', 'suspects', 'tape', 'confession', 'answer', 'sign', 'sick', 'goodDog', 'address',
]
export const nextScene = (seen: string[]): string | null => CHAPTERS.find((id) => !seen.includes(id)) ?? null
/** A streak that came back or was frozen may jump over the exact number, so the last one passed counts too. */
export function milestoneOf(streak: number, seen: string[]): string | null {
  const day = MILESTONES.filter((d) => streak >= d && streak <= d + 2).at(-1)
  return day && !seen.includes(`day${day}`) ? `day${day}` : null
}
export const sceneOf = (lang: Lang, id: string): Scene | undefined => locale(lang).story[id]
