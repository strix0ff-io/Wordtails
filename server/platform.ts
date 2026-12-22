// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Everything that differs between Linux, macOS and Windows. The functions get the system as a
// value instead of asking for it, so that tests/platform.test.ts can check all three on any of them.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export type System = 'linux' | 'darwin' | 'win32'
export type Env = Record<string, string | undefined>

export const SYSTEMS: Record<System, string> = { linux: 'Linux', darwin: 'macOS', win32: 'Windows' }
export const known = (platform: string): platform is System => Object.hasOwn(SYSTEMS, platform)

/** Paths of another system than this one can be joined, too. */
const join = (platform: string, ...parts: string[]) => (platform === 'win32' ? path.win32 : path.posix).join(...parts)
/** Windows does not care whether a variable is called PATH or Path. */
const read = (platform: string, env: Env, name: string) =>
  env[name] ?? (platform === 'win32' ? Object.entries(env).find(([k]) => k.toUpperCase() === name.toUpperCase())?.[1] : undefined)

// ---------------------------------------------------------------- the tunnel

export const TUNNEL_VERSION = '2026.12.2'
/**
 * What is downloaded when there is no cloudflared, from
 * https://github.com/cloudflare/cloudflared/releases. The checksums are those of the files as they
 * are downloaded. For macOS the text of the release names the program inside the archive instead;
 * the page shows the sum of the archive next to the file. For a newer version change all of them
 * and delete the program in bin/.
 */
const TUNNELS: Record<string, [asset: string, sha256: string]> = {
  'linux-x64': ['cloudflared-linux-amd64', '758796d8fdea3c095a6899865e50a7a80b99d12d63a6e0e881ac14dcb1da51c2'],
  'linux-arm64': ['cloudflared-linux-arm64', '4dcab96c353485a9b7f3919c2762f2875560553469460c821a696b6f16e2d947'],
  'darwin-x64': ['cloudflared-darwin-amd64.tgz', 'f64432dc7b116f78f70853900cc2bb2fd8bc2d9b38acd704b23dcdce2cacfa97'],
  'darwin-arm64': ['cloudflared-darwin-arm64.tgz', '9a01239dc2fbdb1af4b7ea7230db612069ae2e6a2ca4466ee70e18b04b7156e3'],
  'win32-x64': ['cloudflared-windows-amd64.exe', '6957105acaf646bd45a85f651057bde93738a7124dc41d6324f8abfe530a7264'],
}
// There is none for Windows on ARM. Windows 11 runs the one for x64 there.
TUNNELS['win32-arm64'] = TUNNELS['win32-x64']!

export interface Tunnel { url: string; sha256: string; /** The program is packed into a .tgz. */ packed: boolean }
export function tunnelFor(platform: string, arch: string): Tunnel | null {
  const found = TUNNELS[`${platform}-${arch}`]
  return found ? { url: `https://github.com/cloudflare/cloudflared/releases/download/${TUNNEL_VERSION}/${found[0]}`, sha256: found[1], packed: found[0].endsWith('.tgz') } : null
}
/** Where the program lies in the project. */
export const tunnelFile = (platform: string) => join(platform, 'bin', platform === 'win32' ? 'cloudflared.exe' : 'cloudflared')

// ---------------------------------------------------------------- processes

/**
 * Where the supervisor of a folder can be reached. On Windows a named pipe: other people on the
 * computer may open it for reading at most. Elsewhere a socket in data/ that only its owner may
 * use, relative to the project folder, because the full path may be too long for a socket.
 */
export const controlAddress = (platform: string, root: string) =>
  platform === 'win32' ? `\\\\.\\pipe\\wordtails-${createHash('sha256').update(root.toLowerCase()).digest('hex').slice(0, 32)}` : 'data/control.sock'

const PASSED: Record<System, string[]> = {
  linux: ['PATH', 'HOME'],
  darwin: ['PATH', 'HOME', 'TMPDIR'],
  // Without SystemRoot a program cannot even open a connection.
  win32: ['PATH', 'PATHEXT', 'SystemRoot', 'SystemDrive', 'windir', 'ComSpec', 'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'APPDATA', 'LOCALAPPDATA', 'ProgramData', 'TEMP', 'TMP'],
}
/** What a child process gets to see: names listed here and nothing else, so that no secret slips through. */
export function childEnv(platform: string, env: Env): Record<string, string> {
  const out: Record<string, string> = {}
  for (const name of PASSED[known(platform) ? platform : 'linux']) { const v = read(platform, env, name); if (v !== undefined) out[name] = v }
  return out
}

/**
 * How to run npm: with this very Node where npm says where it lies. On Windows "npm" is a script
 * for the command prompt, which Node does not start by itself.
 */
export function npmCommand(platform: string, env: Env): [program: string, ...args: string[]] {
  const cli = read(platform, env, 'npm_execpath')
  if (cli && /(^|[\\/])npm-cli\.js$/.test(cli)) return [process.execPath, cli]
  return platform === 'win32' ? [read(platform, env, 'ComSpec') ?? 'cmd.exe', '/d', '/s', '/c', 'npm'] : ['npm']
}

type Package = { version?: string; optional?: boolean; os?: string[]; cpu?: string[]; libc?: string[] }
export type Packages = Record<string, Package>
/**
 * Whether the packages in node_modules are those package-lock.json asks for, and made for this
 * system. When npm has finished, it writes down what it has installed; an installation that was
 * broken off has no such list.
 */
export function packagesFit(platform: string, arch: string, wanted: Packages | null, installed: Packages | null, has: (file: string) => boolean): boolean {
  if (!wanted || !installed) return false
  const allows = (list: string[] | undefined, value: string) => !list || (!list.includes(`!${value}`) && (list.includes(value) || list.every((x) => x.startsWith('!'))))
  return Object.entries(wanted).every(([dir, p]) => {
    if (!dir) return true // the project itself
    const own = allows(p.os, platform) && allows(p.cpu, arch)
    const there = installed[dir]
    // There may be one for each C library, of which npm takes the right one, and npm may leave out what is optional.
    if (!there) return !!p.optional && (!own || !!p.libc || !(p.os || p.cpu))
    return own && there.version === p.version && has(`${dir}/package.json`)
  })
}
/** The same for the project in a folder. */
export function packagesReady(root: string): boolean {
  const list = (file: string): Packages | null => { try { return (JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')) as { packages?: Packages }).packages ?? null } catch { return null } }
  return packagesFit(process.platform, process.arch, list('package-lock.json'), list('node_modules/.package-lock.json'), (file) => fs.existsSync(path.join(root, file)))
}

/**
 * The command line of a running process, or null where it cannot be told. A number alone proves
 * nothing: the system gives it out again. Windows is left out on purpose, nothing there needs it.
 */
export function commandOf(platform: string, pid: number): string | null {
  try {
    if (platform === 'linux') return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replaceAll('\0', ' ').trim() || null
    if (platform === 'darwin') return spawnSync('/bin/ps', ['-ww', '-o', 'command=', '-p', String(pid)], { encoding: 'utf8', env: { LC_ALL: 'en_US.UTF-8' } }).stdout.trim() || null
  } catch { /* no such process */ }
  return null
}

// ---------------------------------------------------------------- Python for the voices

/** Commands that may start Python 3, the most likely one first. On Windows "python" may only be a link to the store. */
export function pythons(platform: string): [program: string, ...args: string[]][] {
  if (platform === 'win32') return [['py', '-3'], ['python'], ['python3'], ['py', '-3.14'], ['py', '-3.13'], ['py', '-3.12']]
  // The python3 of Apple is older than what the packages need.
  if (platform === 'darwin') return [['python3'], ['python3.14'], ['python3.13'], ['python3.12']]
  return [['python3']]
}
/** Ends without an error only in a Python the pinned packages of the voices are made for. */
export const PYTHON_FITS = "import sys, venv, ensurepip, sysconfig; sys.exit(not (3, 12) <= sys.version_info[:2] <= (3, 14) or sysconfig.get_platform() == 'win-arm64')"
/** Why there can be no voices on a computer, or null. */
export const voicesImpossible = (platform: string, arch: string): string | null =>
  platform === 'darwin' && arch === 'x64' ? 'The voices cannot be installed on a Mac with an Intel processor: the package onnxruntime has no finished version for it. The app works without them.' : null

/**
 * The Python environment of the voices. It holds programs for one system, while data/ may be
 * copied to another one, so each system has a folder of its own.
 */
export const venvDir = (platform: string, arch: string, voices: string) => join(platform, voices, platform === 'linux' ? 'venv' : `venv-${platform}-${arch}`)
export const venvPython = (platform: string, arch: string, voices: string) =>
  platform === 'win32' ? join(platform, venvDir(platform, arch, voices), 'Scripts', 'python.exe') : join(platform, venvDir(platform, arch, voices), 'bin', 'python')

// ---------------------------------------------------------------- the browser for tests and pictures

/** Where Chromium or a relative of it may lie. */
export function browsers(platform: string, env: Env): string[] {
  if (platform === 'win32') {
    const roots = ['ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'].map((n) => read(platform, env, n)).filter((x) => x !== undefined)
    // Edge is part of Windows.
    return ['Google\\Chrome\\Application\\chrome.exe', 'Chromium\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe'].flatMap((f) => roots.map((r) => join(platform, r, f)))
  }
  if (platform === 'darwin') return ['Google Chrome', 'Chromium', 'Microsoft Edge'].map((n) => `/Applications/${n}.app/Contents/MacOS/${n}`)
  return ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
}
/** The one set by CHROMIUM counts even if it is missing: a typing mistake should be noticed. */
export const browser = (platform: string, env: Env, exists: (file: string) => boolean = fs.existsSync): string | undefined =>
  env.CHROMIUM || browsers(platform, env).find(exists)

// ---------------------------------------------------------------- what people are told

/** A command with a variable in front, the way it is typed on this system. */
export const withVariable = (platform: string, name: string, value: string | number, command: string) =>
  platform === 'win32' ? `$env:${name}=${value}; ${command} (PowerShell) or set ${name}=${value}&& ${command} (command prompt)` : `${name}=${value} ${command}`

const PYTHON_HINT: Record<System, string> = {
  linux: 'install the packages python3 and python3-venv',
  darwin: 'install it from https://www.python.org/downloads/ or with "brew install python@3.14"',
  win32: 'install the 64-bit version for x64 from https://www.python.org/downloads/windows/ or with "winget install --architecture x64 Python.Python.3.14"',
}

export interface Computer {
  platform: string; arch: string; env: Env
  /** Whether a program works. */
  runs: (program: string, args: string[]) => boolean
  /** Whether a file of the project exists. */
  has: (file: string) => boolean
  /** Whether the packages are installed, see packagesReady. */
  packaged: () => boolean
}
/** What a command lacks on this computer, in one sentence, or null. */
export function missing(command: string | undefined, { platform, arch, env, runs, has, packaged }: Computer): string | null {
  if (command === 'start') {
    if (!known(platform)) return `Linux, macOS or Windows is needed to run the app, this is ${platform}.`
    if (!has(tunnelFile(platform)) && !tunnelFor(platform, arch)) return `cloudflared can only be downloaded for x64 and arm64, this is ${arch}: put a fitting one into ${tunnelFile(platform)}.`
    const [npm, ...args] = npmCommand(platform, env)
    if (!packaged() && !runs(npm, [...args, '--version'])) return `npm is needed to install the dependencies: it comes with Node.js from https://nodejs.org.`
  }
  if (command === 'data' && !packaged()) return 'The packages this command needs are missing or do not fit. Run "npm start" first, it installs them.'
  if ((command === 'packages' || command === 'dev') && !packaged()) return 'The packages this command needs are missing or do not fit. Run "npm start" first, or "npm ci" to install them without starting the app.'
  if (command === 'dev' && !has('dist/index.html')) return 'The app has not been built yet. Run "npm run build" first.'
  if (command === 'voices') {
    const never = voicesImpossible(platform, arch)
    if (never) return never
    if (!pythons(platform).some(([p, ...args]) => runs(p, [...args, '-c', PYTHON_FITS]))) return `Python 3.12, 3.13 or 3.14 with venv is needed: ${PYTHON_HINT[known(platform) ? platform : 'linux']}.`
  }
  return null
}
