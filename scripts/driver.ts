// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Plays the app the way a person would: by tapping and typing in a phone-sized browser.
import type { Browser, ElementHandle, Page } from 'puppeteer-core'
import { spawn, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { UI_LANGS, type Lang } from '../shared/i18n/index.ts'
import { LOCALES } from '../shared/locales/index.ts'
import type { Exercise, Lesson } from '../shared/types.ts'
import { everyText } from '../tests/locale-rules.ts'
import { launch, ROOT, SHOTS } from './browser.ts'

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
export interface Opts { lang?: Lang; width?: number; height?: number; user?: number; dark?: boolean; scale?: number; /** Runs before the app is opened. */ before?: (page: Page) => Promise<void> }

export class Driver {
  page: Page
  lessons = new Map<string, Lesson>()
  current: Lesson | null = null
  problems: string[] = []
  seen = new Map<string, Set<string>>()
  prefix: string
  shootAll = false
  /** Writes the words of the letter exercise instead of tapping them together. */
  keyboard = false
  /** Requests that get lost on the way. */
  blocked: (url: string) => boolean = () => false
  lang: Lang = 'ru'
  constructor(page: Page, prefix: string) { this.page = page; this.prefix = prefix }

  static async open(b: Browser, port: number, prefix: string, o: Opts = {}): Promise<Driver> {
    const ctx = await b.createBrowserContext()
    const page = await ctx.newPage()
    await page.setViewport({ width: o.width ?? 390, height: o.height ?? 780, deviceScaleFactor: o.scale ?? 2, hasTouch: true, isMobile: true })
    if (o.dark) await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }])
    const d = new Driver(page, prefix)
    d.lang = o.lang ?? 'ru'
    // Telegram's script does nothing outside Telegram, and waiting for it makes every run slow.
    await page.setRequestInterception(true)
    page.on('request', (r) => void (r.url().startsWith('https://telegram.org') || d.blocked(r.url()) ? r.abort() : r.continue()))
    page.on('pageerror', (e) => d.problems.push(`page error: ${String(e)}`))
    page.on('console', (m) => { if (m.type() === 'error' && !/telegram|ERR_|404|429/.test(m.text())) d.problems.push(`console: ${m.text()}`) })
    // Until its answer has been read, a new lesson on the screen is not taken for the last one.
    page.on('request', (r) => { if (r.method() === 'POST' && /\/(lesson|trial)$/.test(r.url())) d.current = null })
    page.on('response', (r) => { if (/\/(lesson|trial)$/.test(r.url()) && r.ok()) void r.json().then((x: { lesson: Lesson }) => { d.lessons.set(x.lesson.id, x.lesson); d.current = x.lesson }).catch(() => undefined) })
    await o.before?.(page)
    await page.goto(`http://localhost:${port}/?dev=${o.user ?? 1}&lang=${o.lang ?? 'ru'}`, { waitUntil: 'load' })
    await page.waitForSelector('#app main', { timeout: 8000 }).catch(() => undefined)
    await sleep(400)
    return d
  }
  async shot(name: string) { await this.page.screenshot({ path: path.join(SHOTS, `${this.prefix}-${name}.png`) as `${string}.png` }); await this.layout(name) }
  has = async (sel: string) => (await this.page.$(sel)) !== null
  /** Taps what a person could tap: it is there, not disabled, and has come to rest. */
  async tap(sel: string) {
    const el = await this.page.waitForFunction((s) => {
      const e = document.querySelector(s)
      if (!e || e.matches(':disabled')) return null
      // A sheet that is still rising carries its buttons along. What moves forever is not waited for.
      for (let p: Element | null = e; p; p = p.parentElement) if (p.getAnimations().some((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity)) return null
      e.scrollIntoView({ block: 'center' })
      return e
    }, { timeout: 8000 }, sel).catch((e: unknown) => { throw new Error(`${sel} cannot be tapped`, { cause: e }) })
    await (el as ElementHandle<Element>).click()
    await sleep(90)
  }
  /** Begins the exercises. The greeting before them also goes away by itself, at any moment. */
  async skipIntro() {
    await this.page.waitForSelector('.lesson-intro, main.lesson', { timeout: 15_000 })
    await this.page.evaluate(() => document.querySelector<HTMLElement>('.lesson-intro')?.click())
    await this.page.waitForSelector('main.lesson')
  }
  /** Leaves the exercise and waits until it is gone, so that it is not solved a second time. */
  async next(sel = '#next') {
    const was = await this.page.$eval('main.lesson', (e) => `${(e as HTMLElement).dataset.id} ${(e as HTMLElement).dataset.attempt}`)
    await this.tap(sel)
    await this.page.waitForFunction((x) => { const e = document.querySelector<HTMLElement>('main.lesson'); return !e || `${e.dataset.id} ${e.dataset.attempt}` !== x }, { timeout: 8000 }, was)
  }
  /** Turns a page of the summary and waits until it is gone. */
  async turnPage() {
    const was = await this.page.$eval('main.results', (e) => (e as HTMLElement).dataset.page)
    await this.tap('#results-next')
    await this.page.waitForFunction((x) => document.querySelector<HTMLElement>('main.results')?.dataset.page !== x, { timeout: 8000 }, was)
  }
  async type(sel: string, text: string) {
    await this.page.waitForSelector(sel)
    await this.page.$eval(sel, (e, v) => {
      const el = e as HTMLInputElement
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, text)
    await sleep(60)
  }

  /** Looks for text that is cut off or sticks out of the screen. */
  async layout(where: string) {
    const found = await this.page.evaluate(() => {
      const out: string[] = []
      const W = document.documentElement.clientWidth
      const visible = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight }
      for (const e of document.querySelectorAll('#app *')) {
        if (e.closest('svg, .confetti, .nodes, .cast, .finale, .unit-head') || !visible(e)) continue
        const r = e.getBoundingClientRect()
        const text = (e as HTMLElement).innerText?.trim().slice(0, 40)
        if (r.right > W + 1 || r.left < -1) { if (!e.closest('.keys, .awning, .toasts')) out.push(`outside: ${e.className} "${text}" ${Math.round(r.left)}..${Math.round(r.right)}`) }
        const s = getComputedStyle(e)
        if (text && e.children.length === 0 && s.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !e.matches('.at-home .bubble') && s.display !== 'inline') out.push(`cut: ${e.className} "${text}"`)
        if (text && s.overflowY === 'hidden' && e.scrollHeight > e.clientHeight + 4 && !e.closest('.room, .stage, .flag, .window') && e.clientHeight > 0 && !/^(MAIN|HTML|BODY)$/.test(e.tagName) && e.id !== 'app') out.push(`cut below: ${e.className} "${text}"`)
        if (e.tagName === 'BUTTON' && !e.matches('.card, .word-row, .pair, .note') && text && e.closest('.two-btn, .seg, .tabbar')) {
          // More than two lines in a small button look broken even when they fit.
          const range = document.createRange(); range.selectNodeContents(e)
          const tops = new Set([...range.getClientRects()].filter((x) => x.height > 8 && x.width > 4).map((x) => Math.round(x.top / 6)))
          if (tops.size > 3) out.push(`many lines: ${e.className} "${text}"`)
        }
        if (/undefined|NaN|\[object|\{\w+\}/.test(text ?? '')) out.push(`bad text: "${text}"`)
      }
      const buttons = [...document.querySelectorAll('button')].filter(visible).filter((b) => !b.innerText.trim() && !b.getAttribute('aria-label') && !b.closest('.answer-line'))
      for (const b of buttons) out.push(`button without a name: ${b.className}`)
      // Two texts on top of each other.
      const leaves = [...document.querySelectorAll<HTMLElement>('#app *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && !e.closest('svg, .streak-pop, .streak-hero, .scene-flame, .toasts, .type-box.off, .nodes') && visible(e))
      const open = document.querySelector('.overlay')
      const texts = leaves.filter((e) => !open || open.contains(e)).map((e) => {
        const range = document.createRange(); range.selectNodeContents(e)
        const t = range.getBoundingClientRect()
        const r = { left: t.left, right: t.right, top: t.top, bottom: t.bottom }
        // What has been scrolled away is not in anybody's way.
        for (let box = e.parentElement; box && box.id !== 'app'; box = box.parentElement) if (getComputedStyle(box).overflowY !== 'visible') { const c = box.getBoundingClientRect(); r.top = Math.max(r.top, c.top); r.bottom = Math.min(r.bottom, c.bottom) }
        return { e, r, fixed: !!e.closest('.fab, .lesson-foot, .select-bar, .sticky-save, .unit-head, .feedback, .continue, footer') }
      })
      for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
        const [a, b] = [texts[i]!, texts[j]!]
        if (a.fixed !== b.fixed || a.e.contains(b.e) || b.e.contains(a.e)) continue
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
        const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
        const inline = getComputedStyle(a.e).display === 'inline' && a.e.parentElement === b.e.parentElement
        if (w > 3 && h > 5 && h > 0.35 * Math.min(a.r.bottom - a.r.top, b.r.bottom - b.r.top) && !inline) out.push(`overlap: "${a.e.innerText.slice(0, 25)}" and "${b.e.innerText.slice(0, 25)}"`)
      }
      return { out: [...new Set(out)].slice(0, 8), texts: leaves.map((e) => (e.innerText ?? '').trim()) }
    })
    for (const f of found.out) this.problems.push(`${where}: ${f}`)
    for (const s of new Set(found.texts)) if (this.foreign.has(s)) this.problems.push(`${where}: another interface language: "${s}"`)
  }
  private others: Set<string> | null = null
  /** Texts that only other languages have. */
  private get foreign(): Set<string> {
    if (!this.others) {
      const plain = (l: Lang) => everyText(LOCALES[l].ui).filter((x) => !x.args.length && x.text.length > 3).map((x) => x.text)
      this.others = new Set(UI_LANGS.filter((l) => l !== this.lang).flatMap(plain))
      for (const s of [...plain(this.lang), ...Object.values(LOCALES[this.lang].languages), ...UI_LANGS.map((l) => LOCALES[l].ui.langName)]) this.others.delete(s)
    }
    return this.others
  }

  close() { return this.page.browserContext().close() }

  /** The first visit up to the question which words to learn: hello, language, one minute of playing. */
  async firstVisit(code: string, shots = false): Promise<void> {
    await this.tap('#begin'); await sleep(250)
    await this.tap(`[data-lang="${code}"]`)
    await this.page.waitForSelector('.lesson-intro, main.lesson', { timeout: 15_000 })
    if (await this.has('.lesson-intro')) await this.page.click('.lesson-intro').catch(() => undefined)
    for (let guard = 0; guard < 25 && !await this.has('#own-words'); guard++) { await sleep(150); const cur = await this.exercise(); if (cur) await this.solve(cur.ex, true) }
    await sleep(500)
    if (shots) await this.shot('trial-done')
    await this.tap('#own-words'); await sleep(350)
    this.seen.clear()
  }

  async exercise(): Promise<{ ex: Exercise; attempt: number } | null> {
    const info = await this.page.$eval('main.lesson', (e) => ({ id: (e as HTMLElement).dataset.id!, type: (e as HTMLElement).dataset.ex!, attempt: Number((e as HTMLElement).dataset.attempt) })).catch(() => null)
    if (!info) return null
    for (let i = 0; i < 400 && !this.current; i++) await sleep(20)
    const ex = this.current!.exercises.find((x) => x.id === info.id)!
    return { ex: info.type === ex.type ? ex : ({ ...ex, type: info.type } as Exercise), attempt: info.attempt }
  }

  /** Solves the exercise on the screen. `right` decides how. */
  async solve(ex: Exercise, right: boolean): Promise<void> {
    const p = this.page
    const note = async (tag: string) => {
      const key = `${ex.type}-${tag}`
      const set = this.seen.get(ex.type) ?? new Set()
      if (!set.has(tag) || this.shootAll) { set.add(tag); this.seen.set(ex.type, set); await sleep(380); await this.shot(`ex-${key}`) }
    }
    if (ex.type !== 'match' && ex.type !== 'speed') await note('ask')
    switch (ex.type) {
      case 'intro': await this.next('#got-it'); return
      case 'trueFalse': await this.tap(ex.truth === right ? '#yes' : '#no'); break
      case 'chooseTr': case 'chooseTerm': case 'listenChoose': case 'gap': {
        const i = right ? ex.correct : (ex.correct + 1) % ex.options.length
        await this.tap(`.options .option:nth-child(${i + 1})`)
        await this.tap('#check')
        break
      }
      case 'typeTerm': case 'listenType': case 'typeTr': await this.type('#answer', right ? ex.accept[0]! : 'qqqqq'); await this.tap('#check'); break
      case 'fix': await this.tap(`[data-word="${ex.wrong}"]`); await this.type('#answer', right ? ex.answer : 'qqqqq'); await note('typed'); await this.tap('#check'); break
      case 'tiles': {
        if (await this.has('.type-box.off') === this.keyboard) await this.tap('#tiles-mode')
        if (this.keyboard) {
          if (!await p.$eval('#answer', (e) => e === document.activeElement)) this.problems.push('tiles: the field has no focus')
          await note('written-ask')
          await this.type('#answer', right ? ex.accept[0]! : 'qqqqq'); await note('written'); await this.tap('#check'); break
        }
        const plain = ex.term.replace(/\s*[(（].*?[)）]\s*/g, '').trim()
        const need = ex.joiner === ' ' ? plain.split(/\s+/) : [...new Intl.Segmenter().segment(plain)].map((s) => s.segment).filter((s) => /[\p{L}\p{N}]/u.test(s))
        for (const t of right ? need : need.slice(0, 1)) {
          const ok = await p.evaluate((x) => { const b = [...document.querySelectorAll<HTMLButtonElement>('.bank .tile')].find((e) => !e.disabled && e.dataset.tile === x); b?.click(); return !!b }, t)
          if (!ok) this.problems.push(`tiles: no tile "${t}" for "${plain}"`)
          await sleep(40)
        }
        await this.tap('#check')
        break
      }
      case 'match': {
        const ids = await p.$$eval('[data-side="0"]', (els) => els.map((e) => (e as HTMLElement).dataset.pair!))
        if (!right && ids.length > 1) { await this.tap(`[data-side="0"][data-pair="${ids[0]}"]`); await this.tap(`[data-side="1"][data-pair="${ids[1]}"]`); await note('miss'); await sleep(650) }
        for (const [n, id] of ids.entries()) { await this.tap(`[data-side="0"][data-pair="${id}"]`); await this.tap(`[data-side="1"][data-pair="${id}"]`); if (n === 1) await note('half') }
        await sleep(600)
        break
      }
      case 'speed': {
        await note('ready')
        await this.tap('#speed-start')
        for (let i = 0; i < ex.items.length; i++) {
          if (i === 2) await note('run')
          const it = ex.items[i]!
          const k = right ? it.correct : 1 - it.correct
          await p.waitForFunction((n) => document.querySelectorAll('.dots i.good, .dots i.bad').length === n && !document.querySelector('.options.two .good, .options.two .bad'), { timeout: 5000 }, i).catch(() => undefined)
          await p.click(`.options.two .option:nth-child(${k + 1})`).catch(() => undefined)
          await sleep(right ? 260 : 760)
        }
        await sleep(300)
        break
      }
    }
    await p.waitForSelector('.feedback', { timeout: 6000 })
    const good = await this.has('.feedback.good')
    if (good !== right) this.problems.push(`${ex.type}: expected ${right ? 'right' : 'wrong'}, the app says ${good ? 'right' : 'wrong'}`)
    await note(right ? 'right' : 'wrong')
    await this.next()
  }

  /** Plays to the end and returns the pages of the summary. `answer` picks right or wrong for each first attempt. */
  async play(answer: (ex: Exercise, n: number) => boolean = () => true, shots = false): Promise<string[]> {
    await this.page.waitForSelector('main.lesson, .lesson-intro', { timeout: 10_000 })
    if (await this.has('.lesson-intro')) { await sleep(300); if (shots) await this.shot('lesson-intro'); await this.page.click('.lesson-intro').catch(() => undefined) }
    let n = 0
    for (let guard = 0; guard < 120; guard++) {
      await sleep(140)
      if (await this.has('main.results')) break
      if (await this.has('#retry-go')) { if (shots) { await sleep(300); await this.shot('retry') } await this.tap('#retry-go'); continue }
      const cur = await this.exercise()
      if (!cur) continue
      await this.solve(cur.ex, cur.attempt > 1 ? true : answer(cur.ex, n++))
    }
    const pages: string[] = []
    for (let guard = 0; guard < 12 && await this.has('main.results'); guard++) {
      const name = await this.page.$eval('main.results', (e) => (e as HTMLElement).dataset.page!)
      pages.push(name)
      await sleep(1300)
      if (shots) await this.shot(`result-${pages.length}-${name}`)
      await this.turnPage()
      await sleep(350)
    }
    for (let guard = 0; guard < 8 && await this.has('main.scene'); guard++) {
      if (guard === 0) pages.push('scene')
      await sleep(350)
      if (shots) await this.shot(`scene-${guard + 1}`)
      await this.tap('#scene-next')
    }
    await sleep(500)
    if (await this.has('#goal-save')) { if (shots) await this.shot('goal'); await this.tap('#goal-save'); await sleep(450) }
    return pages
  }
}

export async function devServer(port: number, fresh = true): Promise<{ stop: () => void }> {
  const data = path.join(ROOT, 'data-dev', `run-${port}`)
  if (fresh) fs.rmSync(data, { recursive: true, force: true, maxRetries: 10 }) // Windows may still hold a file
  const child: ChildProcess = spawn(process.execPath, ['server/dev.ts'], { cwd: ROOT, env: { ...process.env, DEV_PORT: String(port), DEV_DATA: data }, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true })
  for (let i = 0; i < 50; i++) { await sleep(150); if (await fetch(`http://localhost:${port}/healthz`).then((r) => r.ok, () => false)) break }
  return { stop: () => child.kill() }
}
export { launch }
