// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Small things that must survive closing the app. The browser's storage belongs to the address the
// app was opened from, and that address changes with every restart of the tunnel. Telegram keeps
// a storage of its own for the bot, so newer versions get a second copy there.
import { account } from './api.ts'
import { at, tg } from './tg.ts'

const name = (key: string) => `${key}:${account}`
const device = () => (at('9.0') ? tg!.DeviceStorage : undefined)

export function keep(key: string, value: unknown): void {
  const text = JSON.stringify(value)
  try { localStorage.setItem(name(key), text) } catch { /* private mode */ }
  try { device()?.setItem(name(key), text) } catch { /* the first copy is enough */ }
}
export function forget(key: string): void {
  try { localStorage.removeItem(name(key)) } catch { /* private mode */ }
  try { device()?.removeItem(name(key)) } catch { /* nothing there */ }
}
const parse = <T>(s: string | null | undefined): T | null => { try { return s ? (JSON.parse(s) as T) : null } catch { return null } }
/** What this address remembers; enough for everything that happens after the start. */
export function recall<T>(key: string): T | null {
  try { return parse<T>(localStorage.getItem(name(key))) } catch { return null }
}
/** Looks into both places. Used once, when the app opens. */
export function recallAnywhere<T>(key: string): Promise<T | null> {
  const near = recall<T>(key)
  const far = device()
  if (near !== null || !far) return Promise.resolve(near)
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 1500)
    try { far.getItem(name(key), (_, value) => { clearTimeout(timer); resolve(parse<T>(value)) }) } catch { clearTimeout(timer); resolve(null) }
  })
}
