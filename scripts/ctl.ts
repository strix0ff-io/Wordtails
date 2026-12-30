// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// npm start | stop | status | restart
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { LANG_DATA, tokenState } from '../server/config.ts'
import { removeFile } from '../server/files.ts'
import { isBroken, type HealthReport } from '../server/health.ts'
import { commandOf, npmCommand, tunnelFile, tunnelFor, packagesReady, withVariable } from '../server/platform.ts'
import { ask, ROOT } from './control.ts'
import { fetchTunnel } from './download.ts'

const SYSTEM = process.platform
const STATUS = path.join(ROOT, 'data', 'runtime.json')
/** Every folder has a unit of its own, so that two copies on one computer do not control each other. */
const UNIT = `wordtails-${createHash('sha256').update(ROOT).digest('hex').slice(0, 8)}`
const PORT = Number(process.env.PORT ?? 8787)
const CLOUDFLARED = path.join(ROOT, tunnelFile(SYSTEM))
const SUPERVISOR = path.join(ROOT, 'scripts', 'supervisor.ts')

interface Runtime { supervisor: number; port?: number; app: number | null; tunnel: number | null; url: string | null; urlSince: string | null; dnsSince?: number | null; startedAt: string; restarts: { app: number; tunnel: number } }
const runtime = (): Runtime | null => { try { return JSON.parse(fs.readFileSync(STATUS, 'utf8')) as Runtime } catch { return null } }
/**
 * Whether the supervisor of this folder runs. On Linux its number is in the file, but that may belong
 * to somebody else after a reboot, so the command line is compared too. Elsewhere it has to answer.
 */
const running = async (r: Runtime | null): Promise<boolean> => {
  if (SYSTEM !== 'linux') return await ask() === 'supervisor'
  const command = r && commandOf(SYSTEM, r.supervisor)
  return !!command?.endsWith(` ${SUPERVISOR}`) && /(^|\/)node[\w.-]*$/.test(command.slice(0, -SUPERVISOR.length - 1))
}
/** An app started with the rights of an administrator does not talk to one without them. */
const denied = async () => {
  if (SYSTEM === 'linux' || await ask() !== 'denied') return false
  console.log('The app was started by another user or as administrator. Run this command the same way.')
  process.exitCode = 1
  return true
}
/** The unit a running supervisor belongs to. One started by an earlier version has another name. */
const unitOf = (r: Runtime): string => {
  try { return /\/(wordtails[\w-]*)\.service$/m.exec(fs.readFileSync(`/proc/${r.supervisor}/cgroup`, 'utf8'))?.[1] ?? UNIT } catch { return UNIT }
}
const free = (port: number) => new Promise<boolean>((done) => {
  const s = net.createServer().once('error', () => done(false)).once('listening', () => s.close(() => done(true)))
  s.listen(port, '127.0.0.1')
})
/** What fetch hides: "fetch failed" says nothing, the cause does. */
const reason = (e: unknown) => { const x = e as Error & { cause?: { code?: string; message?: string } }; return x.cause?.code ?? x.cause?.message ?? x.message }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const uid = process.getuid?.() ?? 0
const userEnv = { ...process.env, XDG_RUNTIME_DIR: `/run/user/${uid}`, DBUS_SESSION_BUS_ADDRESS: `unix:path=/run/user/${uid}/bus` }
const systemctl = (...args: string[]) => spawnSync('systemctl', ['--user', ...args], { env: userEnv, encoding: 'utf8' })
const hasSystemd = () => SYSTEM === 'linux' && fs.existsSync(`/run/user/${uid}/bus`) && spawnSync('systemd-run', ['--version']).status === 0 && systemctl('show', '--property=Version').status === 0

/** Something the reader can put right: shown as it is, without the place in the program. */
class Trouble extends Error {}
const BLOCKED = 'Check the internet connection and whether a proxy, VPN or firewall is in the way'

async function prepare() {
  const fresh = !packagesReady(ROOT)
  if (fresh) {
    console.log('Dependency installation in progress…')
    const [npm, ...args] = npmCommand(SYSTEM, process.env)
    try { execFileSync(npm, [...args, 'ci', '--include=dev', '--no-fund', '--no-audit'], { cwd: ROOT, stdio: 'inherit' }) } catch { throw new Trouble(`The packages could not be installed, npm says why above. ${BLOCKED}, then run "npm start" again.`) }
  }
  const newest = (dir: string): number => fs.readdirSync(dir, { withFileTypes: true }).reduce((m, e) => Math.max(m, e.isDirectory() ? newest(path.join(dir, e.name)) : fs.statSync(path.join(dir, e.name)).mtimeMs), 0)
  const index = path.join(ROOT, 'dist', 'index.html')
  const built = fs.existsSync(index) ? fs.statSync(index).mtimeMs : 0
  if (fresh || built < Math.max(newest(path.join(ROOT, 'client')), newest(path.join(ROOT, 'shared')))) {
    console.log('Application build in progress…')
    try { execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--logLevel', 'warn'], { cwd: ROOT, stdio: 'inherit' }) } catch { throw new Trouble('The app could not be built, the reason is above. Delete the folder node_modules and run "npm start" again.') }
  }
  const allow = () => { if (SYSTEM !== 'win32') try { fs.accessSync(CLOUDFLARED, fs.constants.X_OK) } catch { fs.chmodSync(CLOUDFLARED, 0o755) } }
  if (fs.existsSync(CLOUDFLARED)) allow()
  const tunnel = tunnelFor(SYSTEM, process.arch)
  // One from another system may lie there, after the folder has been copied.
  if (!fs.existsSync(CLOUDFLARED) || (tunnel && spawnSync(CLOUDFLARED, ['--version'], { stdio: 'ignore', windowsHide: true }).status !== 0)) {
    console.log('cloudflared download in progress…')
    if (!tunnel) throw new Error(`there is no cloudflared for ${SYSTEM} on ${process.arch}`)
    try { await fetchTunnel(tunnel, CLOUDFLARED) } catch (e) { throw new Trouble(`cloudflared could not be downloaded from github.com (${reason(e)}). ${BLOCKED}, then run "npm start" again.`) }
  }
  allow()
  keepPrivate()
}

/** The token and the data belong to one user of this computer. Some mounted folders ignore the rights of a file. */
function keepPrivate() {
  if (SYSTEM === 'win32') return // these modes mean nothing there, see docs/CONFIGURATION.md
  for (const [name, mode] of [['.env', 0o600], ['data', 0o700]] as const) {
    const file = path.join(ROOT, name)
    if (!fs.existsSync(file)) continue
    try { fs.chmodSync(file, mode) } catch { /* such a folder keeps its own rights, see docs/RUNNING.md */ }
  }
}

/** A tunnel outlives a supervisor that was killed. Windows ends it by itself, and the server leaves on its own. */
async function endLeftTunnel(r: Runtime | null) {
  const pid = r?.tunnel
  const ours = () => !!pid && !!commandOf(SYSTEM, pid)?.startsWith(`${CLOUDFLARED} tunnel `)
  if (!ours()) return
  process.kill(pid!, 'SIGTERM')
  for (let i = 0; i < 40 && ours(); i++) await sleep(250)
}

async function start(port = PORT) {
  if (await denied()) return
  if (await running(runtime())) { console.log('Already running.'); return status() }
  if (!Number.isInteger(port) || port < 1 || port > 65535) { console.log('PORT has to be a number from 1 to 65535.'); process.exitCode = 1; return }
  // A server that has just been stopped may need a moment to let go of its port.
  for (let i = 0; !await free(port); i++) {
    if (i === 20) { console.log(`Port ${port} is in use by another program. Start command with another port: ${withVariable(SYSTEM, 'PORT', port + 1, 'npm start')}`); process.exitCode = 1; return }
    await sleep(500)
  }
  await prepare()
  await endLeftTunnel(runtime())
  removeFile(STATUS)
  const systemd = hasSystemd()
  if (systemd) {
    // A transient unit belongs to the user's service manager and not to this terminal: it outlives
    // the session, restarts the supervisor after a crash and writes nothing outside the project.
    systemctl('reset-failed', UNIT)
    const r = spawnSync('systemd-run', ['--user', `--unit=${UNIT}`, '--collect', `--working-directory=${ROOT}`, `--setenv=PATH=${process.env.PATH}`, `--setenv=PORT=${port}`,
      '-p', 'Restart=always', '-p', 'RestartSec=5', '-p', 'StartLimitIntervalSec=0', '-p', 'KillMode=mixed', '-p', 'TimeoutStopSec=15', process.execPath, SUPERVISOR], { env: userEnv, encoding: 'utf8' })
    if (r.status !== 0) throw new Error(r.stderr)
  } else {
    // On its own, without a window, so that it stays when the terminal is closed.
    spawn(process.execPath, [SUPERVISOR], { cwd: ROOT, detached: true, windowsHide: true, stdio: 'ignore', env: { ...process.env, PORT: String(port) } }).unref()
  }
  process.stdout.write('Startup in progress: server, bot and tunnel')
  for (let i = 0; i < 90 && !runtime()?.url; i++) {
    process.stdout.write('.')
    await sleep(1000)
    // Without systemd a supervisor that could not start is not tried again.
    if (!systemd && i >= 10 && !await running(runtime())) { console.log('\nThe start has failed. The reason is in data/app.log.'); break }
  }
  console.log()
  await sleep(1500)
  return status()
}

async function stop(): Promise<boolean> {
  if (await denied()) return false
  const r = runtime()
  const alive = await running(r)
  const name = r && alive ? unitOf(r) : UNIT
  const unit = hasSystemd() && systemctl('is-active', name).stdout.trim() !== 'inactive'
  if (!unit && !alive) { await endLeftTunnel(r); console.log('Not running.'); return true }
  if (unit) systemctl('stop', name)
  // A version from before there was a way to ask still knows the signal.
  else if (await ask('stop') !== 'supervisor' && SYSTEM === 'linux') process.kill(r!.supervisor, 'SIGTERM')
  for (let i = 0; i < 60 && await running(r); i++) await sleep(250)
  if (await running(r)) { console.log('Still stopping after 15 seconds. See data/app.log.'); process.exitCode = 1; return false }
  removeFile(STATUS)
  console.log('Stopped.')
  return true
}

/** What the server has written down about the services it asks. Nothing before the first question. */
const health = (): HealthReport => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'health.json'), 'utf8')) as HealthReport } catch { return {} } }

/** How the free services behind translations and sound have been doing. A broken one leaves its work to the spare. */
function services(report: HealthReport) {
  const names: Record<string, string> = { google: 'Google Translate', mymemory: 'MyMemory', speech: 'Google speech', tatoeba: 'Tatoeba phrases' }
  const time = (x: string | null) => (x ? new Date(x).toLocaleString('en-GB') : 'never')
  for (const [k, name] of Object.entries(names)) {
    const s = report[k]
    if (!s) { console.log(`${`${name}:`.padEnd(19)}not used yet`); continue }
    console.log(`${`${name}:`.padEnd(19)}${isBroken(s) ? `failing: ${s.why}. Last success: ${time(s.lastOk)}` : `working, last response ${time(s.lastOk)}`}${s.fail ? `, failures: ${s.fail} of ${s.ok + s.fail}` : ''}`)
  }
}

/** Word lists, dictionary and phrases: where the app looks for them and what is there. */
function languageData() {
  const have = [['lexicon', 'word lists'], ['dict.db', 'dictionary'], ['phrases.db', 'phrases']].map(([f, name]) => [name, fs.existsSync(path.join(LANG_DATA, f!))] as const)
  const missing = have.filter(([, ok]) => !ok).map(([name]) => name)
  console.log(`Language data:     ${missing.length === have.length ? `not present, download command: npm run data` : missing.length ? `missing: ${missing.join(', ')}, download command: npm run data` : 'present'} (${LANG_DATA})`)
}

/** Without a token everything runs, but nobody can use it, and that should not go unnoticed. */
const TOKEN_HELP = {
  ok: null,
  missing: 'no token in .env. Get one from @BotFather in Telegram and write it into .env the way .env.example shows',
  malformed: 'the token in .env is not complete or not a token. Copy it again from @BotFather in Telegram',
}

/** A token may look right and still be refused, and Telegram is blocked in some networks. */
function botTrouble(report: HealthReport): string | null {
  const s = report.telegram
  if (!s?.row) return null
  if (/ 40[14] /.test(`${s.why} `)) return 'Telegram refuses the token in .env. Copy it again from @BotFather, save .env and run "npm run restart"'
  return `Telegram does not answer (${s.why}). ${BLOCKED}. The bot keeps trying`
}

async function status() {
  if (await denied()) return
  const r = runtime()
  const token = tokenState()
  // Editors on Windows like to add an ending, which the Explorer hides.
  const help = token === 'missing' && fs.existsSync(path.join(ROOT, '.env.txt')) ? 'the file with the token is called .env.txt. Rename it to .env' : TOKEN_HELP[token]
  if (!r || !await running(r)) {
    console.log('Not running. Start command: npm start')
    if (help) console.log(`Bot:               ${help}`)
    process.exitCode = 1
    return
  }
  const ok = (url: string) => fetch(url + '/healthz', { signal: AbortSignal.timeout(8000) }).then((x) => x.ok, () => false)
  const local = await ok(`http://127.0.0.1:${r.port ?? PORT}`)
  const pub = r.url ? await ok(r.url) : false
  const report = health()
  const telegram = help ? null : botTrouble(report)
  // Without the server no address is handed out, whatever the tunnel does.
  const dns = local && !pub && r.dnsSince != null
  const blocked = local && !r.url && !dns && (r.restarts.tunnel > 1 || Date.now() - Date.parse(r.startedAt) > 85_000)
  console.log(`${help || telegram ? 'Server:        ' : 'Server and bot:'}    ${local ? 'working' : 'not responding'} (pid ${r.app ?? '-'}, restarts: ${r.restarts.app})`)
  if (help) console.log(`Bot:               waiting, ${help}. No restart needed`)
  if (telegram) console.log(`Bot:               ${telegram}`)
  console.log(`Tunnel:            ${pub ? 'working' : dns ? 'waiting for Cloudflare DNS' : r.url ? 'not responding' : blocked ? 'not open' : 'startup in progress'} (pid ${r.tunnel ?? '-'}, restarts: ${r.restarts.tunnel})`)
  console.log(`Address:           ${r.url ?? 'not assigned yet'}`)
  if (dns) console.log('The tunnel is connected. The app waits up to 30 minutes for DNS in the background. Check with "npm run status".')
  if (blocked) console.log(`The tunnel could not be opened so far, so Telegram cannot show the app. ${BLOCKED}. The app keeps trying, "npm run status" shows when it has worked.`)
  if (!local) console.log('The server does not answer. The reason is in data/app.log.')
  console.log(`Started:           ${new Date(r.startedAt).toLocaleString('en-GB')}`)
  languageData()
  services(report)
  console.log('Log:               data/app.log')
  if (!local || !pub) process.exitCode = 1
}

const cmd = process.argv[2]
try {
  if (cmd === 'start') await start()
  else if (cmd === 'stop') await stop()
  else if (cmd === 'restart') {
    // Without a word about the port it stays the same.
    const r = runtime()
    const port = process.env.PORT || !await running(r) ? PORT : r?.port ?? PORT
    if (await stop()) await start(port)
  }
  else if (cmd === 'status') await status()
  else { console.log('Commands: start, stop, restart, status'); process.exitCode = 2 }
} catch (e) {
  if (!(e instanceof Trouble)) throw e
  console.error(e.message)
  process.exitCode = 1
}
