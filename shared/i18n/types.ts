// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { ui } from '../locales/ru/ui.ts'
import type { Pos } from '../fallback.ts'
import type { Lines } from '../lines/types.ts'
import type { Story } from '../story/index.ts'
import type { Theme } from '../themes.ts'

/** The Russian texts define which strings exist. Function types widen, so that other languages may ignore or reuse arguments freely. */
export type Dict = typeof ui

/** Everything the app says in one language. The phone loads exactly one of these. */
export interface Locale {
  ui: Dict
  lines: Lines
  story: Story
  /** Names of all course languages in this one, as they stand in a list. */
  languages: Record<string, string>
}
/** What is needed to teach words with translations into a language. Only the server has it. */
export interface Teaching {
  /** The words of shared/themes.ts in the same order, in their dictionary form. */
  themes: Record<Theme, string[]>
  /** Common words that stand in as wrong translations. */
  options: Record<Pos, string[]>
}
