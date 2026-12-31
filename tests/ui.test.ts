// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Behaviour that only shows in a real browser. Skipped where no browser is found.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { after, afterEach, before, describe, test } from 'node:test'
import type { Browser } from 'puppeteer-core'
import { devServer, Driver, launch, sleep } from '../scripts/driver.ts'
import { BROWSER, ROOT } from '../scripts/browser.ts'
import { UNIT_NODES } from '../shared/economy.ts'

const PORT = 8861
// The slowest test takes about 35 seconds and all of them about two and a half minutes.
const LIMIT = 3 * 60_000
// The build, the server and the two minutes that the browser has to start.
const START_LIMIT = 4 * 60_000
const ALL = 10 * 60_000
const chromium = !!BROWSER && fs.existsSync(BROWSER)
const headers = { authorization: 'dev 1 ru', 'content-type': 'application/json', 'x-timezone': 'Europe/Berlin' }
const post = async (p: string, body: unknown) => (await fetch(`http://localhost:${PORT}/api/${p}`, { method: 'POST', headers, body: JSON.stringify(body) })).json() as Promise<Record<string, never>>

describe('in a browser', { skip: !chromium && 'no browser found, see CHROMIUM in docs/CONFIGURATION.md', timeout: ALL }, () => {
  let b: Browser
  let srv: { stop: () => void } | undefined
  /** Kills the browser, even one that no longer answers or is still starting. */
  const kill = new AbortController()
  before(async () => {
    execFileSync(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'build', '--logLevel', 'error'], { cwd: ROOT })
    srv = await devServer(PORT)
    b = await launch(true, kill.signal)
    const { course } = (await post('courses', { lang: 'es', base: 'ru' })) as unknown as { course: { id: number } }
    await post(`courses/${course.id}/words`, { words: [['perro', 'собака'], ['gato', 'кот'], ['casa', 'дом'], ['sol', 'солнце'], ['mesa', 'стол'], ['llave', 'ключ']].map(([term, tr]) => ({ term, translations: [tr] })) })
    await post('settings', { onboarded: true, goal: 20 })
  }, { timeout: START_LIMIT })
  // A test that ran out of time goes on in the background, and the next ones would wait for the same frozen browser.
  afterEach((t) => { if (t.signal.aborted) kill.abort() })
  // After a failed start there may be no browser, but there is a server, and it would keep this process alive.
  after(async () => {
    const late = setTimeout(() => kill.abort(), 15_000)
    try { await (b as Browser | undefined)?.close() } finally { clearTimeout(late); kill.abort(); srv?.stop() }
  }, { timeout: 60_000 })

  // The server keeps its database locked, so the position is set through an entry that only the test server has.
  const setPath = (pos: number) => fetch(`http://localhost:${PORT}/api/dev/path`, { headers: { ...headers, 'x-dev-path': String(pos) } })

  test('the current step of the path is on the screen at every position', { timeout: LIMIT }, async () => {
    for (const height of [640, 780]) {
      const d = await Driver.open(b, PORT, 'ui', { width: 360, height })
      for (let pos = 0; pos < UNIT_NODES.length * 3; pos++) {
        await setPath(pos)
        await d.page.reload({ waitUntil: 'load' })
        await d.page.waitForSelector('.start-tag')
        // As soon as the path is there, and still when the font has arrived and has been painted.
        for (const when of ['at once', 'later']) {
          if (when === 'later') await d.page.evaluate(async () => { await document.fonts.ready; for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r)) })
          const r = await d.page.evaluate(() => {
            const box = (s: string) => { const e = document.querySelector(s)?.getBoundingClientRect(); return e && { top: e.top, bottom: e.bottom } }
            return { tag: box('.start-tag'), node: box('.node.now'), bar: box('#continue'), view: box('main.scroll') }
          })
          assert.ok(r.tag && r.node && r.view && r.bar, `step ${pos}`)
          assert.ok(r.tag.top >= r.view.top && r.node.bottom <= r.view.bottom, `step ${pos} at ${height}, ${when}: ${JSON.stringify(r)}`)
          assert.ok(r.bar.top >= 0 && r.bar.bottom <= r.view.top + 1, 'the continue button stays above the path')
        }
      }
      await d.close()
    }
    await setPath(0)
  })

  test('an interrupted lesson continues from the same exercise, and giving it up counts the answers', { timeout: LIMIT }, async () => {
    const d = await Driver.open(b, PORT, 'ui')
    const { page } = d
    await d.tap('#continue')
    await d.skipIntro()
    for (let i = 0; i < 5; i++) { await page.waitForSelector('main.lesson'); await d.solve((await d.exercise())!.ex, i !== 3) }
    const at = await page.$eval('main.lesson', (e) => (e as HTMLElement).dataset.id)
    const lesson = d.current
    // The app is closed without a word.
    await page.reload({ waitUntil: 'load' })
    await page.waitForSelector('#resume')
    await d.tap('#resume')
    await d.skipIntro()
    assert.equal(await page.$eval('main.lesson', (e) => (e as HTMLElement).dataset.id), at)
    d.current = lesson
    const pages = await d.play()
    assert.ok(pages.length > 0)
    let s = await (await fetch(`http://localhost:${PORT}/api/state`, { headers })).json() as { xp: number; streak: { count: number }; course: { known: number } }
    assert.ok(s.xp >= 10 && s.streak.count === 1)
    assert.equal(await page.$('#resume'), null)

    const xp = s.xp
    await d.tap('#continue')
    await d.skipIntro()
    for (let i = 0; i < 5; i++) { await page.waitForSelector('main.lesson'); await d.solve((await d.exercise())!.ex, true) }
    const known = s.course.known
    await d.tap('#quit'); await d.tap('#leave'); await page.waitForSelector('#continue')
    assert.match(await page.$eval('#continue', (e) => (e as HTMLElement).innerText), /\d+ из \d+/)
    await page.reload({ waitUntil: 'load' })
    await page.waitForSelector('#drop-lesson')
    await d.tap('#drop-lesson'); await page.waitForSelector('.toast .ok')
    s = await (await fetch(`http://localhost:${PORT}/api/state`, { headers })).json() as typeof s
    assert.equal(s.xp, xp)
    assert.ok(s.course.known >= known)
    assert.equal(await page.$('#resume'), null)
    assert.deepEqual(d.problems, [])
    await d.close()
  })

  test('the form: a restored draft follows the word, a lost request is repeated, a failure can be tried again', { timeout: LIMIT }, async () => {
    const d = await Driver.open(b, PORT, 'ui', { width: 360, height: 640 })
    const value = (sel: string) => d.page.$eval(sel, (e) => (e as HTMLInputElement).value)
    const until = (tr: string) => d.page.waitForFunction((x) => (document.querySelector('#add-tr') as HTMLInputElement).value === x, { timeout: 25_000 }, tr)
    const open = async () => { await d.tap('#tab-path'); await d.tap('#fab-add'); await d.page.waitForSelector('#add-term') }
    // These words are part of the app, so the test needs no service.
    await open()
    await d.type('#add-term', 'noche'); await until('ночь')
    await d.page.reload({ waitUntil: 'load' }); await open()
    assert.equal(await value('#add-term'), 'noche')
    let lost = 1
    d.blocked = (u) => u.includes('/suggest?') && lost-- > 0
    await d.type('#add-term', 'libro'); await until('книга')
    assert.equal(await d.page.$('#lookup-failed'), null)
    d.blocked = (u) => u.includes('/suggest?')
    await d.type('#add-term', 'agua')
    await d.page.waitForSelector('#lookup-failed', { timeout: 20_000 })
    assert.equal(await d.page.$('#no-suggest'), null)
    assert.equal(await value('#add-tr'), '')
    d.blocked = () => false
    await d.tap('#lookup-retry'); await until('вода')
    await d.type('#add-term', '')
    assert.equal(await value('#add-tr'), '')
    assert.deepEqual(d.problems, [])
    await d.close()
  })

  /** Begins a lesson and answers until the last exercise has been judged, without going on. */
  const toTheEnd = async (d: Driver) => {
    await d.tap('#continue')
    await d.skipIntro()
    const over = () => d.page.evaluate(() => { const p = JSON.parse(localStorage.getItem('open-progress:1') ?? 'null'), l = JSON.parse(localStorage.getItem('open-lesson:1') ?? 'null'); return !!p && !!l && p.pos >= l.exercises.length + p.again.length })
    const next = d.next.bind(d)
    d.next = async (sel) => { if (sel !== '#got-it' && await over()) return; await next(sel) }
    for (let i = 0; i < 60 && !await over(); i++) { await d.page.waitForSelector('main.lesson'); const cur = await d.exercise(); if (cur) await d.solve(cur.ex, true) }
    assert.ok(await over())
    d.next = next
  }

  test('a lesson closed right after its last answer is counted and does not hang', { timeout: LIMIT }, async () => {
    const d = await Driver.open(b, PORT, 'ui')
    const xp = async () => (await (await fetch(`http://localhost:${PORT}/api/state`, { headers })).json() as { xp: number }).xp
    const before = await xp()
    await toTheEnd(d)
    await d.page.reload({ waitUntil: 'load' })
    await d.tap('#resume')
    await d.page.waitForSelector('main.results', { timeout: 8000 })
    assert.ok(await xp() > before)
    assert.deepEqual(d.problems, [])
    await d.close()
  })

  test('a lesson whose course was deleted on another phone ends with a word and not in a dead end', { timeout: LIMIT }, async () => {
    const d = await Driver.open(b, PORT, 'ui')
    const { id } = (await (await fetch(`http://localhost:${PORT}/api/state`, { headers })).json() as { course: { id: number } }).course
    await toTheEnd(d)
    await fetch(`http://localhost:${PORT}/api/courses/${id}`, { method: 'DELETE', headers })
    await d.tap('#next')
    await d.page.waitForSelector('.tabbar', { timeout: 12_000 })
    assert.match(await d.page.$eval('.toasts', (e) => (e as HTMLElement).innerText), /удалили/)
    await post(`courses/${id}/restore`, {})
    await d.close()
  })

  test('"one more" leads to the chest when that is the next step', { timeout: LIMIT }, async () => {
    const d = await Driver.open(b, PORT, 'ui')
    await setPath(2)
    await d.page.reload({ waitUntil: 'load' })
    await toTheEnd(d)
    await d.tap('#next')
    for (let i = 0; i < 4 && !await d.has('#one-more'); i++) { await d.page.waitForSelector('#results-next'); if (!await d.has('#one-more')) await d.turnPage() }
    await d.tap('#one-more')
    await d.page.waitForSelector('#open-chest', { timeout: 6000 })
    assert.deepEqual(d.problems, [])
    await d.close()
    await setPath(0)
  })

  test('what does not fit into one go stays in the list', { timeout: LIMIT }, async () => {
    const d = await Driver.open(b, PORT, 'ui')
    await d.tap('#fab-add'); await d.tap('#add-list')
    await d.type('#add-text', Array.from({ length: 520 }, (_, i) => `palabra${i} - слово${i}`).join('\n'))
    await d.tap('#add-list-save')
    await d.page.waitForFunction(() => { const v = (document.querySelector('#add-text') as HTMLTextAreaElement | null)?.value; return v !== undefined && v.split('\n').length === 20 }, { timeout: 15_000 })
    const left = await d.page.$eval('#add-text', (e) => (e as HTMLTextAreaElement).value)
    assert.match(left, /^palabra500 - слово500\n[\s\S]*palabra519 - слово519$/)
    assert.deepEqual(d.problems, [])
    await d.close()
  })

  test('only one language is loaded, another one when it is chosen, and a failed one can be chosen again', { timeout: LIMIT }, async () => {
    await fetch(`http://localhost:${PORT}/api/settings`, { method: 'POST', headers: { ...headers, authorization: 'dev 7 en' }, body: JSON.stringify({ onboarded: true, goal: 20 }) })
    const d = await Driver.open(b, PORT, 'ui', { lang: 'en', user: 7 })
    const { page } = d
    const asked: string[] = []
    page.on('request', (r) => { const m = /assets\/(\w\w)-[\w-]+\.js/.exec(r.url()); if (m) asked.push(m[1]!) })
    await page.reload({ waitUntil: 'load' })
    await page.waitForSelector('.tabbar')
    assert.deepEqual([...new Set(asked)], ['en'])
    const choose = async (l: string) => { await d.tap('#tab-me'); await d.tap('#open-settings'); await d.tap('#ui-lang'); await d.tap(`#ui-${l}`) }
    const at = () => page.evaluate(() => [document.documentElement.lang, document.documentElement.dir, document.querySelector('.sheet-head h2')?.textContent])

    d.blocked = (u) => /assets\/de-/.test(u)
    await page.setCacheEnabled(false)
    await choose('de')
    await page.waitForSelector('.toast')
    assert.deepEqual(await at(), ['en', 'ltr', 'Settings'])
    assert.match(await page.$eval('.toasts', (e) => (e as HTMLElement).innerText), /didn't load/)
    d.blocked = () => false
    await d.tap('#ui-lang'); await d.tap('#ui-de')
    await page.waitForFunction(() => document.documentElement.lang === 'de')
    assert.deepEqual(await at(), ['de', 'ltr', 'Einstellungen'])

    // The next visit starts with the language that was chosen, whatever Telegram says.
    asked.length = 0
    await page.reload({ waitUntil: 'load' })
    await page.waitForSelector('.tabbar')
    assert.deepEqual([...new Set(asked)], ['de'])
    assert.equal(await page.$eval('#tab-words', (e) => (e as HTMLElement).innerText.trim()), 'Wörter')
    await d.close()
  })

  test('Enter that only takes the characters of a Japanese keyboard is no answer, and search forgives kana and accents', { timeout: LIMIT }, async () => {
    const { course } = (await post('courses', { lang: 'ja', base: 'fr' })) as unknown as { course: { id: number } }
    await post(`courses/${course.id}/words`, { words: [['ねこ', 'chat'], ['学校', 'école'], ['水', 'eau'], ['犬', 'chien']].map(([term, tr]) => ({ term, translations: [tr] })) })
    const d = await Driver.open(b, PORT, 'ui', { width: 360, height: 700 })
    await d.tap('#tab-path'); await d.tap('#fab-add'); await d.page.waitForSelector('#add-term')
    const press = (extra: object) => d.page.evaluate((x) => { const e = document.querySelector<HTMLInputElement>('#add-term')!; e.focus(); e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...x })); return document.activeElement?.id }, extra)
    assert.equal(await press({ isComposing: true }), 'add-term')
    assert.equal(await press({ keyCode: 229 }), 'add-term')
    assert.equal(await press({}), 'add-tr')
    await d.page.reload({ waitUntil: 'load' }); await d.tap('#tab-words')
    await d.page.waitForFunction(() => document.querySelectorAll('.word-row').length === 4)
    for (const [q, term] of [['ネコ', 'ねこ'], ['ecole', '学校'], ['EAU', '水']] as const) { await d.type('#word-search', q); const rows = await d.page.$$eval('.word-row', (l) => l.map((e) => (e as HTMLElement).innerText)); assert.ok(rows.length === 1 && rows[0]!.includes(term), `${q}: ${rows.join()}`) }
    await post(`courses/${course.id}/delete`, {}).catch(() => undefined)
    await d.close()
  })

  test('a German translation is read from left to right in an Arabic app', { timeout: LIMIT }, async () => {
    const own = { ...headers, authorization: 'dev 7 ar' }
    const send = async (p: string, body: unknown) => (await fetch(`http://localhost:${PORT}/api/${p}`, { method: 'POST', headers: own, body: JSON.stringify(body) })).json() as Promise<{ course: { id: number } }>
    const { course } = await send('courses', { lang: 'en', base: 'de' })
    await send(`courses/${course.id}/words`, { words: [{ term: 'fish', translations: ['Fisch'], example: 'The fish swam.', exampleTr: 'Der Fisch schwamm.' }] })
    await send('settings', { onboarded: true })
    const d = await Driver.open(b, PORT, 'ui', { width: 360, height: 700, lang: 'ar', user: 7 })
    await d.tap('#tab-words'); await d.tap('.word-row'); await d.page.waitForSelector('.example-card small')
    assert.equal(await d.page.$eval('.example-card small', (e) => getComputedStyle(e.querySelector('bdi') ?? e).direction), 'ltr')
    await d.close()
  })

  test('without a connection for its texts the app says so and starts later', { timeout: LIMIT }, async () => {
    const d = await Driver.open(b, PORT, 'ui', { lang: 'es', user: 8 })
    await d.page.evaluate(() => localStorage.clear())
    await d.page.setCacheEnabled(false)
    d.blocked = (u) => /assets\/\w\w-[\w-]+\.js/.test(u)
    await d.page.reload({ waitUntil: 'load' })
    await d.page.waitForSelector('#texts-retry')
    assert.match(await d.page.$eval('main', (e) => (e as HTMLElement).innerText), /Sin conexión\s+Reintentar/)
    d.blocked = () => false
    await d.tap('#texts-retry')
    await d.page.waitForSelector('#begin')
    await d.close()
  })

  test('languages are found by their name here, at home and in English, with or without accents', { timeout: LIMIT }, async () => {
    const d = await Driver.open(b, PORT, 'ui', { lang: 'es', user: 9 })
    await d.tap('#begin')
    const find = async (q: string) => { await d.type('#lang-search', q); await sleep(80); return d.page.$$eval('.lang-row', (l) => l.map((e) => (e as HTMLElement).dataset.lang)) }
    for (const [q, code] of [['aleman', 'de'], ['ALEMÁN', 'de'], ['deutsch', 'de'], ['german', 'de'], ['日本', 'ja'], ['العربية', 'ar'], ['русский', 'ru'], ['turkce', 'tr']] as const) assert.ok((await find(q)).includes(code), q)
    await d.type('#lang-search', '')
    // Whoever is addressed in Spanish learns from Spanish, unless somebody says otherwise.
    assert.equal(await d.page.$eval('#base-lang', (e) => (e as HTMLElement).innerText.trim()), 'Español')
    assert.ok(!(await find('')).includes('es'))
    await d.tap('#base-lang'); await d.tap('#base-fr')
    await d.page.waitForFunction(() => /Fran/.test(document.querySelector<HTMLElement>('#base-lang')?.innerText ?? ''))
    assert.ok((await find('')).includes('es') && !(await find('')).includes('fr'))
    await d.close()
  })
})
