// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// What differs between Linux, macOS and Windows, checked for all of them wherever the tests run.
import './offline.ts'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { bunzip2 } from '../scripts/bunzip2.ts'
import { fetchTunnel, fromTar } from '../scripts/download.ts'
import { decodeEnv, findToken } from '../server/config.ts'
import { patiently } from '../server/files.ts'
import { browser, childEnv, commandOf, controlAddress, missing, npmCommand, packagesFit, pythons, tunnelFile, tunnelFor, venvPython, withVariable, type Computer } from '../server/platform.ts'

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))

test('every system gets its own cloudflared', () => {
  const asset = (platform: string, arch: string) => tunnelFor(platform, arch)?.url.split('/').at(-1)
  assert.equal(asset('linux', 'x64'), 'cloudflared-linux-amd64')
  assert.equal(asset('linux', 'arm64'), 'cloudflared-linux-arm64')
  assert.equal(asset('darwin', 'x64'), 'cloudflared-darwin-amd64.tgz')
  assert.equal(asset('darwin', 'arm64'), 'cloudflared-darwin-arm64.tgz')
  assert.equal(asset('win32', 'x64'), 'cloudflared-windows-amd64.exe')
  assert.equal(asset('win32', 'arm64'), 'cloudflared-windows-amd64.exe')
  assert.equal(tunnelFor('linux', 'arm'), null)
  assert.deepEqual([tunnelFor('darwin', 'arm64')!.packed, tunnelFor('win32', 'x64')!.packed], [true, false])
  const sums = [['linux', 'x64'], ['linux', 'arm64'], ['darwin', 'x64'], ['darwin', 'arm64'], ['win32', 'x64']].map(([p, a]) => tunnelFor(p!, a!)!.sha256)
  assert.ok(new Set(sums).size === 5 && sums.every((s) => /^[0-9a-f]{64}$/.test(s)))
  assert.deepEqual(['linux', 'darwin', 'win32'].map(tunnelFile), ['bin/cloudflared', 'bin/cloudflared', 'bin\\cloudflared.exe'])
})

test('children see what their system needs and never the token', () => {
  const secret = { TELEGRAM_BOT_TOKEN: 'secret', NODE_OPTIONS: '--import=x', AWS_KEY: 'secret' }
  assert.deepEqual(childEnv('linux', { ...secret, PATH: '/bin', HOME: '/home/a', TEMP: 'x' }), { PATH: '/bin', HOME: '/home/a' })
  assert.deepEqual(childEnv('darwin', { ...secret, PATH: '/bin', HOME: '/Users/a', TMPDIR: '/var/t' }), { PATH: '/bin', HOME: '/Users/a', TMPDIR: '/var/t' })
  // Windows writes some names differently from one computer to the next.
  const win = childEnv('win32', { ...secret, Path: 'C:\\bin', SYSTEMROOT: 'C:\\Windows', USERPROFILE: 'C:\\Users\\Иван', TEMP: 'C:\\T' })
  assert.deepEqual(win, { PATH: 'C:\\bin', SystemRoot: 'C:\\Windows', USERPROFILE: 'C:\\Users\\Иван', TEMP: 'C:\\T' })
})

test('npm is started without a shell in between', () => {
  for (const p of ['linux', 'darwin', 'win32']) assert.deepEqual(npmCommand(p, { npm_execpath: '/x y/npm-cli.js' }), [process.execPath, '/x y/npm-cli.js'])
  assert.deepEqual(npmCommand('win32', { npm_execpath: 'C:\\n\\npm-cli.js' }), [process.execPath, 'C:\\n\\npm-cli.js'])
  assert.deepEqual(npmCommand('linux', { npm_execpath: '/x/yarn.js' }), ['npm'])
  assert.deepEqual(npmCommand('win32', { comspec: 'C:\\cmd.exe' }), ['C:\\cmd.exe', '/d', '/s', '/c', 'npm'])
})

test('packages that are missing, outdated or from another system are noticed', () => {
  const lock = {
    '': {}, 'node_modules/a': { version: '1.0.0' },
    'node_modules/a-linux-gnu': { version: '1.0.0', optional: true, os: ['linux'], cpu: ['x64'], libc: ['glibc'] },
    'node_modules/a-linux-musl': { version: '1.0.0', optional: true, os: ['linux'], cpu: ['x64'], libc: ['musl'] },
    'node_modules/a-win': { version: '1.0.0', optional: true, os: ['win32'], cpu: ['x64', 'arm64'] },
    'node_modules/a-mac': { version: '1.0.0', optional: true, os: ['darwin'] },
    'node_modules/a-other': { version: '1.0.0', optional: true, os: ['!win32', '!linux', '!darwin'] },
  }
  const pick = (...names: string[]) => Object.fromEntries(Object.entries(lock).filter(([k]) => names.includes(k.replace('node_modules/', ''))))
  const [linux, win, mac] = [pick('a', 'a-linux-gnu'), pick('a', 'a-win'), pick('a', 'a-mac')]
  const fits = (platform: string, installed: typeof lock | object | null, has: (f: string) => boolean = () => true, wanted: object | null = lock) => packagesFit(platform, 'x64', wanted as never, installed as never, has)
  assert.ok(fits('linux', linux) && fits('linux', pick('a', 'a-linux-musl')) && fits('win32', win) && fits('darwin', mac))
  assert.ok(!fits('win32', linux) && !fits('darwin', linux) && !fits('linux', win), 'copied from another system')
  assert.ok(!packagesFit('linux', 'arm64', lock, linux, () => true), 'or from another processor')
  assert.ok(!fits('win32', pick('a')), 'the part for this system was left out')
  assert.ok(!fits('linux', null), 'broken off: npm writes its list last')
  assert.ok(!fits('linux', linux, () => true, null))
  assert.ok(!fits('linux', linux, (f) => f !== 'node_modules/a/package.json'), 'a folder has gone')
  assert.ok(!fits('linux', linux, () => true, { ...lock, 'node_modules/a': { version: '1.0.1' } }), 'a newer one is wanted')
  assert.ok(!fits('linux', linux, () => true, { ...lock, 'node_modules/b': { version: '1.0.0' } }), 'one more is wanted')
})

test('two folders never share an address, one folder on Windows has the same in every spelling', () => {
  const at = (root: string) => controlAddress('win32', root)
  assert.match(at('C:\\a'), /^\\\\\.\\pipe\\wordtails-[0-9a-f]{32}$/)
  assert.equal(at('C:\\Users\\Иван\\App'), at('c:\\users\\иван\\app'))
  assert.notEqual(at('C:\\a'), at('C:\\b'))
  // Longer than about 100 characters is not possible for a socket, so it is relative.
  assert.equal(controlAddress('darwin', '/Users/' + 'a'.repeat(200)), 'data/control.sock')
})

test('Python and its environment are looked for where the system has them', () => {
  assert.deepEqual(pythons('linux'), [['python3']])
  assert.ok(pythons('win32').some(([p]) => p === 'py') && pythons('win32').some(([p]) => p === 'python'))
  assert.equal(venvPython('linux', 'x64', '/d/voice'), '/d/voice/venv/bin/python')
  assert.equal(venvPython('darwin', 'arm64', '/d/voice'), '/d/voice/venv-darwin-arm64/bin/python')
  assert.equal(venvPython('win32', 'x64', 'C:\\d\\voice'), 'C:\\d\\voice\\venv-win32-x64\\Scripts\\python.exe')
})

test('the browser: the one that was set, or the first one that is there', () => {
  assert.equal(browser('linux', {}, () => true), '/usr/bin/chromium')
  assert.equal(browser('linux', { CHROMIUM: '/my/one' }, () => false), '/my/one')
  assert.equal(browser('darwin', {}, (f) => f.includes('Edge')), '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge')
  const env = { ProgramFiles: 'C:\\Program Files', 'ProgramFiles(x86)': 'C:\\Program Files (x86)' }
  assert.equal(browser('win32', env, (f) => f.endsWith('msedge.exe') && f.includes('x86')), 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe')
  assert.equal(browser('win32', env, () => false), undefined)
})

test('what is missing is named before anything is started, with a hint for the system', () => {
  const good: Computer = { platform: 'linux', arch: 'x64', env: {}, runs: () => true, has: () => false, packaged: () => true }
  for (const platform of ['linux', 'darwin', 'win32']) for (const command of ['start', 'data', 'voices', 'node']) assert.equal(missing(command, { ...good, platform, arch: 'arm64' }), null)
  assert.match(missing('start', { ...good, platform: 'freebsd' })!, /Linux, macOS or Windows/)
  assert.equal(missing('node', { ...good, platform: 'freebsd' }), null)
  assert.match(missing('start', { ...good, arch: 'arm' })!, /cloudflared/)
  assert.equal(missing('start', { ...good, arch: 'arm', has: () => true }), null)
  const bare = { ...good, runs: () => false, packaged: () => false }
  assert.match(missing('start', bare)!, /npm/)
  // Whoever has not started yet is told so, instead of meeting a package that cannot be found.
  for (const command of ['data', 'dev', 'packages']) assert.match(missing(command, bare)!, /Run "npm start" first/)
  for (const command of ['stop', 'node']) assert.equal(missing(command, bare), null)
  assert.match(missing('dev', good)!, /npm run build/)
  assert.equal(missing('dev', { ...good, has: () => true }), null)
  assert.match(missing('voices', bare)!, /Python 3\.12.*python3-venv/)
  assert.match(missing('voices', { ...bare, platform: 'win32' })!, /Python 3\.12.*winget/)
  assert.match(missing('voices', { ...bare, platform: 'darwin', arch: 'arm64' })!, /Python 3\.12.*brew/)
  assert.match(missing('voices', { ...good, platform: 'darwin' })!, /Intel.*onnxruntime/)
  for (const platform of ['linux', 'darwin', 'win32']) for (const command of ['start', 'voices']) assert.doesNotMatch(missing(command, { ...bare, platform })!, /\n|\. .*\. .*\. /)
})

test('a command with a variable is shown the way the system takes it', () => {
  assert.equal(withVariable('linux', 'PORT', 8788, 'npm start'), 'PORT=8788 npm start')
  assert.equal(withVariable('darwin', 'PORT', 8788, 'npm start'), 'PORT=8788 npm start')
  assert.match(withVariable('win32', 'PORT', 8788, 'npm start'), /^\$env:PORT=8788; npm start .* set PORT=8788&& npm start /)
})

test('a process is recognised by its command line', { skip: process.platform === 'win32' && 'nothing on Windows asks for it' }, () => {
  assert.ok(commandOf(process.platform, process.pid)?.includes(path.basename(import.meta.filename)))
  assert.equal(commandOf(process.platform, 2 ** 30), null)
})

test('a file that is busy for a moment is tried again on Windows, and only there', () => {
  let n = 0
  const busy = (times: number, code: string) => () => { if (n++ < times) throw Object.assign(new Error(code), { code }); return 'done' }
  assert.equal(patiently(busy(3, 'EPERM'), 'win32'), 'done')
  assert.equal(n, 4)
  n = 0
  assert.throws(() => patiently(busy(3, 'EPERM'), 'linux'), /EPERM/)
  assert.equal(n, 1)
  n = 0
  assert.throws(() => patiently(busy(3, 'ENOENT'), 'win32'), /ENOENT/)
  assert.equal(n, 1)
  n = 0
  assert.throws(() => patiently(busy(99, 'EBUSY'), 'win32'), /EBUSY/)
})

test('.env may come from Windows', () => {
  const line = `TELEGRAM_BOT_TOKEN=123456789:${'A'.repeat(35)}\r\n`
  for (const raw of [Buffer.from(line), Buffer.from('\uFEFF' + line), Buffer.from('\uFEFF' + line, 'utf16le')]) assert.equal(findToken(decodeEnv(raw)).state, 'ok')
})

test('a .bz2 file is unpacked without a program for it', async () => {
  const packed = Buffer.from(PACKED, 'base64')
  const read = async (parts: Buffer[]) => { const out: Buffer[] = []; for await (const b of bunzip2((async function* () { yield* parts })())) out.push(b); return Buffer.concat(out).toString() }
  // Three blocks, and a second file right behind the first one.
  const text = 'Привет, č! '.repeat(12_000) + 'aaaa' + 'b'.repeat(700) + '\n'
  assert.equal(await read([packed]), text)
  assert.equal(await read(Array.from(packed, (b) => Buffer.of(b))), text)
  await assert.rejects(read([packed.subarray(0, 100)]), /too early/)
  await assert.rejects(read([Buffer.from('<!doctype html>')]), /not a \.bz2/)
  const wrong = Buffer.from(packed)
  wrong[12]! ^= 1
  await assert.rejects(read([wrong]), /checksum/)
})

/** The smallest tar archive that holds these files. */
const tar = (files: [string, Buffer][]) => Buffer.concat([...files.flatMap(([name, data]) => {
  const head = Buffer.alloc(512)
  head.write(name, 0); head.write(data.length.toString(8).padStart(11, '0') + ' ', 124); head.write('0', 156)
  return [head, data, Buffer.alloc((512 - data.length % 512) % 512)]
}), Buffer.alloc(1024)])

test('the program for macOS is taken out of its archive, after the archive has been checked', async (t) => {
  const program = Buffer.alloc(3000, 'program')
  const archive = gzipSync(tar([['README', Buffer.from('x')], ['cloudflared', program]]))
  assert.throws(() => fromTar(tar([['other', program]]), 'cloudflared'), /not in the archive/)
  t.mock.method(globalThis, 'fetch', async () => new Response(archive))
  const file = path.join(tmp(), 'bin', 'cloudflared')
  await assert.rejects(fetchTunnel({ url: 'https://example.org/x.tgz', sha256: '0'.repeat(64), packed: true }, file), /checksum/)
  assert.deepEqual(fs.readdirSync(path.dirname(file)), [])
  await fetchTunnel({ url: 'https://example.org/x.tgz', sha256: createHash('sha256').update(archive).digest('hex'), packed: true }, file)
  assert.deepEqual(fs.readdirSync(path.dirname(file)), ['cloudflared'])
  assert.deepEqual(fs.readFileSync(file), program)
})

const python = pythons(process.platform).find(([p, ...args]) => spawnSync(p, [...args, '-c', 'import sys; sys.exit(sys.version_info < (3, 9))']).status === 0)
test('the voices understand every alphabet, whatever the system writes in', { skip: !python && 'no Python' }, () => {
  const dir = tmp()
  // In place of Piper: says which letters have arrived.
  fs.writeFileSync(path.join(dir, 'piper_tts.py'), 'class SynthesisConfig:\n  def __init__(self, **k): pass\nclass PiperVoice:\n  def load(p): return PiperVoice()\n  def synthesize(self, text, c): raise Exception(ascii(text))\n')
  const [program, ...args] = python!
  const r = spawnSync(program, [...args, path.join(import.meta.dirname, '../server/voice.py'), dir], { input: JSON.stringify({ id: 1, voice: 'v', text: 'سلام č' }) + '\n', encoding: 'utf8', env: { ...process.env, PYTHONPATH: dir, PYTHONIOENCODING: 'cp1252', PYTHONDONTWRITEBYTECODE: '1' } })
  assert.equal((JSON.parse(r.stdout) as { error: string }).error, "'\\u0633\\u0644\\u0627\\u0645 \\u010d'", r.stderr)
})

const PACKED = 'QlpoMTFBWSZTWeYctGEAgi4QbmAEUAIAAJJABABgACAAkCAaABNVIAZNpREtpREuZREuZREtJREsyiJaJREu5REsYlES0URLMoiXxREsZKIlqURL8xQVkmU1nIuofbAGx9EG5gBFACAACSQAQAYAAgAJAgGgATVSAGTGxREsSiJclES5KIlpKIlkoiWolSqu8SiJYSiJalESzKIl9KIlmURLRREvzFBWSZTWS1DH0wAFYyQbmAEUAIAAJJABABgACAAcEA0ACaqmgDJggmCCckE5IJqIJkgmqIJ3EE0QTJBPiCZIJogn4u5IpwoSBIiYL4BCWmg5MUFZJlNZ0y/69wAAAsEIwBAwAAAQAAggACEkYDAPnJ0lBYXckU4UJDTL/r3A'
