// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Draws the talk with the bot for the README: node scripts/readme/chat.ts <folder for the frames> [language…]
// The bot answers for real, with the dictionaries of this computer and the services on the internet.
import path from 'node:path'
import { UI_LANGS, isLang, isRtlLang, type Lang } from '../../shared/i18n/index.ts'
import { gallery, launch } from '../browser.ts'
import { chat } from '../chat.ts'
import type { Talk } from './chat.tsx'
import { Film } from './film.ts'
import { courseOf } from './life.ts'

const WORD = { en: 'whisper', es: 'susurro' }
const SENTENCE = { en: ['What a cozy little café!', 'cozy'], es: ['¡Qué café tan acogedor!', 'acogedor'] }

async function talk(ui: Lang): Promise<Talk> {
  const course = courseOf(ui)
  const c = await chat(ui, [[course, ui]])
  const one = await c.say(WORD[course])
  const [sentence, word] = SENTENCE[course] as [string, string]
  const many = await c.say(sentence)
  const names = (r: typeof one) => r.buttons.flat().filter((b) => b.callback_data).map((b) => b.text)
  const picked = await c.press(many.buttons.flat().find((b) => b.text === word)!.callback_data)
  return { lang: ui, rtl: isRtlLang(ui), lines: [{ me: WORD[course] }, { bot: one.text, buttons: names(one) }, { me: sentence }, { bot: many.text.split('\n\n')[0]!, buttons: names(many), press: word, then: picked.text, after: names(picked).slice(0, 2) }] }
}

const [out = '', ...rest] = process.argv.slice(2)
const g = await gallery()
const b = await launch()
const src = `/@fs/${path.join(import.meta.dirname, 'chat.tsx').replaceAll('\\', '/').replace(/^\//, '')}`
// One after the other: the bot of each language listens to the same fetch.
const talks: Talk[] = []
for (const ui of rest.some(isLang) ? rest.filter(isLang) : UI_LANGS) { const t = await talk(ui); console.log(ui, t.lines.map((l) => `${l.bot ?? ''} ${l.then ?? ''}`.trim().replaceAll('\n', ' ')).join(' | ')); talks.push(t) }
await Promise.all(talks.map(async (t) => {
  const page = await (await b.createBrowserContext()).newPage()
  await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 1.5 })
  await page.setRequestInterception(true)
  page.on('request', (r) => void (r.isNavigationRequest() ? r.respond({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><body><div id="app"></div><script type="module" src="${src}"></script>` }) : r.continue()))
  const f = await Film.start(page, path.join(out, t.lang, 'chat'))
  await page.evaluateOnNewDocument((x) => { (window as unknown as { talk: unknown }).talk = x }, t)
  await page.goto(`${g.url}readme-chat`)
  await page.waitForSelector('body[data-ready]')
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const on = (id: string, off?: string) => page.evaluate((a, z) => { document.getElementById(a)?.classList.add('on'); const dog = document.getElementById('host')!; dog.classList.remove('on'); if (z) { void dog.offsetWidth; dog.classList.add('on') } if (z) document.getElementById(z)?.style.setProperty('display', 'none') }, id, off)
  await f.live(async () => { await on('m0'); await new Promise((r) => setTimeout(r, 700)) })
  await f.wait(700)
  await on('m1'); await f.wait(900)
  await on('a1', 'wait1'); await f.wait(1900)
  await on('m2'); await f.wait(800)
  await on('m3'); await f.wait(900)
  await on('a3', 'wait3'); await f.wait(2000)
  await page.evaluate(() => document.getElementById('press')!.classList.add('hit'))
  await f.tap('#press'); await f.wait(200)
  await on('b3', 'a3'); await f.wait(3400)
  console.log(t.lang, 'chat', f.n, 'frames')
}))
await b.close()
await g.close()
process.exit(0)
