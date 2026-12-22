// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Films a page frame by frame. The page gets a clock that stands still between two frames, so a
// recording runs smoothly however long a picture takes, and the same on every computer.
import type { Page } from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'
import { chance, START } from './clock.ts'

/** Runs in the page before anything else: time, timers and chance in our hands. */
function clockwork(start: number, random: string) {
  const w = window as unknown as Record<string, unknown>
  const Real = Date
  const real = { set: window.setTimeout.bind(window), every: window.setInterval.bind(window), stop: window.clearInterval.bind(window), now: performance.now.bind(performance), fetch: window.fetch.bind(window) }
  let now = 0
  let ids = 1
  let timers: { id: number; at: number; every: number; run: () => void }[] = []
  let frames: { id: number; run: (t: number) => void }[] = []
  window.Date = class extends Real { constructor(...a: unknown[]) { if (a.length) super(...(a as [number])); else super(start + now) } static override now() { return start + now } } as DateConstructor
  performance.now = () => now
  const next: number[] = []
  const rest = (0, eval)(random) as () => number
  Math.random = () => next.shift() ?? rest()
  const add = (every: boolean) => (run: TimerHandler, ms = 0, ...a: unknown[]) => { timers.push({ id: ++ids, at: now + Math.max(1, ms), every: every ? Math.max(1, ms) : 0, run: () => (run as (...x: unknown[]) => void)(...a) }); return ids }
  const drop = (id?: number) => { timers = timers.filter((t) => t.id !== id) }
  Object.assign(window, { setTimeout: add(false), setInterval: add(true), clearTimeout: drop, clearInterval: drop, requestAnimationFrame: (run: (t: number) => void) => { frames.push({ id: ++ids, run }); return ids }, cancelAnimationFrame: (id: number) => { frames = frames.filter((f) => f.id !== id) } })
  let open = 0
  window.fetch = async (...a) => { open++; try { const r = await real.fetch(...a); const body = await r.clone().arrayBuffer(); void body; return r } finally { real.set(() => open--, 0) } }
  const pass = (ms: number) => {
    const end = now + ms
    for (;;) {
      const due = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]
      if (!due) break
      now = Math.max(now, due.at)
      if (due.every) due.at += due.every; else drop(due.id)
      due.run()
    }
    now = end
    const f = frames
    frames = []
    for (const x of f) x.run(now)
  }
  const seen = new WeakSet<Animation>()
  const animations = (ms: number) => {
    for (const a of document.getAnimations()) {
      if (!seen.has(a)) { seen.add(a); a.pause(); a.currentTime = 0; continue }
      const at = Number(a.currentTime ?? 0) + ms
      if (a.playState === 'finished') continue
      if (at >= Number(a.effect?.getComputedTiming().endTime ?? Infinity)) a.finish(); else a.currentTime = at
    }
  }
  let last = 0
  let alive: number | null = null
  w.film = {
    next: (...n: number[]) => next.push(...n),
    busy: () => open > 0,
    /** Lets time run by itself, for what nobody needs to see. */
    play: () => { last = real.now(); alive ??= real.every(() => { const t = real.now(); pass(t - last); last = t }, 8); for (const a of document.getAnimations()) if (a.playState === 'paused') a.play() },
    hold: () => { if (alive !== null) real.stop(alive); alive = null; for (const a of document.getAnimations()) { seen.add(a); if (a.playState === 'running') a.pause() } },
    step: (ms: number) => { pass(ms); animations(ms) },
  }
  ;(w.film as { play: () => void }).play()
}
interface Control { next: (...n: number[]) => void; busy: () => boolean; play: () => void; hold: () => void; step: (ms: number) => void }
declare global { interface Window { film: Control } }

export class Film {
  page: Page
  dir: string
  fps: number
  n = 0
  private constructor(page: Page, dir: string, fps: number) { this.page = page; this.dir = dir; this.fps = fps }
  static async start(page: Page, dir: string, fps = 20): Promise<Film> {
    fs.rmSync(dir, { recursive: true, force: true })
    fs.mkdirSync(dir, { recursive: true })
    await page.evaluateOnNewDocument(clockwork, START, `(${chance.toString()})(11)`)
    return new Film(page, dir, fps)
  }
  /** Leaves the page to itself, then waits until nothing is on its way any more. */
  async live(run: () => Promise<unknown>) { await this.page.evaluate(() => window.film.play()); await run(); await this.quiet(); await this.page.evaluate(() => window.film.hold()) }
  /** Asked from outside, because the timers of the page stand still. */
  private async quiet() { for (let i = 0; i < 2000 && await this.page.evaluate(() => window.film.busy()); i++) await new Promise((r) => setTimeout(r, 10)) }
  next = (...n: number[]) => this.page.evaluate((x) => window.film.next(...x), n)
  /** The name of a picture ends with the time it stays, in milliseconds. */
  async frame(ms = 1000 / this.fps) {
    await this.page.evaluate((ms) => window.film.step(ms), ms)
    await this.quiet()
    fs.writeFileSync(path.join(this.dir, `${String(this.n++).padStart(4, '0')}-${ms}.png`), await this.page.screenshot({ type: 'png', optimizeForSpeed: true }))
  }
  /** What a touch has set in motion is filmed at full speed, breathing and blinking with half of it. */
  async wait(ms: number) { const one = 1000 / this.fps; let left = ms; for (; left > Math.max(0, ms - 350); left -= one) await this.frame(); for (; left > 0; left -= one * 2) await this.frame(one * 2) }
  /** A finger comes down, and what lies under it is pressed. With `cut` nobody sees what comes next. */
  async tap(sel: string, cut = false): Promise<void> {
    await this.page.waitForSelector(sel, { timeout: 8000 })
    const at = await this.page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })
    for (const k of [0.4, 0.85, 1]) { await this.finger(at[0]!, at[1]!, k); await this.frame() }
    await this.page.$eval(sel, (e) => { if (e.matches('input,textarea')) (e as HTMLElement).focus(); else (e as HTMLElement).click(); if (!e.closest('svg')) e.dispatchEvent(new Event('pointerdown', { bubbles: true })) })
    if (cut) return this.finger(at[0]!, at[1]!, 0)
    for (const k of [1, 0.55, 0]) { await this.finger(at[0]!, at[1]!, k); await this.frame() }
  }
  private finger = (x: number, y: number, k: number) => this.page.evaluate((x, y, k) => {
    const f = document.getElementById('finger') ?? document.body.appendChild(Object.assign(document.createElement('i'), { id: 'finger' }))
    f.style.cssText = `position:fixed;z-index:9999;pointer-events:none;left:${x - 21}px;top:${y - 21}px;width:42px;height:42px;border-radius:50%;background:rgba(60,70,80,.32);box-shadow:0 0 0 2px rgba(255,255,255,.7);opacity:${k};transform:scale(${1.5 - k * 0.5})`
  }, x, y, k)
  async type(sel: string, text: string) {
    let sum = ''
    for (const c of text) {
      sum += c
      await this.page.$eval(sel, (e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })) }, sum)
      await this.wait(110)
    }
  }
  async scroll(sel: string, by: number, ms: number) {
    const from = await this.page.$eval(sel, (e) => e.scrollTop)
    const n = Math.round((ms * this.fps) / 1000)
    for (let i = 1; i <= n; i++) {
      const k = i / n
      await this.page.$eval(sel, (e, v) => { e.scrollTop = v }, from + by * (k * k * (3 - 2 * k)))
      await this.frame()
    }
  }
}
