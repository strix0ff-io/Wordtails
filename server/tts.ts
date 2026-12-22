// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { getLanguage } from '../shared/languages.ts'
import { log } from './config.ts'
import type { Health } from './lookup.ts'
import { readBytes } from './outside.ts'
import { replaceFile } from './files.ts'

// Pronunciation: fetched once from a free speech service and kept on disk for good, so
// playback works in every WebView and keeps working when the service is down.

const MAX_CHARS = 180
/** About two gigabytes. Whoever has more words than this has another problem. */
const MAX_FILES = 150_000

/** A voice on this machine: the only one for some languages, a stand-in for the others. */
export interface LocalVoice { has(lang: string): boolean; say(lang: string, text: string): Promise<Buffer | null> }

export class Speech {
  private busy = new Map<string, Promise<string | null>>()
  private failedUntil = new Map<string, number>()
  private pausedUntil = 0
  private queue: { lang: string; text: string }[] = []
  private working = false
  private dir: string
  private fetcher: typeof fetch
  private known = new Set<string>()
  private local: LocalVoice | null
  /** How many recordings may lie on the disk. */
  room = MAX_FILES
  private health: Health | null

  constructor(dir: string, fetcher: typeof fetch = fetch, local: LocalVoice | null = null, health: Health | null = null) {
    this.dir = dir
    this.local = local
    this.health = health
    this.fetcher = fetcher
    fs.mkdirSync(dir, { recursive: true })
    for (const f of fs.readdirSync(dir)) if (/\.(mp3|wav)$/.test(f)) this.known.add(f)
  }

  /** What is read aloud: without clarifications in brackets. */
  static spoken(text: string): string {
    const bare = text.replace(/\s*[(（][^)）]*[)）]\s*/g, ' ').replace(/\s+/g, ' ').trim()
    return bare || text.trim()
  }
  private name(lang: string, text: string) {
    return `${lang}-${createHash('sha1').update(Speech.spoken(text)).digest('hex').slice(0, 20)}`
  }
  /** The recording on the disk, from whichever voice it came. */
  private found(lang: string, text: string): string | null {
    const n = this.name(lang, text)
    return this.known.has(`${n}.mp3`) ? `${n}.mp3` : this.known.has(`${n}.wav`) ? `${n}.wav` : null
  }

  supports(lang: string) { return getLanguage(lang).tts !== null || !!this.local?.has(lang) }

  /** The word can be played without asking anyone. */
  ready(lang: string, text: string) { return this.supports(lang) && this.found(lang, text) !== null }

  async get(lang: string, text: string): Promise<string | null> {
    const say = Speech.spoken(text)
    if (!this.supports(lang) || !say || say.length > MAX_CHARS) return null
    const have = this.found(lang, text)
    if (have) return path.join(this.dir, have)
    const name = this.name(lang, text)
    if ((this.failedUntil.get(name) ?? 0) > Date.now()) return null
    let job = this.busy.get(name)
    if (!job) {
      job = this.record(lang, say, name).finally(() => this.busy.delete(name))
      this.busy.set(name, job)
    }
    return job
  }

  private async record(lang: string, say: string, name: string): Promise<string | null> {
    if (this.known.size >= this.room) { log('tts', 'the folder is full'); this.failedUntil.set(name, Date.now() + 3_600_000); return null }
    const voice = getLanguage(lang).tts
    if (voice && this.pausedUntil <= Date.now()) {
      try { return this.store(`${name}.mp3`, await this.download(voice, say)) } catch (e) {
        const why = e instanceof Error ? e.message : String(e)
        this.health?.fail('speech', why)
        log('tts', voice, why)
      }
    }
    const own = this.local?.has(lang) ? await this.local.say(lang, say).catch(() => null) : null
    if (own) try { return this.store(`${name}.wav`, own) } catch (e) { log('tts', e instanceof Error ? e.message : String(e)) }
    if (this.failedUntil.size > 5000) this.failedUntil.clear()
    this.failedUntil.set(name, Date.now() + 60_000)
    return null
  }
  private store(name: string, data: Buffer): string {
    const file = path.join(this.dir, name)
    const tmp = `${file}.${process.pid}.tmp`
    fs.writeFileSync(tmp, data)
    replaceFile(tmp, file)
    this.known.add(name)
    return file
  }

  private async download(voice: string, say: string): Promise<Buffer> {
    const q = new URLSearchParams({ ie: 'UTF-8', client: 'tw-ob', tl: voice, q: say })
    const res = await this.fetcher(`https://translate.google.com/translate_tts?${q}`, { signal: AbortSignal.timeout(6000), headers: { 'user-agent': 'Mozilla/5.0' } })
    if (res.status === 429 || res.status >= 500) this.pausedUntil = Date.now() + 5 * 60_000
    if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('audio/')) throw new Error(`speech service answered ${res.status}`)
    // A word takes some 10 KB.
    const data = await readBytes(res, 1_000_000)
    if (data.length < 500) throw new Error('speech service sent no sound')
    this.health?.ok('speech')
    return data
  }

  /** Prepares sound in the background, one word at a time. */
  prefetch(lang: string, texts: string[]): void {
    if (!this.supports(lang)) return
    for (const text of texts) if (!this.ready(lang, text)) this.queue.push({ lang, text })
    if (this.queue.length > 2000) this.queue.length = 2000
    void this.drain()
  }
  private async drain() {
    if (this.working) return
    this.working = true
    try {
      for (let job = this.queue.shift(); job; job = this.queue.shift()) {
        if (this.ready(job.lang, job.text)) continue
        await this.get(job.lang, job.text)
        // Recordings for later must not keep a finished process alive.
        await new Promise((r) => setTimeout(r, 250).unref())
      }
    } finally { this.working = false }
  }

  /** Waits a moment for the words of a lesson that is about to start. */
  async ensure(lang: string, texts: string[], ms: number): Promise<void> {
    const missing = texts.filter((t) => !this.ready(lang, t))
    if (!missing.length || !this.supports(lang)) return
    await Promise.race([Promise.all(missing.map((t) => this.get(lang, t))), new Promise((r) => setTimeout(r, ms))])
  }
}
