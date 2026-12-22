// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Thin wrapper around Telegram.WebApp. Every newer method is guarded by a version check.
interface Haptic { impactOccurred(s: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void; notificationOccurred(t: 'error' | 'success' | 'warning'): void; selectionChanged(): void }
interface WebApp {
  initData: string
  initDataUnsafe: { user?: { id?: number; language_code?: string; allows_write_to_pm?: boolean } }
  colorScheme: 'light' | 'dark'
  platform: string
  isVersionAtLeast(v: string): boolean
  ready(): void; expand(): void; close(): void
  disableVerticalSwipes(): void; enableVerticalSwipes(): void
  enableClosingConfirmation(): void; disableClosingConfirmation(): void
  setHeaderColor(c: string): void; setBackgroundColor(c: string): void; setBottomBarColor(c: string): void
  requestWriteAccess(cb?: (ok: boolean) => void): void
  openTelegramLink(url: string): void
  onEvent(e: string, cb: () => void): void
  BackButton: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void }
  HapticFeedback: Haptic
  /** Since Bot API 9.0. */
  DeviceStorage?: { setItem(k: string, v: string): void; getItem(k: string, cb: (error: unknown, value: string | null) => void): void; removeItem(k: string): void }
}
const raw = (window as unknown as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp
/** The script also defines WebApp in a normal browser, where initData is empty. */
export const tg: WebApp | null = raw?.initData ? raw : null
export const at = (v: string) => !!tg?.isVersionAtLeast(v)

export function boot() {
  if (!tg) return
  tg.ready()
  tg.expand()
  // Lists scroll and tiles are tapped quickly; neither may drag the whole app down.
  if (at('7.7')) tg.disableVerticalSwipes()
}

export function paint(bg: string) {
  if (!tg) return
  try {
    if (at('6.9')) tg.setHeaderColor(bg)
    if (at('6.1')) tg.setBackgroundColor(bg)
    if (at('7.10')) tg.setBottomBarColor(bg)
  } catch { /* old clients accept only theme colours */ }
}

export const guardClose = (on: boolean) => {
  if (!at('6.2')) return
  if (on) tg!.enableClosingConfirmation(); else tg!.disableClosingConfirmation()
}

export const haptic = {
  tap: () => { if (at('6.1')) tg!.HapticFeedback.impactOccurred('light') },
  select: () => { if (at('6.1')) tg!.HapticFeedback.selectionChanged() },
  good: () => { if (at('6.1')) tg!.HapticFeedback.notificationOccurred('success') },
  bad: () => { if (at('6.1')) tg!.HapticFeedback.notificationOccurred('error') },
  big: () => { if (at('6.1')) tg!.HapticFeedback.impactOccurred('heavy') },
}

// The back button in Telegram's header closes whatever was opened last.
const backStack: (() => void)[] = []
const onBack = () => backStack.at(-1)?.()
let bound = false
const syncBack = () => {
  if (!at('6.1')) return
  if (!bound) { tg!.BackButton.onClick(onBack); bound = true }
  if (backStack.length) tg!.BackButton.show(); else tg!.BackButton.hide()
}
export function pushBack(fn: () => void): () => void {
  backStack.push(fn)
  syncBack()
  return () => {
    const i = backStack.lastIndexOf(fn)
    if (i >= 0) backStack.splice(i, 1)
    syncBack()
  }
}
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') onBack() })

/** Tracks the part of the screen that the keyboard leaves free. */
export function watchViewport() {
  const vv = window.visualViewport
  let full = 0
  const set = () => {
    const h = vv?.height ?? window.innerHeight
    full = Math.max(full, h)
    const root = document.documentElement
    root.style.setProperty('--app-h', `${Math.round(h)}px`)
    root.style.setProperty('--app-top', `${Math.round(vv?.offsetTop ?? 0)}px`)
    root.classList.toggle('kb', h < full - 120)
  }
  set()
  vv?.addEventListener('resize', set)
  vv?.addEventListener('scroll', set)
  window.addEventListener('resize', set)
  window.addEventListener('orientationchange', () => { full = 0; setTimeout(set, 300) })
}
