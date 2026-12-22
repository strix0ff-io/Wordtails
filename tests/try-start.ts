// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// The last step of the workflow on GitHub: node tests/try-start.ts, only in a fresh checkout without an app.
// Fetches the real cloudflared for this system and asks for its version, which opens no tunnel.
// Then runs start, status and stop here in the project, with the stand-in from project.ts.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fetchTunnel } from '../scripts/download.ts'
import { tunnelFile, tunnelFor, TUNNEL_VERSION } from '../server/platform.ts'
import { alive, freePort, Project, until } from './project.ts'

const root = path.resolve(import.meta.dirname, '..')
for (const f of ['.env', 'data', 'bin']) if (fs.existsSync(path.join(root, f))) throw new Error(`${f} exists: this is only for a fresh checkout`)

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))
const program = path.join(dir, path.basename(tunnelFile(process.platform)))
await fetchTunnel(tunnelFor(process.platform, process.arch)!, program)
if (process.platform !== 'win32') fs.chmodSync(program, 0o755)
const version = execFileSync(program, ['--version'], { encoding: 'utf8' })
console.log(version.trim())
assert.ok(version.includes(TUNNEL_VERSION))
fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10 })

const p = new Project(root, await freePort()).standIn()
try {
  const start = await p.npm('start')
  console.log(start.said)
  assert.equal(start.code, 0, p.log())
  const s = p.state()!
  const status = await p.npm('run', 'status')
  console.log(status.said)
  assert.equal(status.code, 0)
  const stop = await p.npm('stop')
  console.log(stop.said)
  assert.equal(stop.code, 0)
  await until('every process is gone', () => ![s.supervisor, s.app!, s.tunnel!].some(alive), 10)
  console.log('Started, asked and stopped. No process is left.')
} finally {
  await p.clean(false)
  for (const f of ['tunnel.js', tunnelFile(process.platform)]) fs.rmSync(path.join(root, f), { force: true, maxRetries: 10 })
}
