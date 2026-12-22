// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import fs from 'node:fs'
import type { Health } from './lookup.ts'
import { replaceFile } from './files.ts'

// The services the app leans on are free and unofficial. Nobody is told when one of them stops
// answering, so the app keeps count, and "npm run status" shows it.

export interface ServiceState { ok: number; fail: number; lastOk: string | null; lastFail: string | null; why: string; /** Failures since the last success. */ row: number }
export type HealthReport = Record<string, ServiceState>

export class HealthLog implements Health {
  report: HealthReport = {}
  private file: string | null
  private now: () => number
  private timer: NodeJS.Timeout | null = null

  constructor(file: string | null, now: () => number = Date.now) {
    this.file = file
    this.now = now
    try { if (file) this.report = JSON.parse(fs.readFileSync(file, 'utf8')) as HealthReport } catch { /* nothing known yet */ }
  }
  private of(service: string): ServiceState { return (this.report[service] ??= { ok: 0, fail: 0, lastOk: null, lastFail: null, why: '', row: 0 }) }
  ok(service: string) { const s = this.of(service); s.ok++; s.row = 0; s.lastOk = new Date(this.now()).toISOString(); this.save() }
  fail(service: string, why: string) { const s = this.of(service); s.fail++; s.row++; s.lastFail = new Date(this.now()).toISOString(); s.why = why.slice(0, 120); this.save() }
  /** Written at most every few seconds, and only when something has changed. */
  private save() {
    if (!this.file || this.timer) return
    this.timer = setTimeout(() => {
      this.timer = null
      try { fs.writeFileSync(this.file + '.tmp', JSON.stringify(this.report, null, 2)); replaceFile(this.file + '.tmp', this.file!) } catch { /* the folder may be unreachable for a moment */ }
    }, 3000)
    this.timer.unref()
  }
}

/** Broken: the last attempts failed one after another. One failure among many successes is ordinary weather. */
export const isBroken = (s: ServiceState): boolean => s.row >= 3 || (s.ok === 0 && s.fail > 0)
