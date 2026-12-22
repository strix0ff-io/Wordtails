// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Places the long run does not reach: open keyboard, leaving a lesson, fitting room, typos, no listening, lost connection.
import type { Exercise } from '../shared/types.ts'
import { devServer, Driver, launch, sleep } from './driver.ts'

const ui = (process.argv[2] ?? 'ru') as 'ru' | 'en'
const srv = await devServer(9950 + (ui === 'en' ? 1 : 0))
const b = await launch()
const d = await Driver.open(b, 9950 + (ui === 'en' ? 1 : 0), `corner-${ui}`, { lang: ui })
const p = d.page
const size = (h: number) => p.setViewport({ width: 390, height: h, deviceScaleFactor: 2, hasTouch: true, isMobile: true })
const day = async (n: number) => { await p.evaluate((x) => sessionStorage.setItem('days', String(x)), n); await p.reload({ waitUntil: 'load' }); await sleep(400) }
try {
  await d.firstVisit('es'); await d.tap('#theme-own'); await sleep(300)
  await d.tap('#add-list'); await d.type('#add-text', ui === 'ru' ? 'libro - книга\namigo - друг\nventana - окно\npan - хлеб\nmesa - стол' : 'libro - book\namigo - friend\nventana - window\npan - bread\nmesa - table'); await sleep(200); await d.tap('#add-list-save'); await sleep(900); await d.shot('five-words'); await d.tap('#first-lesson')
  await p.waitForSelector('.lesson-intro'); await p.click('.lesson-intro'); await sleep(400)
  await d.tap('#quit'); await sleep(500); await d.shot('quit'); await d.tap('#stay'); await sleep(400)
  await d.play()
  await d.tap('#fab-add'); await sleep(400); await size(430); await sleep(300); await d.type('#add-term', 'camino'); await sleep(1500); await d.shot('kb-add'); await size(780); await d.tap('.sheet .icon-btn'); await sleep(400)
  await day(1)
  await d.tap('.node.now'); await d.tap('#start-node')
  const shown = new Set<string>()
  const solve = d.solve.bind(d)
  d.solve = async (ex: Exercise, right: boolean) => {
    if ((ex.type === 'typeTerm' || ex.type === 'typeTr' || ex.type === 'listenType') && !shown.has(ex.type)) {
      shown.add(ex.type)
      await size(440); await sleep(350); await d.shot(`kb-${ex.type}`)
      const fits = await p.evaluate(() => { const a = document.querySelector('#answer')!.getBoundingClientRect(); const c = document.querySelector('#check')!.getBoundingClientRect(); return a.top >= 0 && a.bottom <= innerHeight && c.bottom <= innerHeight })
      if (!fits) d.problems.push(`${ex.type}: the keyboard covers the answer or the button`)
      const word = [...ex.accept[0]!]
      if (word.length >= 5 && !shown.has('typo')) {
        shown.add('typo')
        word[word.length - 2] = 'x'
        await d.type('#answer', word.join('')); await d.tap('#check'); await sleep(400); await d.shot('kb-typo'); await size(780); await sleep(300); await d.shot('typo'); await d.tap('#next')
        return
      }
      await size(780); await sleep(200)
    }
    return solve(ex, right)
  }
  await d.play()
  d.solve = solve
  // Listening switched off in the middle of a lesson.
  let quiet = false
  await d.tap('#tab-path'); await d.tap('.node.now'); await sleep(200); await d.tap('#start-node'); await p.waitForSelector('.lesson-intro, main.lesson'); await sleep(2000)
  for (let i = 0; i < 90 && !(await d.has('main.results')); i++) {
    await sleep(150)
    if (await d.has('#retry-go')) { await d.tap('#retry-go'); continue }
    if (await d.has('#cant-listen')) { if (quiet) d.problems.push('listening exercise after it was switched off'); quiet = true; await d.tap('#cant-listen'); continue }
    const c = await d.exercise(); if (c) await d.solve(c.ex, true)
  }
  console.log('switched listening off:', quiet, '| summary reached:', await d.has('main.results'))
  while (await d.has('main.results')) { await d.tap('#results-next'); await sleep(400) }
  // The connection drops before the result is sent.
  await d.tap('#tab-path'); await sleep(200)
  if (await d.has('.node.chest.now')) { await d.tap('.node.now'); await d.tap('#open-chest'); await sleep(500); await d.tap('.sheet .btn'); await sleep(400) }
  await d.tap('.node.now'); await sleep(200); await d.tap('#start-node'); await p.waitForSelector('main.lesson', { timeout: 9000 })
  let sent = false
  const cdp = await p.createCDPSession()
  for (let i = 0; i < 90; i++) {
    await sleep(150)
    if (await p.evaluate(() => !document.querySelector('main.lesson'))) { if (await d.has('#retry-go')) { await d.tap('#retry-go'); continue } break }
    if (!sent && i > 4) { sent = true; await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }) }
    const c = await d.exercise(); if (c) await d.solve(c.ex, true)
  }
  await sleep(4500); await d.shot('offline')
  const before = await p.evaluate(() => JSON.parse(localStorage.getItem('pending-lessons:1') ?? '[]').length as number)
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await d.tap('.center-screen .btn'); await sleep(1500)
  console.log('waiting on the phone:', before, '| delivered after reconnecting:', await d.has('main.results'))
  while (await d.has('main.results')) { await d.tap('#results-next'); await sleep(400) }
  await d.tap('#tab-shop'); await sleep(400); await d.tap('#item-bow'); await sleep(500); await d.shot('fitting'); await d.tap('#buy-item'); await sleep(900)
  if (await d.has('#wear')) { await d.tap('#wear'); await sleep(700); await d.shot('worn') } else d.problems.push('could not buy the bow')
  await d.tap('.sheet .icon-btn').catch(() => undefined); await sleep(400)
  await d.tap('#tab-words'); await sleep(500); await d.type('#word-search', 'zzz'); await sleep(300); await d.shot('search-none'); await d.type('#word-search', 'pan'); await sleep(300)
  await d.tap('.word-row'); await sleep(400); await d.type('#edit-tr', ui === 'ru' ? 'хлеб, булка' : 'bread, loaf'); await d.tap('#edit-save'); await sleep(700); await d.shot('edited')
  await d.tap('.word-row'); await sleep(400); await d.tap('#word-delete'); await sleep(500); await d.shot('delete'); await d.tap('#word-delete-yes'); await sleep(700); await d.type('#word-search', ''); await sleep(300); await d.shot('deleted')
  await d.tap('#tab-me'); await sleep(300); await d.tap('#open-settings'); await sleep(400); await d.tap('#ui-lang'); await sleep(400); await d.tap(ui === 'ru' ? '#ui-en' : '#ui-ru'); await sleep(600); await d.shot('switched')
} catch (e) { console.log('FAILED', e); await d.shot('failed') }
console.log(d.problems.length ? [...new Set(d.problems)].join('\n') : 'no problems')
await b.close()
srv.stop()
