// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Production entry: HTTP server and bot in one process, because SQLite is opened exclusively.
import fs from 'node:fs'
import path from 'node:path'
import { validateInitData } from './auth.ts'
import { Bot } from './bot.ts'
import { LANG_DATA, log, readToken, ROOT, tokenState } from './config.ts'
import { backup } from './db.ts'
import { createServer, loadAssets } from './http.ts'
import { createStore } from './setup.ts'

// Words, names and backups are nobody else's business on this computer either.
// Windows knows no such mask: there the rights of the project folder count.
process.umask(0o077)

const PORT = Number(process.env.PORT ?? 8787)
const DATA = path.join(ROOT, 'data')

const store = createStore(DATA, path.join(DATA, 'tts'))
const { db } = store
const assets = loadAssets(path.join(ROOT, 'dist'))
let token = readToken()
let bot: Bot | null = null

const server = createServer({
  store,
  assets: () => assets,
  authenticate: (req) => {
    const m = /^tma (.+)$/s.exec(req.headers.authorization ?? '')
    return validateInitData(m?.[1] ?? '', token ?? '')
  },
  sendWords: async (userId) => (bot ? bot.sendWords(userId) : false),
  ready: () => { db.prepare('SELECT 1').get(); return assets.has('/index.html') },
})
server.listen(PORT, '127.0.0.1', () => log(`server listens on 127.0.0.1:${PORT}`))
server.on('error', (e) => { log('server', e); process.exit(1) })

/** The supervisor writes the current tunnel address here. */
function publicUrl(): string | null {
  try {
    const { url } = JSON.parse(fs.readFileSync(path.join(DATA, 'runtime.json'), 'utf8')) as { url?: string }
    return url?.startsWith('https://') ? url : null
  } catch { return null }
}

// Reading the word lists now spares the first lesson the wait.
const languages = (db.prepare('SELECT lang FROM courses UNION SELECT base FROM courses').all() as { lang: string }[]).map((x) => x.lang)
store.finder?.prepare(...languages.slice(0, 5))
log(`language data in ${LANG_DATA}: ${['lexicon', 'dict.db', 'phrases.db'].map((x) => `${x} ${fs.existsSync(path.join(LANG_DATA, x)) ? 'found' : 'missing'}`).join(', ')}`)
store.enrichSoon()

let warned = false
setInterval(() => {
  // The token may be added to .env while everything is already running.
  token ??= readToken()
  if (!token) { if (!warned) log(`TELEGRAM_BOT_TOKEN in .env is ${tokenState()}, the bot is waiting for it`); warned = true; return }
  if (!bot) { bot = new Bot(token, store); void bot.poll() }
  const url = publicUrl()
  if (url) bot.setUrl(url)
}, 2000)
setInterval(() => void bot?.remind().catch((e: unknown) => log('remind', e)), 60_000)

const daily = () => { try { store.tidy(); backup(db, path.join(DATA, 'backups'), new Date().toISOString().slice(0, 10)) } catch (e) { log('backup', e) } }
daily()
setInterval(daily, 3_600_000)

let stopping = false
/** Requests that have begun get a moment to finish, then the database is closed. */
const stop = () => {
  if (stopping) return
  stopping = true
  bot?.stop()
  const end = () => { db.close(); process.exit(0) }
  server.close(end)
  setInterval(() => server.closeIdleConnections(), 50)
  setTimeout(() => { server.closeAllConnections(); end() }, 3000)
}
process.on('SIGTERM', stop)
process.on('SIGINT', stop)
// The supervisor holds the other end of this pipe. It closes it to stop the server, and when the
// supervisor dies it closes by itself: the server never stays behind. This works without signals.
if (process.argv.includes('--supervised')) process.stdin.on('error', stop).on('close', stop).on('end', stop).resume()
// An unknown state is worse than a restart, which the supervisor does within seconds.
process.on('uncaughtException', (e) => { log('fatal', e); process.exit(1) })
process.on('unhandledRejection', (e) => { log('fatal', e); process.exit(1) })
