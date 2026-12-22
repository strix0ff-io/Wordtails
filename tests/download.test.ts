// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import './offline.ts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { download } from '../scripts/download.ts'

test('a downloaded program is kept only when it is the expected one', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))
  const file = path.join(dir, 'bin', 'tool')
  const body = Buffer.alloc(300_000, 'program')
  t.mock.method(globalThis, 'fetch', async () => new Response(body))
  await assert.rejects(download('https://example.org/tool', file, '0'.repeat(64)), /checksum/)
  assert.deepEqual(fs.readdirSync(path.dirname(file)), [])
  await download('https://example.org/tool', file, createHash('sha256').update(body).digest('hex'))
  assert.deepEqual(fs.readFileSync(file), body)
  t.mock.method(globalThis, 'fetch', async () => new Response('no', { status: 404 }))
  await assert.rejects(download('https://example.org/tool', file + '2', '0'), /404/)
})
