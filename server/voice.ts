// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { spawn, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { log } from './config.ts'
import { childEnv, venvPython } from './platform.ts'
import type { LocalVoice } from './tts.ts'

/**
 * Piper voices by language, files in data/voice next to a Python environment with piper-tts.
 * Only voices a speech recogniser understands about as well as people, measured in docs/DECISIONS.md:
 * nobody should learn a word from a bad one. "npm run voices" fetches what is listed here.
 */
export const VOICES: Record<string, string> = { fa: 'fa_IR-reza_ibrahim-medium', sl: 'sl_SI-artur-medium' }

/** Talks to a small Python process that is started when needed and leaves when it has been idle. */
export class Piper implements LocalVoice {
  private dir: string
  private python: string
  private child: ChildProcess | null = null
  private waiting = new Map<number, (wav: Buffer | null) => void>()
  private next = 1
  private idle: NodeJS.Timeout | null = null
  private ready: Set<string>

  constructor(dir: string) {
    this.dir = dir
    this.python = venvPython(process.platform, process.arch, dir)
    this.ready = new Set(fs.existsSync(this.python) ? Object.keys(VOICES).filter((l) => fs.existsSync(path.join(dir, `${VOICES[l]}.onnx`))) : [])
  }
  has(lang: string) { return this.ready.has(lang) }

  say(lang: string, text: string): Promise<Buffer | null> {
    if (!this.has(lang)) return Promise.resolve(null)
    const child = this.child ?? this.start()
    const id = this.next++
    return new Promise((resolve) => {
      const timer = setTimeout(() => { this.waiting.delete(id); resolve(null); log('voice', lang, 'takes too long'); this.stop() }, 60_000)
      this.waiting.set(id, (wav) => { clearTimeout(timer); resolve(wav) })
      child.stdin!.write(JSON.stringify({ id, voice: VOICES[lang], text }) + '\n')
      if (this.idle) clearTimeout(this.idle)
      this.idle = setTimeout(() => this.stop(), 120_000)
      this.idle.unref()
    })
  }
  private start(): ChildProcess {
    const child = spawn(this.python, [path.join(import.meta.dirname, 'voice.py'), this.dir], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'], env: childEnv(process.platform, process.env) })
    this.child = child
    child.stdin!.on('error', () => undefined)
    const end = () => {
      if (this.child === child) this.child = null
      for (const [id, done] of this.waiting) { this.waiting.delete(id); done(null) }
    }
    child.on('error', (e) => { log('voice', e.message); end() })
    child.on('exit', end)
    readline.createInterface({ input: child.stdout! }).on('line', (line) => {
      try {
        const r = JSON.parse(line) as { id: number; wav?: string; error?: string }
        if (r.error) log('voice', r.error)
        this.waiting.get(r.id)?.(r.wav ? Buffer.from(r.wav, 'base64') : null)
        this.waiting.delete(r.id)
      } catch { /* not an answer */ }
    })
    return child
  }
  stop() { this.child?.kill(); this.child = null }
}
