// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Films the app for the README: node scripts/readme/app.ts <folder for the frames> [language…] [only=lesson,path,stall]
// Needs a build (npm run build). encode.py turns the frames into pictures.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { UI_LANGS, isLang, type Lang } from '../../shared/i18n/index.ts'
import { launch, ROOT } from '../browser.ts'
import { Driver, sleep } from '../driver.ts'
import { Film } from './film.ts'
import { courseOf, live } from './life.ts'

const [out = '', ...rest] = process.argv.slice(2)
const only = rest.find((x) => x.startsWith('only='))?.slice(5).split(',') ?? ['lesson', 'path', 'stall']
const langs = rest.filter(isLang)
const WIDTH = 360
const HEIGHT = 640
const LOOKUP = { es: 'paraguas', en: 'umbrella' }

const scenes: Record<string, { world: Parameters<typeof live>[2]; play: (f: Film, d: Driver, ui: Lang) => Promise<void> }> = {
  /** The heart of the app: a new word, a lesson with it, the reward. */
  lesson: {
    world: { days: 5, extra: 2, buttons: 140, owned: ['room-dog', 'room-cat', 'room-fox', 'room-hedgehog'] },
    async play(f, d, ui) {
      await f.wait(900)
      await f.tap('#fab-add'); await f.wait(500)
      await f.tap('#add-term'); await f.type('#add-term', LOOKUP[courseOf(ui)])
      await f.wait(1700)
      await f.tap('#add-save'); await f.wait(1200)
      await f.tap('.sheet-head .icon-btn'); await f.wait(500)
      await f.next(0.1, 0.1)
      await f.tap('#continue'); await f.wait(1300)
      const seen = new Set<string>()
      for (let i = 0; i < 40 && !await d.has('main.results'); i++) {
        const cur = await d.exercise()
        if (!cur) { await f.live(() => sleep(120)); continue }
        const fresh = 'term' in cur.ex && cur.ex.term === LOOKUP[courseOf(ui)]
        console.log(ui, cur.ex.type, fresh ? 'new' : '')
        const kind = cur.ex.type
        if (!seen.has(kind) && (kind === 'match' || (fresh && (kind === 'intro' || kind === 'tiles')))) { seen.add(kind); await solve(f, d, cur.ex) }
        else await f.live(async () => { d.seen.set(kind, new Set(['ask', 'right', 'half', 'ready', 'run', 'typed'])); await d.solve(cur.ex, true); await sleep(250) })
      }
      await f.wait(2000)
      await f.tap('#results-next'); await f.wait(2400)
      await f.tap('#results-next'); await f.live(() => f.page.$eval('main.scroll', (e) => { e.scrollTop = 0 })); await f.wait(700)
    },
  },
  /** Who lives on the path, and what the path looks like. */
  path: {
    world: { owned: ['room-dog', 'room-cat', 'room-fox', 'room-hedgehog'] },
    async play(f) {
      await f.wait(1300)
      for (const who of [2, 1, 3]) { await f.next(who / 4 + 0.05, 0.3); await f.tap('.greeting'); await f.wait(1700) }
      await f.scroll('main.scroll', 420, 1500); await f.wait(1000)
    },
  },
  /** Something new for the wardrobe. */
  stall: {
    world: { owned: ['bow'], buttons: 415 },
    async play(f) {
      await f.live(async () => { await f.page.click('#tab-shop'); await sleep(700) })
      await f.wait(1000)
      await f.scroll('main.scroll', 300, 700); await f.wait(200)
      const id = await f.page.$eval('.window .shop-grid .item', (e) => e.id)
      await f.tap(`#${id}`); await f.wait(800)
      for (const i of [2, 3, 4]) { await f.tap(`.sheet .seg button:nth-child(${i})`); await f.wait(700) }
      await f.tap('#buy-item'); await f.wait(600)
      await f.tap('#wear'); await f.wait(500)
      await f.tap('.sheet-head .icon-btn'); await f.wait(200)
      await f.scroll('main.scroll', -400, 500); await f.wait(1200)
    },
  },
}

/** Answers what is on the screen the way a person would, calmly. */
async function solve(f: Film, d: Driver, ex: NonNullable<Awaited<ReturnType<Driver['exercise']>>>['ex']) {
  await f.wait(ex.type === 'intro' ? 1500 : 1000)
  if (ex.type === 'intro') { return f.tap('#got-it', true) }
  if (ex.type === 'tiles') {
    for (const t of [...ex.term]) {
      const i = await f.page.$$eval('.bank .tile', (els, t) => { const at = (els as HTMLButtonElement[]).findIndex((e) => !e.disabled && e.dataset.tile === t); els.forEach((e, n) => e.toggleAttribute('data-tap', n === at)); return at }, t)
      if (i < 0) throw new Error(`no tile ${t}`)
      await f.tap('.bank .tile[data-tap]')
    }
    await f.wait(200); await f.tap('#check')
  }
  if (ex.type === 'match') for (const p of ex.pairs) { await f.tap(`[data-side="0"][data-pair="${p.wordId}"]`); await f.tap(`[data-side="1"][data-pair="${p.wordId}"]`) }
  await f.wait(1200); await f.tap('#next', true)
}

async function film(ui: Lang, name: string, port: number) {
  const scene = scenes[name]!
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-film-'))
  await live(data, ui, scene.world)
  const server = spawn(process.execPath, ['--import', path.join(import.meta.dirname, 'clock.ts'), 'server/dev.ts'], { cwd: ROOT, env: { ...process.env, DEV_PORT: String(port), DEV_DATA: data, README_CLOCK: '5' }, stdio: ['ignore', 'ignore', 'inherit'] })
  const b = await launch()
  try {
    for (let i = 0; i < 60; i++) { if (await fetch(`http://localhost:${port}/healthz`).then((r) => r.ok, () => false)) break; await sleep(100) }
    let f!: Film
    const d = await Driver.open(b, port, `${ui}-${name}`, { lang: ui, width: WIDTH, height: HEIGHT, scale: name === 'lesson' ? 1.5 : 1.4, before: async (p) => { f = await Film.start(p, path.join(out, ui, name)) } })
    await f.page.waitForSelector('.greeting')
    await f.next(0.05, 0.3)
    await f.live(async () => { await sleep(300); await f.page.$eval('main.scroll', (e) => { e.scrollTop = 0 }) })
    await scene.play(f, d, ui)
    console.log(ui, name, f.n, 'frames', d.problems.join('; '))
  } finally { await b.close(); server.kill(); await sleep(300); fs.rmSync(data, { recursive: true, force: true }) }
}

let port = 9500 + (process.pid % 300)
// Different languages don't get in each other's way, more than four at once would.
const jobs = (langs.length ? langs : UI_LANGS).flatMap((ui) => only.map((name) => [ui, name] as const))
let failed = false
await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = jobs.shift());) await film(j[0], j[1], port++).catch((e) => { failed = true; console.log('FAILED', j, e) }) }))
process.exit(failed ? 1 : 0)
