// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Local entry for trying the app in a desktop browser without Telegram.
// This file is never loaded by the production process: it listens on the loopback interface,
// uses its own database in data-dev/, and the tunnel points to another port.
import fs from 'node:fs'
import path from 'node:path'
import { log, ROOT } from './config.ts'
import { createServer, loadAssets } from './http.ts'
import { createStore } from './setup.ts'

const PORT = Number(process.env.DEV_PORT ?? 8790)
const DATA = process.env.DEV_DATA ?? path.join(ROOT, 'data-dev')

// Moves the clock, so that streaks and reviews can be tried without waiting for tomorrow.
let offset = 0
const store = createStore(DATA, path.join(ROOT, 'data-dev', 'tts'), () => Date.now() + offset)
const { db } = store

// Compressing the whole build takes a while, so it is done again only after a new one.
let built = { at: -1, assets: new Map() as ReturnType<typeof loadAssets> }
const assets = () => {
  const at = fs.statSync(path.join(ROOT, 'dist', 'index.html'), { throwIfNoEntry: false })?.mtimeMs ?? 0
  if (at !== built.at) built = { at, assets: loadAssets(path.join(ROOT, 'dist')) }
  return built.assets
}
const server = createServer({
  store,
  assets,
  authenticate: (req) => {
    const proxied = Object.keys(req.headers).some((h) => h.startsWith('cf-') || h.startsWith('x-forwarded'))
    const host = (req.headers.host ?? '').split(':')[0]
    if (proxied || (host !== 'localhost' && host !== '127.0.0.1')) return { ok: false, reason: 'signature' }
    const [, id, lang] = /^dev (\d+) ([\w-]+)$/.exec(req.headers.authorization ?? '') ?? []
    if (!id) return { ok: false, reason: 'malformed' }
    const days = Number(req.headers['x-dev-days'] ?? 0)
    offset = (Number.isFinite(days) ? days : 0) * 86_400_000
    return { ok: true, authDate: 0, user: { id: Number(id), first_name: 'Dev', language_code: lang } }
  },
})
// Puts things where a test needs them: a step of the path, scenes and rooms, a friend.
server.prependListener('request', (req) => {
  if (req.url === '/api/dev/gift') {
    req.url = '/api/state'
    const g = JSON.parse(decodeURIComponent(String(req.headers['x-dev-gift'] ?? '{}'))) as { user: number; scenes?: unknown; owned?: unknown; friend?: number; name?: string }
    if (g.scenes) db.prepare('UPDATE users SET scenes = ?, owned = ? WHERE id = ?').run(JSON.stringify(g.scenes), JSON.stringify(g.owned ?? []), g.user)
    if (g.friend) { store.ensureUser(g.friend, decodeURIComponent(g.name ?? ''), 'en'); store.acceptFriend(g.friend, store.inviteFriend(g.user)) }
  }
  if (req.url !== '/api/dev/path') return
  req.url = '/api/state'
  const pos = Number(req.headers['x-dev-path'])
  if (Number.isInteger(pos)) db.prepare('UPDATE courses SET path_pos = ?').run(pos)
})
server.listen(PORT, '127.0.0.1', () => log(`dev server: http://localhost:${PORT}/?dev=1`))
