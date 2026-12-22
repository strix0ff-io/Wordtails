// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { isolate } from '../text.ts'
import { INTERFACE } from './list.ts'
import type { Dict, Locale } from './types.ts'

export type { Dict, Locale, Teaching } from './types.ts'
export { INTERFACE } from './list.ts'

export type Lang = keyof typeof INTERFACE
export const UI_LANGS = Object.keys(INTERFACE) as Lang[]
export const isLang = (x: unknown): x is Lang => typeof x === 'string' && Object.hasOwn(INTERFACE, x)
/** Written from right to left. */
export const isRtlLang = (lang: Lang): boolean => 'rtl' in INTERFACE[lang]

// The server knows all languages (../locales/index.ts), the phone loads the one it needs (client/src/locale.ts).
const loaded = new Map<Lang, Locale>()
export const register = (lang: Lang, locale: Locale): void => { loaded.set(lang, { ...locale, ui: isolating(locale.ui, isRtlLang(lang)) }) }
const apart = (a: unknown, rtl: boolean): unknown => (typeof a === 'string' ? isolate(a, rtl) : a && typeof a === 'object' ? Object.fromEntries(Object.entries(a).map(([k, v]) => [k, apart(v, rtl)])) : a)
/** The same texts, with words of the other direction kept apart wherever they are inserted. */
function isolating<T>(x: T, rtl: boolean): T {
  if (typeof x === 'function') return ((...args: unknown[]) => (x as unknown as (...a: unknown[]) => unknown)(...args.map((a) => apart(a, rtl)))) as T
  if (Array.isArray(x)) return x.map((y) => isolating(y as unknown, rtl)) as T
  return x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, isolating(v as unknown, rtl)])) as T : x
}
export const isLoaded = (lang: Lang): boolean => loaded.has(lang)
export function locale(lang: Lang): Locale {
  const l = loaded.get(lang)
  if (!l) throw new Error(`Texts not loaded: ${lang}`)
  return l
}
export const dict = (lang: Lang): Dict => locale(lang).ui
/** "Spanish", "Испанский": the name of a course language in the language of the interface. */
export const languageName = (code: string, lang: Lang): string => locale(lang).languages[code] ?? code

/** Languages in which Russian is the likelier second one when the app does not speak them. */
const TO_RUSSIAN = ['be', 'kk', 'ky', 'uz', 'tg', 'hy', 'az']
/** "es-419" and "zh-hans" belong to "es" and "zh"; traditional characters are no reason to show English. */
export function defaultLang(telegramCode: string | undefined): Lang {
  const code = (telegramCode ?? '').toLowerCase().split(/[-_]/)[0]!
  if (isLang(code)) return code
  return TO_RUSSIAN.includes(code) ? 'ru' : 'en'
}
