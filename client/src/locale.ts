// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// The texts of one language are a file of their own; only the one in use is loaded.
import { defaultLang, INTERFACE, isLang, isLoaded, register, type Lang, type Locale } from '../../shared/i18n/index.ts'
import { ApiError } from './api.ts'
import { tg } from './tg.ts'

const files = import.meta.glob<{ locale: Locale }>('../../shared/locales/*/index.ts')
/** Addresses of these files, written into the page by vite.config.ts, which also starts loading the likely one. */
const addresses = (window as unknown as { texts?: Record<string, string> }).texts ?? {}
/** Longer than this and it is better to say that something is wrong. */
const PATIENCE = 20_000

const remembered = (() => { try { return localStorage.getItem('lang') } catch { return null } })()
/** The language until the server has told which one was chosen: the one of last time, or that of Telegram. */
export const guess: Lang = isLang(remembered) ? remembered : defaultLang(tg?.initDataUnsafe.user?.language_code ?? new URLSearchParams(location.search).get('lang') ?? navigator.language)

const loading = new Map<Lang, Promise<void>>()
let tries = 0
/** Resolves when the texts are there. Fails like a request without a connection, and can be asked again. */
export function loadLocale(lang: Lang): Promise<void> {
  if (isLoaded(lang)) return Promise.resolve()
  let job = loading.get(lang)
  if (!job) {
    // A browser may remember that a file was missing, so the next try gets an address of its own.
    const again = tries++ && addresses[lang] ? import(/* @vite-ignore */ `${addresses[lang]}?${tries}`) as Promise<{ locale: Locale }> : files[`../../shared/locales/${lang}/index.ts`]!()
    const late = new Promise<never>((_, no) => setTimeout(() => no(new Error('late')), PATIENCE))
    job = Promise.race([again, late]).then((m) => { register(lang, m.locale) }, () => { throw new ApiError('offline') }).finally(() => loading.delete(lang))
    loading.set(lang, job)
  }
  return job
}

/** What the page itself has to know about its language: fonts, hyphenation, direction. */
export function announceLang(lang: Lang): void {
  const root = document.documentElement
  root.lang = tagOf(lang)
  root.dir = 'rtl' in INTERFACE[lang] ? 'rtl' : 'ltr'
  try { localStorage.setItem('lang', lang) } catch { /* private mode */ }
}
/** The tag browsers choose the right shapes of characters by. */
export const tagOf = (code: string): string => (code === 'zh' ? 'zh-Hans' : code)
