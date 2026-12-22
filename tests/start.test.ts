// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import './offline.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findToken } from '../server/config.ts'
// @ts-expect-error plain JavaScript without types, so that an older Node can read it
import { oldNode } from '../scripts/requirements.js'

const TOKEN = '123456789:' + 'A'.repeat(35)

test('a missing and a malformed token are told apart, and the rest of .env is never taken for one', () => {
  for (const env of [`TELEGRAM_BOT_TOKEN=${TOKEN}`, `# mine\r\nTELEGRAM_BOT_TOKEN = "${TOKEN}"\r\n`, `export TELEGRAM_BOT_TOKEN='${TOKEN}'\nX=1`]) assert.deepEqual(findToken(env), { token: TOKEN, state: 'ok' })
  for (const env of ['', 'X=1', 'TELEGRAM_BOT_TOKEN=', 'TELEGRAM_BOT_TOKEN=\nX=1', '#TELEGRAM_BOT_TOKEN=1', 'TELEGRAM_BOT_TOKEN=""']) assert.equal(findToken(env).state, 'missing', env)
  for (const env of ['TELEGRAM_BOT_TOKEN=123456:ABC...', `TELEGRAM_BOT_TOKEN=${TOKEN} x`, 'TELEGRAM_BOT_TOKEN=token']) assert.deepEqual(findToken(env), { token: null, state: 'malformed' }, env)
})

test('an older Node is told so before it meets a file it cannot read', () => {
  assert.equal(oldNode('24.0.0'), null)
  assert.match(oldNode('22.18.0'), /Node\.js 24 or newer is needed, this is 22\.18\.0/)
})
