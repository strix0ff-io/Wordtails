// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MAX_AGE, signInitData, validateInitData } from '../server/auth.ts'

const TOKEN = '123456789:' + 'A'.repeat(35)
const NOW = Date.UTC(2026, 5, 1, 12)
const fields = (over: Record<string, string> = {}) => ({
  auth_date: String(NOW / 1000 - 60), query_id: 'AAE', signature: 'abc', user: JSON.stringify({ id: 42, first_name: 'Аня', language_code: 'ru' }), ...over,
})

test('accepts correctly signed data', () => {
  const r = validateInitData(signInitData(fields(), TOKEN), TOKEN, NOW)
  assert.ok(r.ok)
  assert.deepEqual([r.user.id, r.user.first_name, r.user.language_code], [42, 'Аня', 'ru'])
})

test('matches a signature computed independently of the helper', async () => {
  const { createHmac } = await import('node:crypto')
  const key = createHmac('sha256', 'WebAppData').update(TOKEN).digest()
  const user = '{"id":7,"first_name":"A"}'
  const date = NOW / 1000
  const hash = createHmac('sha256', key).update(`auth_date=${date}\nuser=${user}`).digest('hex')
  assert.ok(validateInitData(`user=${encodeURIComponent(user)}&auth_date=${date}&hash=${hash}`, TOKEN, NOW).ok)
})

test('rejects a changed user', () => {
  const p = new URLSearchParams(signInitData(fields(), TOKEN))
  p.set('user', JSON.stringify({ id: 43, first_name: 'Аня' }))
  assert.deepEqual(validateInitData(p.toString(), TOKEN, NOW), { ok: false, reason: 'signature' })
})

test('rejects data signed for another bot, extra fields and repeated fields', () => {
  assert.equal(validateInitData(signInitData(fields(), '1234567:' + 'B'.repeat(35)), TOKEN, NOW).ok, false)
  assert.equal(validateInitData(signInitData(fields(), TOKEN) + '&is_admin=1', TOKEN, NOW).ok, false)
  assert.equal(validateInitData(signInitData(fields(), TOKEN) + '&user=%7B%22id%22%3A1%7D', TOKEN, NOW).ok, false)
})

test('rejects old data and data from the future', () => {
  const old = signInitData(fields({ auth_date: String(NOW / 1000 - MAX_AGE - 10) }), TOKEN)
  assert.deepEqual(validateInitData(old, TOKEN, NOW), { ok: false, reason: 'expired' })
  const future = signInitData(fields({ auth_date: String(NOW / 1000 + 3600) }), TOKEN)
  assert.equal(validateInitData(future, TOKEN, NOW).ok, false)
})

test('rejects missing pieces', () => {
  for (const bad of ['', 'hash=', 'user=%7B%7D&auth_date=1', 'x'.repeat(9000), 'hash=' + 'z'.repeat(64)]) assert.equal(validateInitData(bad, TOKEN, NOW).ok, false)
  assert.equal(validateInitData(signInitData(fields(), TOKEN), '', NOW).ok, false)
  assert.equal(validateInitData(signInitData({ auth_date: String(NOW / 1000) }, TOKEN), TOKEN, NOW).ok, false)
})
