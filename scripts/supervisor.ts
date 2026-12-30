// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Keeps the app and the tunnel running and publishes the tunnel address to the app.
import { spawn, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { removeFile, replaceFile } from '../server/files.ts'
import { childEnv, controlAddress, tunnelFile } from '../server/platform.ts'
import { listen, ROOT } from './control.ts'

process.umask(0o077) // means nothing on Windows
const DATA = path.join(ROOT, 'data')
const PORT = Number(process.env.PORT ?? 8787)
const STATUS = path.join(DATA, 'runtime.json')
const LOG = path.join(DATA, 'app.log')
fs.mkdirSync(DATA, { recursive: true })

const DNS_WAIT = 30 * 60_000
const state = { supervisor: process.pid, port: PORT, app: null as number | null, tunnel: null as number | null, url: null as string | null, urlSince: null as string | null, dnsSince: null as number | null, startedAt: new Date().toISOString(), restarts: { app: 0, tunnel: 0 } }
const save = () => {
  try { fs.writeFileSync(STATUS + '.tmp', JSON.stringify(state, null, 2)); replaceFile(STATUS + '.tmp', STATUS) } catch (e) { console.error(e) }
}
const log = (who: string, text: string) => {
  try {
    if (fs.existsSync(LOG) && fs.statSync(LOG).size > 5_000_000) replaceFile(LOG, LOG + '.1')
    for (const line of text.split('\n')) if (line.trim()) fs.appendFileSync(LOG, `[${who}] ${line.replace(/\d{6,}:[\w-]{30,}/g, '<token>')}\n`)
  } catch { /* the folder may be unreachable for a moment */ }
}

let stopping = false
let readyUrl: string | null = null
const children: Record<'app' | 'tunnel', ChildProcess | null> = { app: null, tunnel: null }
const wait = { app: 1, tunnel: 2 }

function run(name: 'app' | 'tunnel', cmd: string, args: string[], onLine?: (line: string) => void): void {
  const born = Date.now()
  const child = spawn(cmd, args, { cwd: ROOT, windowsHide: true, stdio: [name === 'app' ? 'pipe' : 'ignore', 'pipe', 'pipe'], env: { ...childEnv(process.platform, process.env), PORT: String(PORT), NODE_ENV: 'production' } })
  children[name] = child
  state[name] = child.pid ?? null
  save()
  const read = (d: Buffer) => { const s = d.toString(); log(name, s); if (children[name] === child) onLine?.(s) }
  child.stdin?.on('error', () => undefined)
  child.stdout!.on('data', read)
  child.stderr!.on('data', read)
  let over = false
  const end = (why: string) => {
    if (over) return
    over = true
    children[name] = null
    state[name] = null
    if (name === 'tunnel') { state.url = null; state.urlSince = null; state.dnsSince = null; readyUrl = null; tunnelFails = 0 }
    save()
    if (stopping) return
    // Quick crashes back off, so that a lasting problem does not turn into a busy loop.
    wait[name] = Date.now() - born > 60_000 ? (name === 'app' ? 1 : 2) : Math.min(wait[name] * 2, 60)
    state.restarts[name]++
    log('supervisor', `${name} ended (${why}), restarting in ${wait[name]} s`)
    setTimeout(start[name], wait[name] * 1000)
  }
  child.on('error', (e) => end(e.message))
  child.on('exit', (code, signal) => end(signal ?? `code ${code}`))
}

const start = {
  app: () => run('app', process.execPath, ['--disable-warning=ExperimentalWarning', 'server/main.ts', '--supervised']),
  tunnel: () => {
    let seen = ''
    let found = false
    run('tunnel', path.join(ROOT, tunnelFile(process.platform)), ['tunnel', '--no-autoupdate', '--protocol', 'http2', '--url', `http://127.0.0.1:${PORT}`], (s) => {
      if (found && readyUrl) return
      seen = (seen + s).slice(-4000)
      // cloudflared chooses a free loopback port and may report it after the public URL.
      const metrics = /Starting metrics server on (127\.0\.0\.1:\d+)\/metrics/.exec(seen)
      if (metrics) readyUrl = `http://${metrics[1]}/ready`
      if (found) return
      const m = /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/.exec(seen)
      if (m) { found = true; void publish(m[0], children.tunnel) }
    })
  },
}

async function probe(url: string, ms: number): Promise<'ok' | 'dns' | 'failed'> {
  try {
    const response = await fetch(url + '/healthz', { signal: AbortSignal.timeout(ms) })
    if (response.ok) return 'ok'
    // The edge can still report Origin DNS error after the local resolver has an address.
    if (response.status !== 530 || !/\b1016\b|Origin DNS error/i.test(await response.text())) return 'failed'
  } catch (e) {
    const code = ((e as Error).cause as NodeJS.ErrnoException | undefined)?.code
    if (code !== 'ENOTFOUND' && code !== 'EAI_AGAIN' && code !== 'ENODATA') return 'failed'
  }
  // An unpublished name alone says nothing about the connector's link to Cloudflare.
  if (!readyUrl) return 'failed'
  try {
    const ready = await fetch(readyUrl, { signal: AbortSignal.timeout(2000), redirect: 'error' })
    return ready.ok && (await ready.json()).readyConnections > 0 ? 'dns' : 'failed'
  } catch { return 'failed' }
}

function waitingForDns(waiting: boolean) {
  if (waiting === (state.dnsSince !== null)) return
  state.dnsSince = waiting ? Date.now() : null
  if (waiting) log('supervisor', 'tunnel connected, waiting up to 30 minutes for Cloudflare DNS')
  save()
}

/** The address is handed out only once it answers; until then Telegram would show an error page. */
async function publish(url: string, owner: ChildProcess | null) {
  const deadline = Date.now() + DNS_WAIT
  // Asking too early makes the resolver remember for a minute that the name does not exist.
  await new Promise((r) => setTimeout(r, 10_000))
  let failures = 0
  while (failures < 60 && Date.now() < deadline && children.tunnel === owner && !stopping) {
    const result = await probe(url, Math.max(1, Math.min(5000, deadline - Date.now())))
    if (children.tunnel !== owner || stopping) return
    waitingForDns(result === 'dns')
    if (result === 'ok') {
      state.url = url
      state.urlSince = new Date().toISOString()
      save()
      log('supervisor', `public address: ${url}`)
      return
    }
    failures = result === 'dns' ? 0 : failures + 1
    await new Promise((r) => setTimeout(r, Math.min(result === 'dns' ? 5000 : 2000, deadline - Date.now())))
  }
  if (children.tunnel === owner && !stopping) {
    log('supervisor', state.dnsSince !== null ? 'Cloudflare DNS did not resolve within 30 minutes' : `${url} never answered`)
    owner?.kill()
  }
}

// A process can hang without exiting, and a quick tunnel can lose its address for good.
let appFails = 0
let tunnelFails = 0
setInterval(async () => {
  if (stopping) return
  const local = await probe(`http://127.0.0.1:${PORT}`, 5000) === 'ok'
  appFails = local || !children.app ? 0 : appFails + 1
  if (appFails >= 3) { log('supervisor', 'app does not answer'); appFails = 0; children.app?.kill('SIGKILL') }
  if (!local || !state.url) { tunnelFails = 0; return }
  const owner = children.tunnel
  const result = await probe(state.url, 10_000)
  if (children.tunnel !== owner || stopping) return
  waitingForDns(result === 'dns')
  if (result === 'ok' || (state.dnsSince !== null && Date.now() - state.dnsSince < DNS_WAIT)) { tunnelFails = 0; return }
  // Without internet a new tunnel would not help.
  const online = await fetch('https://api.telegram.org', { signal: AbortSignal.timeout(8000) }).then(() => true, () => false)
  if (children.tunnel !== owner || stopping) return
  tunnelFails = online ? tunnelFails + 1 : 0
  if (online && (state.dnsSince !== null || tunnelFails >= 4)) {
    log('supervisor', 'public address stopped answering, opening a new tunnel')
    tunnelFails = 0
    owner?.kill()
  }
}, 20_000)

const stop = () => {
  if (stopping) return
  stopping = true
  log('supervisor', 'stopping')
  // The server stops when this pipe closes, with or without a word from here. The tunnel has nothing to finish.
  children.app?.stdin?.end()
  children.tunnel?.kill('SIGTERM')
  setTimeout(() => { children.app?.kill('SIGKILL'); children.tunnel?.kill('SIGKILL') }, 5000).unref()
  const t = setInterval(() => {
    if (children.app || children.tunnel) return
    clearInterval(t)
    try { removeFile(STATUS); if (process.platform !== 'win32') removeFile(controlAddress(process.platform, ROOT)) } catch { /* nothing to clean */ }
    process.exit(0)
  }, 100)
}
process.on('SIGTERM', stop)
process.on('SIGINT', stop)
// If this process breaks, the server notices by itself, the tunnel would stay.
process.on('exit', () => children.tunnel?.kill())

try { await listen(stop) } catch (e) {
  const why = e instanceof Error ? e.message : String(e)
  // On Linux the signal is enough, and the project folder may be a mount that knows no sockets.
  log('supervisor', process.platform === 'linux' ? `no socket for npm stop (${why}), it will send a signal` : `npm stop could not reach this process: ${why}`)
  if (process.platform !== 'linux') process.exit(1)
}

save()
log('supervisor', `started, pid ${process.pid}`)
start.app()
start.tunnel()
