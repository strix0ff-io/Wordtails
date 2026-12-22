// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { locale, type Lang } from '../i18n/index.ts'
import type { Who } from '../types.ts'
import { isolate, isRtlText } from '../text.ts'
import type { Extra, Lines, Moment } from './types.ts'

export type { Lines, Moment } from './types.ts'

export const linesFor = (lang: Lang, who: Who, moment: Moment): string[] => locale(lang).lines[who][moment] ?? []
/** Characters who have something to say at this moment. */
export const speakers = (lang: Lang, moment: Moment): Who[] =>
  (['dog', 'cat', 'fox', 'hedgehog'] as const).filter((w) => linesFor(lang, w, moment).length)

export const fill = (s: string, vars: Record<string, string | number> = {}) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? isolate(String(vars[k]), isRtlText(s)) : m))

/** A language may spread its lines over two files. */
export function withMore(main: Lines, more: Extra): Lines {
  const out = structuredClone(main)
  for (const who of Object.keys(more) as Who[]) for (const [moment, list] of Object.entries(more[who]) as [Moment, string[]][]) out[who][moment] = [...(out[who][moment] ?? []), ...list]
  return out
}
