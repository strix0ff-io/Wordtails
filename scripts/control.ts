// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// How "npm stop" and "npm run status" reach the supervisor without signals and process numbers:
// over a named pipe on Windows and a socket in data/ elsewhere. Whoever answers there is the
// supervisor of this folder; when it ends, however that happens, nobody answers any more. A web
// page cannot open either, and neither can another user of this computer.
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { controlAddress } from '../server/platform.ts'
import { removeFile } from '../server/files.ts'

export const ROOT = path.resolve(import.meta.dirname, '..')
// The address of the socket is relative. On Windows the same folder can be written in several ways.
process.chdir(ROOT)
const ADDRESS = controlAddress(process.platform, fs.realpathSync.native(ROOT))
const HELLO = 'wordtails supervisor\n'

/** Answers whoever asks, and stops when told to. Fails if there is another supervisor already. */
export async function listen(stop: () => void): Promise<net.Server> {
  if (await ask() !== 'nobody') throw new Error('another supervisor is running in this folder')
  if (process.platform !== 'win32') removeFile(ADDRESS) // left behind by one that was killed
  const server = net.createServer((s) => {
    let said = ''
    s.setEncoding('utf8').setTimeout(5000, () => s.destroy()).on('error', () => undefined)
    s.on('data', (d: string) => {
      said += d
      if (said === 'stop\n') { s.setTimeout(0); stop() } else if (said.length > 20) s.destroy()
    })
    s.write(HELLO)
  })
  await new Promise<void>((go, fail) => { server.once('error', fail).listen(ADDRESS, () => { server.off('error', fail).on('error', () => undefined); go() }) })
  return server
}

/** Who answers at the address of this folder. "denied": somebody this user may not talk to, such as an app started as administrator. */
export function ask(message?: 'stop'): Promise<'supervisor' | 'nobody' | 'denied'> {
  return new Promise((done) => {
    let heard = ''
    const s = net.connect(ADDRESS)
    const end = (r: 'supervisor' | 'nobody' | 'denied') => { s.destroy(); done(r) }
    s.setEncoding('utf8').setTimeout(5000, () => end('supervisor')) // connected, only busy
    s.on('error', (e: NodeJS.ErrnoException) => end(e.code === 'EPERM' || e.code === 'EACCES' ? 'denied' : 'nobody')).on('close', () => done('nobody'))
    s.on('data', (d: string) => {
      heard += d
      if (heard !== HELLO) { if (!HELLO.startsWith(heard)) end('nobody'); return }
      if (message) s.write(`${message}\n`, () => end('supervisor')); else end('supervisor')
    })
  })
}
