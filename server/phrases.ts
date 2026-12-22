// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import fs from 'node:fs'
import path from 'node:path'
import { Worker } from 'node:worker_threads'
import type { Phrase } from '../shared/api.ts'
import { log } from './config.ts'
import type { Db } from './db.ts'
import type { Health } from './lookup.ts'
import { list, readAnswer, text } from './outside.ts'
import { unsuitable } from './unsuitable.ts'
import { searchWords, type Answer, type HeadsUp, type Question, type Row } from './phrase-search.ts'

// Example sentences from Tatoeba: from the file made by scripts/fetch-phrases.ts, and from the
// site itself when the file is missing or has nothing.

/** Codes used by Tatoeba. */
export const TATOEBA: Record<string, string> = {
  en: 'eng', es: 'spa', de: 'deu', fr: 'fra', it: 'ita', pt: 'por', ja: 'jpn', ko: 'kor', zh: 'cmn', tr: 'tur', pl: 'pol', ar: 'ara', he: 'heb', ru: 'rus', uk: 'ukr', ka: 'kat',
  hy: 'hye', kk: 'kaz', sr: 'srp', nl: 'nld', sv: 'swe', no: 'nob', da: 'dan', fi: 'fin', is: 'isl', cs: 'ces', sk: 'slk', bg: 'bul', hr: 'hrv', sl: 'slv', mk: 'mkd', be: 'bel',
  ro: 'ron', hu: 'hun', el: 'ell', lt: 'lit', lv: 'lvs', et: 'est', az: 'aze', uz: 'uzb', mn: 'mon', fa: 'pes', ur: 'urd', hi: 'hin', bn: 'ben', ta: 'tam', th: 'tha', vi: 'vie',
  id: 'ind', ms: 'zsm', tl: 'tgl', ca: 'cat', gl: 'glg', eu: 'eus', ga: 'gle', cy: 'cym', sq: 'sqi', sw: 'swh', la: 'lat', eo: 'epo',
}

export class Phrases {
  private dir: string
  private cache: Db
  private fetcher: typeof fetch
  private health: Health | null
  private worker: Worker | null = null
  private waiting = new Map<number, (a: Answer) => void>()
  private next = 1

  constructor(dir: string, cache: Db, fetcher: typeof fetch = fetch, health: Health | null = null) {
    this.dir = dir
    this.cache = cache
    this.fetcher = fetcher
    this.health = health
  }
  /** Whether there are sentences on the disk. */
  get local(): boolean { return fs.existsSync(path.join(this.dir, 'phrases.db')) }

  /** Opens the file ahead of the first question. */
  start(): Worker {
    if (this.worker) return this.worker
    const w = new Worker(new URL('./phrase-search.ts', import.meta.url), { workerData: { phrases: this.dir }, execArgv: ['--disable-warning=ExperimentalWarning'], resourceLimits: { maxOldGenerationSizeMb: 700 } })
    this.worker = w
    // Looking for sentences must not keep a finished process alive.
    w.unref()
    w.on('message', (a: Answer) => {
      const done = this.waiting.get(a.id)
      this.waiting.delete(a.id)
      if (!this.waiting.size) w.unref()
      done?.(a)
    })
    const gone = (why: string) => {
      if (this.worker !== w) return
      this.worker = null
      log('phrases', why)
      for (const [id, done] of this.waiting) { this.waiting.delete(id); done({ id, phrases: [], error: why }) }
    }
    w.on('error', (e) => gone(e instanceof Error ? e.message : String(e)))
    w.on('exit', () => gone('search thread ended'))
    return w
  }
  /** Somebody is about to add words of these languages. */
  prepare(...langs: string[]): void { if (this.local) this.start().postMessage({ prepare: langs } satisfies HeadsUp) }

  private ask(q: Omit<Question, 'id'>): Promise<Phrase[]> {
    const w = this.start()
    const id = this.next++
    return new Promise((resolve) => {
      this.waiting.set(id, (a) => { if (a.error) log('phrases', a.error); resolve(a.phrases) })
      w.ref()
      w.postMessage({ ...q, id } satisfies Question)
    })
  }

  /** Up to `count` sentences that differ in meaning as much as possible. */
  async search(term: string, from: string, to: string, translations: string[], count = 3): Promise<Phrase[]> {
    const q = { term, from, to, translations, count }
    const found = this.local ? await this.ask(q) : []
    if (found.length) return found
    const rows = await this.online(term, from, to)
    return rows.length ? this.ask({ ...q, rows }) : []
  }

  private async online(term: string, from: string, to: string): Promise<Row[]> {
    const word = searchWords(term, from)[0]?.join(' ')
    if (!word || !TATOEBA[from] || !TATOEBA[to]) return []
    const key = `phrases:${from}|${to}|${word}`
    const hit = this.cache.prepare('SELECT value FROM suggestions WHERE key = ?').get(key) as { value: string } | undefined
    if (hit) return JSON.parse(hit.value) as Row[]
    const q = new URLSearchParams({ from: TATOEBA[from], to: TATOEBA[to], query: `="${word}"`, sort: 'words', trans_link: 'direct', orphans: 'no', unapproved: 'no' })
    const res = await this.fetcher(`https://tatoeba.org/en/api_v0/search?${q}`, { signal: AbortSignal.timeout(6000), headers: { 'user-agent': 'Mozilla/5.0' } })
    if (!res.ok) throw new Error(`status ${res.status}`)
    const data = (await readAnswer(res)) as { results?: unknown } | null
    this.health?.ok('tatoeba')
    const rows = list(data?.results).flatMap((r): Row[] => {
      const sentence = text(r.text)
      const tr = text(list((Array.isArray(r.translations) ? r.translations : []).flat())[0]?.text)
      return tr && tr.length <= 200 && !unsuitable(sentence, from) && !unsuitable(tr, to) && r.license && Number.isSafeInteger(r.id) && sentence.length <= 80 && sentence.split(/\s+/).length >= (['ja', 'zh', 'th'].includes(from) ? 1 : 3)
        ? [{ src: r.id as number, text: sentence, tr, by: text((r.user as { username?: unknown } | null)?.username).slice(0, 40) }] : []
    }).slice(0, 40)
    this.cache.prepare('INSERT OR REPLACE INTO suggestions (key, value, at) VALUES (?, ?, ?)').run(key, JSON.stringify(rows), Date.now())
    return rows
  }

}
