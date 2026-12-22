// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { createHmac, timingSafeEqual } from 'node:crypto'

/** The user of the checks in scripts/public.ts, and the only one the API removes. Telegram gives nobody this number. */
export const CHECK_USER = 1

export interface TgUser { id: number; first_name: string; language_code?: string; allows_write_to_pm?: boolean }

/** Telegram does not renew initData while the app stays open, so it is accepted for a day. */
export const MAX_AGE = 24 * 3600

export type AuthResult = { ok: true; user: TgUser; authDate: number } | { ok: false; reason: 'malformed' | 'signature' | 'expired' }

/**
 * Checks the signature described at
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function validateInitData(initData: string, botToken: string, now = Date.now()): AuthResult {
  if (!initData || initData.length > 8192 || !botToken) return { ok: false, reason: 'malformed' }
  const params = new URLSearchParams(initData)
  const keys = [...params.keys()]
  // A repeated field would make it unclear which value had been signed.
  if (new Set(keys).size !== keys.length) return { ok: false, reason: 'malformed' }
  const hash = params.get('hash') ?? ''
  if (!/^[0-9a-f]{64}$/.test(hash)) return { ok: false, reason: 'malformed' }
  const check = keys.filter((k) => k !== 'hash').sort().map((k) => `${k}=${params.get(k)}`).join('\n')
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest()
  const expected = createHmac('sha256', secret).update(check).digest()
  if (!timingSafeEqual(expected, Buffer.from(hash, 'hex'))) return { ok: false, reason: 'signature' }

  const authDate = Number(params.get('auth_date'))
  const age = now / 1000 - authDate
  if (!Number.isInteger(authDate) || age > MAX_AGE || age < -300) return { ok: false, reason: 'expired' }
  try {
    const u = JSON.parse(params.get('user') ?? '') as TgUser
    if (!Number.isSafeInteger(u.id) || u.id <= 0) return { ok: false, reason: 'malformed' }
    return { ok: true, authDate, user: { id: u.id, first_name: String(u.first_name ?? '').slice(0, 64), language_code: typeof u.language_code === 'string' ? u.language_code : undefined, allows_write_to_pm: u.allows_write_to_pm === true } }
  } catch { return { ok: false, reason: 'malformed' } }
}

/** Produces signed initData; used by tests and by the check of the public address. */
export function signInitData(fields: Record<string, string>, botToken: string): string {
  const check = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join('\n')
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest()
  return new URLSearchParams({ ...fields, hash: createHmac('sha256', secret).update(check).digest('hex') }).toString()
}
