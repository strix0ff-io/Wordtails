// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Real commands in a folder of their own, for run.test.ts and try-start.ts: no token, no tunnel,
// nothing outside this computer. In place of cloudflared stands Node under another name, which
// runs tunnel.js and prints an address; asking that address leads to the server on this computer.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { npmCommand, packagesReady, tunnelFile } from '../server/platform.ts'

const REPO = path.resolve(import.meta.dirname, '..')
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
export async function until(what: string, is: () => boolean | Promise<boolean>, seconds = 30): Promise<void> {
  for (const end = Date.now() + seconds * 1000; !await is(); await sleep(100)) if (Date.now() > end) throw new Error(`waited in vain: ${what}`)
}
export const alive = (pid: number) => { try { process.kill(pid, 0); return true } catch { return false } }
export const freePort = () => new Promise<number>((go) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address() as net.AddressInfo; s.close(() => go(port)) }) })

export interface State { supervisor: number; app: number | null; tunnel: number | null; url: string | null; restarts: { app: number; tunnel: number } }

export class Project {
  dir: string
  port: number
  /** Variables one test needs in addition. */
  extra: NodeJS.ProcessEnv = {}
  /** Files that do not belong to the project: the home folder of the test and its programs. */
  private side = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-')))

  constructor(dir: string, port: number) { this.dir = dir; this.port = port }

  /** A copy with a name that is hard for programs: spaces, Cyrillic, an accent, a quote and a percent sign. */
  static async copy({ packages = true } = {}): Promise<Project> {
    // "npm ci" in the copy would empty the folder the link leads to.
    if (packages && !packagesReady(REPO)) throw new Error('the packages do not fit: npm ci')
    const base = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-')))
    const dir = path.join(base, "Мои проекты č & 100% Ivan's", 'wordtails')
    const put = (name: string) => {
      const from = path.join(REPO, name)
      if (!fs.statSync(from).isDirectory()) { fs.copyFileSync(from, path.join(dir, name)); return }
      fs.mkdirSync(path.join(dir, name), { recursive: true })
      for (const f of fs.readdirSync(from)) if (f !== '__pycache__') put(path.join(name, f))
    }
    fs.mkdirSync(dir, { recursive: true })
    for (const name of ['package.json', 'package-lock.json', 'server', 'shared', 'scripts']) put(name)
    if (packages) fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'), 'junction')
    // As if it had been built: the build itself is tested elsewhere.
    fs.mkdirSync(path.join(dir, 'client'))
    fs.mkdirSync(path.join(dir, 'dist'))
    fs.writeFileSync(path.join(dir, 'dist', 'index.html'), '<!doctype html>')
    return new Project(dir, await freePort()).standIn()
  }

  /** Puts the stand-in where the real program would be. */
  standIn(): this {
    const file = path.join(this.dir, tunnelFile(process.platform))
    fs.mkdirSync(path.dirname(file), { recursive: true })
    if (process.platform === 'win32') fs.copyFileSync(process.execPath, file); else fs.symlinkSync(process.execPath, file)
    fs.writeFileSync(path.join(this.dir, 'tunnel.js'), "console.log('https://stand-in.trycloudflare.com')\nsetInterval(() => {}, 1000)\n")
    fs.writeFileSync(path.join(this.side, 'local.mjs'), `const real = globalThis.fetch
globalThis.fetch = async (url, init) => {
  const u = new URL(url)
  if (u.hostname === 'stand-in.trycloudflare.com') return real('http://127.0.0.1:${this.port}' + u.pathname, init)
  if (u.hostname === 'api.telegram.org') return Response.json({ ok: false, error_code: 401, description: 'Unauthorized' })
  if (u.hostname !== '127.0.0.1') throw new Error('tests stay offline: ' + u.hostname)
  return real(url, init)
}\n`)
    if (process.platform === 'linux') {
      // Only these programs are found, so no systemd: a service of the user would outlive a broken test.
      fs.mkdirSync(path.join(this.side, 'bin'))
      const npm = (process.env.PATH ?? '').split(':').map((d) => path.join(d, 'npm')).find((f) => fs.existsSync(f)) ?? '/usr/bin/npm'
      for (const [name, to] of [['node', process.execPath], ['sh', '/bin/sh'], ['npm', npm]] as const) fs.symlinkSync(to, path.join(this.side, 'bin', name))
    }
    return this
  }
  get env(): NodeJS.ProcessEnv {
    // What npm has told the test about this project must not reach the npm of the other one.
    const own = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(npm_|INIT_CWD$|NODE_OPTIONS$|NODE_TEST_CONTEXT$|LANG_DATA$|VOICE_DATA$|PORT$)/i.test(k)))
    return {
      ...own, HOME: this.side, USERPROFILE: this.side, PORT: String(this.port), npm_config_update_notifier: 'false',
      NODE_OPTIONS: `--import=${pathToFileURL(path.join(this.side, 'local.mjs'))}`, ...(process.platform === 'linux' ? { PATH: path.join(this.side, 'bin') } : {}), ...this.extra,
    }
  }
  /** Runs "npm …" the way a person would, and gives back what it said. */
  npm(...args: string[]): Promise<{ code: number | null; said: string }> {
    const [program, ...first] = npmCommand(process.platform, process.env)
    return new Promise((go, fail) => {
      let said = ''
      const p = spawn(program === 'npm' && process.platform === 'linux' ? path.join(this.side, 'bin', 'npm') : program, [...first, ...args], { cwd: this.dir, env: this.env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
      for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (d: string) => { said += d })
      // Not "close": it would also wait for a process that has wrongly kept the output open.
      p.on('error', fail).on('exit', (code) => setTimeout(() => go({ code, said }), 100))
    })
  }
  file(...name: string[]) { return path.join(this.dir, ...name) }
  state(): State | null { try { return JSON.parse(fs.readFileSync(this.file('data', 'runtime.json'), 'utf8')) as State } catch { return null } }
  log(): string { try { return fs.readFileSync(this.file('data', 'app.log'), 'utf8') } catch { return '' } }
  healthy(): Promise<boolean> { return fetch(`http://127.0.0.1:${this.port}/healthz`, { signal: AbortSignal.timeout(3000) }).then((r) => r.ok, () => false) }

  /** Whatever a failed test has left. The numbers are those this folder has just written down. */
  async clean(remove = true): Promise<void> {
    if (this.state()) await this.npm('stop')
    fs.rmSync(this.side, { recursive: true, force: true, maxRetries: 10 })
    if (remove) fs.rmSync(path.resolve(this.dir, '../..'), { recursive: true, force: true, maxRetries: 10 })
  }
}
