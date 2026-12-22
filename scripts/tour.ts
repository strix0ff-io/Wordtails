// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// First visit from start to finish: node scripts/tour.ts ru|en [width] [height] [dark]
import { devServer, Driver, launch, sleep } from './driver.ts'

const lang = (process.argv[2] ?? 'ru') as 'ru' | 'en'
const width = Number(process.argv[3] ?? 390)
const height = Number(process.argv[4] ?? 780)
const dark = process.argv[5] === 'dark'
const port = 8800 + (lang === 'en' ? 1 : 0) + (dark ? 2 : 0)
const srv = await devServer(port)
const b = await launch()
const d = await Driver.open(b, port, `${lang}${dark ? '-dark' : ''}`, { lang, width, height, dark })
try {
  await d.shot('01-hello')
  await d.firstVisit('es', true); await d.shot('03-themes'); await d.tap('#theme-own'); await sleep(300)
  await d.type('#add-term', 'ventana'); await sleep(1800); await d.shot('04-first-word')
  await d.tap('#add-save'); await sleep(700)
  await d.type('#add-term', 'el perro'); await d.type('#add-tr', lang === 'ru' ? 'собака, пёс' : 'dog, hound'); await d.tap('#show-example').catch(() => undefined); await d.type('#add-example', 'El perro duerme en casa.'); await d.tap('#add-save'); await sleep(700)
  await d.tap('#add-list'); await d.type('#add-text', lang === 'ru' ? 'lluvia - дождь\nmariposa = бабочка\nazul: синий, голубой\ncorrer\tбежать' : 'lluvia - rain\nmariposa = butterfly\nazul: blue\ncorrer\tto run'); await sleep(200); await d.shot('05-list')
  await d.tap('#add-list-save'); await sleep(1500); await d.shot('06-ready')
  await d.tap('#first-lesson')
  console.log('pages', await d.play((_, n) => n % 5 !== 3, true))
  await sleep(500); await d.shot('07-path')
  for (const t of ['words', 'quests', 'shop', 'me']) { await d.tap(`#tab-${t}`); await sleep(700); await d.shot(`08-${t}`); await d.page.$eval('main.scroll', (e) => e.scrollTo(0, 9999)); await sleep(150); await d.shot(`08-${t}-end`) }
  await d.tap('#open-settings').catch(async () => { await d.page.$eval('main.scroll', (e) => e.scrollTo(0, 0)); await d.tap('#open-settings') }); await sleep(500); await d.shot('09-settings')
} catch (e) { console.log('FAILED', e); await d.shot('failed') }
console.log(d.problems.length ? d.problems.join('\n') : 'no layout problems')
await b.close()
srv.stop()
