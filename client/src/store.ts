// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { computed, effect, signal } from '@preact/signals'
import type { AppState, Award } from '../../shared/api.ts'
import type { Quest } from '../../shared/economy.ts'
import { dict, isLoaded, languageName, type Lang } from '../../shared/i18n/index.ts'
import { fill, linesFor, type Moment } from '../../shared/lines/index.ts'
import type { Lesson, Who } from '../../shared/types.ts'
import { ApiError, api } from './api.ts'
import type { Progress } from './lesson/pending.ts'
import { announceLang, guess, loadLocale } from './locale.ts'
import { muted } from './sound.ts'
import { paint, tg } from './tg.ts'

export const state = signal<AppState | null>(null)
export const failure = signal<'offline' | 'expired' | 'outside' | null>(null)

/** The language on the screen. It changes only when the texts of the next one have arrived. */
export const lang = signal<Lang>(guess)
export const t = computed(() => dict(lang.value))
/** Names of course languages in the language of the app. */
export const nameOf = (code: string) => languageName(code, lang.value)

/** Gets the texts for a state before it is shown, so that no screen appears in another language first. */
async function speak(l: Lang): Promise<void> {
  if (l !== lang.value || !isLoaded(l)) { await loadLocale(l); lang.value = l }
}
/** Chosen in the settings: it is saved only once its texts are there. */
export async function chooseLang(l: Lang): Promise<void> {
  busy.value = true
  try { await loadLocale(l) } catch { busy.value = false; toast(t.value.errors.langFailed, 'cross'); return }
  await act(() => api.settings({ lang: l }))
}

// ---------------------------------------------------------------- navigation

export type Tab = 'path' | 'words' | 'quests' | 'shop' | 'me'
export const tab = signal<Tab>('path')
export type Sheet = { kind: 'courses' } | { kind: 'newCourse' } | { kind: 'add'; mode?: 'one' | 'list' } | { kind: 'word'; id: number } | { kind: 'settings' } | { kind: 'streak' } | { kind: 'node'; pos: number } | { kind: 'resume' } | { kind: 'unit'; unit: number } | { kind: 'goal' }
export const sheet = signal<Sheet | null>(null)
/** The lesson on the screen; `from` continues one that was interrupted. */
export const lesson = signal<{ lesson: Lesson; from?: Progress } | null>(null)
export const busy = signal(false)

export interface Toast { id: number; text: string; icon?: 'button' | 'check' | 'cross'; who?: Who }
export const toasts = signal<Toast[]>([])
let toastId = 0
export function toast(text: string, icon?: Toast['icon'], who?: Who) {
  const id = ++toastId
  toasts.value = [...toasts.value.slice(-1), { id, text, icon, who }]
  setTimeout(() => { toasts.value = toasts.value.filter((x) => x.id !== id) }, 3200)
}

// ---------------------------------------------------------------- talking to the server

export function report(e: unknown) {
  const code = e instanceof ApiError ? e.code : 'server'
  if (code === 'expired' || code === 'unauthorized') failure.value = 'expired'
  else if (code === 'offline' && !state.value) failure.value = 'offline'
  else toast({ offline: t.value.errors.offlineTitle, 'too-many-words': t.value.errors.tooMany, 'no-chat': t.value.errors.noBot, 'has-friend': t.value.errors.hasFriend, 'slow-down': t.value.errors.slow, 'no-course': t.value.errors.gone, 'no-lesson': t.value.errors.gone, 'no-word': t.value.errors.gone }[code] ?? t.value.errors.server, 'cross')
  if (!(e instanceof ApiError)) console.error(e)
  // What is on the screen is older than what has happened on another phone.
  if (code === 'no-course' || code === 'no-word') void refresh()
}
/** Runs a request that answers with the new state. Returns false when it failed. */
export async function act(run: () => Promise<AppState>): Promise<boolean> {
  busy.value = true
  try { const s = await run(); await speak(s.user.lang); state.value = s; return true } catch (e) { report(e); return false } finally { busy.value = false }
}
export async function refresh() {
  try { const s = await api.state(); await speak(s.user.lang); state.value = s; failure.value = null } catch (e) { report(e) }
}
/** Rewards earned outside a lesson are announced right away. */
export function announce(quests: Quest[], awards: Award[]) {
  for (const q of quests) toast(`${t.value.quests.finished} +${q.reward}`, 'button', 'fox')
  for (const a of awards) toast(`${t.value.ach[a.key]![0]} +${a.reward}`, 'button', 'cat')
}

// ---------------------------------------------------------------- theme

const scheme = signal<'light' | 'dark'>(tg?.colorScheme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
tg?.onEvent('themeChanged', () => { scheme.value = tg!.colorScheme })
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => { if (!tg) scheme.value = e.matches ? 'dark' : 'light' })
export const theme = computed(() => { const own = state.value?.user.theme; return own && own !== 'auto' ? own : scheme.value })
effect(() => {
  document.documentElement.dataset.theme = theme.value
  paint(theme.value === 'dark' ? '#16202B' : '#FFFFFF')
})
effect(() => announceLang(lang.value))
effect(() => { muted.value = state.value ? !state.value.user.sound : false })

// ---------------------------------------------------------------- what characters say

/** Every line of a pool is used once before any of them returns, also across visits. */
export function line(who: Who, moment: Moment, vars?: Record<string, string | number>): string {
  const pool = linesFor(lang.value, who, moment)
  if (!pool.length) return ''
  const key = `said:${who}:${moment}`
  let said: number[] = []
  try { said = (JSON.parse(localStorage.getItem(key) ?? '[]') as number[]).filter((i) => i < pool.length) } catch { /* start afresh */ }
  if (said.length >= pool.length) said = said.slice(-1)
  const free = pool.map((_, i) => i).filter((i) => !said.includes(i))
  const pick = free[Math.floor(Math.random() * free.length)] ?? 0
  try { localStorage.setItem(key, JSON.stringify([...said, pick])) } catch { /* private mode */ }
  return fill(pool[pick]!, vars)
}
