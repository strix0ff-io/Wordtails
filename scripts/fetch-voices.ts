// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Sets up the voices on this machine: npm run voices
// A Python environment with Piper in data/voice and one model for every language listed in
// server/voice.ts. Needs Python with venv, about 400 MB on the disk.
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { VOICE_DATA } from '../server/config.ts'
import { PYTHON_FITS, pythons, venvDir, venvPython } from '../server/platform.ts'
import { VOICES } from '../server/voice.ts'
import { download } from './download.ts'

/** The state of the collection in which the voices were listened to and measured. */
const MODELS = 'https://huggingface.co/rhasspy/piper-voices/resolve/f91ed70ea42ea6cd64ed84e69e1d005dade0b9d7'
/** A voice without checksums here is not fetched. */
const SHA256: Record<string, string> = {
  'fa_IR-reza_ibrahim-medium.onnx': '2651a4faf8cd2ccc3c66d2bfee165a3513e7ad65aabea99773bb756aab7b51ec',
  'fa_IR-reza_ibrahim-medium.onnx.json': 'cf082030ba08b2fa75feab74fdcd924f3a3d17e48dbfd4a47b56db645245a6ad',
  'sl_SI-artur-medium.onnx': '9222ed93ef425524ad4be0b083369af8ea8db18455576a6016b154192f4ed38c',
  'sl_SI-artur-medium.onnx.json': '741283430f1fa2be5c61717c6f1fe795a7b9f537491927340dd12f90f3b3cc04',
}
/** Finished packages only: building one would run whatever its set-up script says. */
const PACKAGES = ['piper-tts==1.9.2', 'onnxruntime==1.32.0', 'numpy==2.5.5', 'protobuf==7.37.1', 'flatbuffers==26.12.11', 'packaging==26.4', 'pathvalidate==3.3.1']
const python = venvPython(process.platform, process.arch, VOICE_DATA)
fs.mkdirSync(VOICE_DATA, { recursive: true })
if (!fs.existsSync(python)) {
  console.log('Python environment')
  const own = pythons(process.platform).find(([p, ...args]) => spawnSync(p, [...args, '-c', PYTHON_FITS], { stdio: 'ignore' }).status === 0)
  if (!own) throw new Error('no fitting Python, see: node scripts/requirements.js voices')
  const [program, ...args] = own
  const env = venvDir(process.platform, process.arch, VOICE_DATA)
  try {
    execFileSync(program, [...args, '-m', 'venv', env], { stdio: 'inherit' })
    execFileSync(python, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '--only-binary', ':all:', ...PACKAGES], { stdio: 'inherit' })
  } catch {
    // Half an environment would be taken for a finished one.
    fs.rmSync(env, { recursive: true, force: true, maxRetries: 10 })
    console.error('The voices could not be installed: see the message of pip above. "No matching distribution" means that a package has no finished version for this system. The app works without them.')
    process.exit(1)
  }
}
for (const name of Object.values(VOICES)) {
  // sl_SI-artur-medium lies in sl/sl_SI/artur/medium.
  const [locale, speaker, quality] = name.split('-') as [string, string, string]
  for (const ext of ['.onnx.json', '.onnx']) {
    const file = path.join(VOICE_DATA, name + ext)
    if (fs.existsSync(file)) continue
    console.log(`  ${name}${ext}`)
    const sum = SHA256[name + ext]
    if (!sum) throw new Error(`${name}${ext}: no checksum in scripts/fetch-voices.ts`)
    try { await download(`${MODELS}/${locale.split('_')[0]}/${locale}/${speaker}/${quality}/${name}${ext}`, file, sum) } catch (e) {
      console.error(`The voice could not be downloaded from huggingface.co (${e instanceof Error ? e.message : String(e)}). Check the internet connection and whether a proxy, VPN or firewall is in the way, then run "npm run voices" again.`)
      process.exit(1)
    }
  }
}
console.log('Done. The app picks them up after "npm run restart".')
