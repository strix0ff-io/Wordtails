// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Opens every screen of the app in one interface language and reports what does not fit.
// node scripts/screens.ts de [width] [height] [dark] [course language]
import { conceptRow } from '../shared/fallback.ts'
import { isLang, type Lang } from '../shared/i18n/index.ts'
import { CHAPTERS, MILESTONES } from '../shared/story/index.ts'
import type { AppState } from '../shared/api.ts'
import { devServer, Driver, launch, sleep } from './driver.ts'

const ui: Lang = isLang(process.argv[2]) ? process.argv[2] : 'ru'
const width = Number(process.argv[3] ?? 360)
const height = Number(process.argv[4] ?? 700)
const dark = process.argv[5] === 'dark'
const course = process.argv[6] ?? (ui === 'en' ? 'es' : 'en')
const port = 9200 + (process.pid % 700)
const srv = await devServer(port)
const b = await launch()
const d = await Driver.open(b, port, `s-${ui}${dark ? '-dark' : ''}`, { lang: ui, width, height, dark })
const p = d.page
let today = 0
const call = <T>(method: string, path: string, body?: unknown, extra: Record<string, string> = {}) => p.evaluate(async (m, path, body, lang, days, extra) => (await fetch(`/api/${path}`, { method: m, headers: { authorization: `dev 1 ${lang}`, 'content-type': 'application/json', 'x-dev-days': String(days), ...extra }, body: body === undefined ? undefined : JSON.stringify(body) })).json() as unknown, method, path, body, ui, today, extra) as Promise<T>
const go = async (n = today) => { today = n; await p.evaluate((x) => sessionStorage.setItem('days', String(x)), n); await p.reload({ waitUntil: 'load' }); await sleep(700) }
/** One failure must not hide the other screens. */
const part = async (name: string, run: () => Promise<unknown>) => { try { await run() } catch (e) { d.problems.push(`${name}: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`); await d.shot(`failed-${name}`); await go().catch(() => undefined) } }
const close = async () => { for (let i = 0; i < 3 && await d.has('.sheet .icon-btn'); i++) { await p.evaluate(() => { const all = document.querySelectorAll<HTMLElement>('.sheet-head .icon-btn'); all[all.length - 1]?.click() }); await sleep(320) } }
const down = async (sel: string, name: string) => { for (let i = 1; i < 8; i++) { const more = await p.$eval(sel, (e) => { const at = e.scrollTop; e.scrollTop += e.clientHeight - 60; return e.scrollTop > at + 4 }); if (!more) break; await sleep(140); await d.shot(`${name}-${i}`) } }
const tab = async (name: string) => { await d.tap(`#tab-${name}`); await sleep(500) }

await part('first-visit', async () => {
  await p.waitForSelector('#begin'); await sleep(400); await d.shot('01-hello'); await d.tap('#begin'); await sleep(300); await d.shot('02-languages')
  await d.tap('#base-lang'); await sleep(400); await d.shot('02-base'); await close()
  await d.type('#lang-search', 'zzz'); await d.shot('02-none'); await d.type('#lang-search', ''); await p.evaluate(() => history.length); await go(0)
  await d.firstVisit(course, true); await d.shot('03-themes')
  await d.tap('#theme-trip'); await sleep(900); await d.shot('03-theme'); await d.tap('#theme-all'); await sleep(200); await d.shot('03-theme-all'); await d.tap('#theme-add'); await sleep(1200); await d.shot('03-theme-added')
})
const rows = conceptRow(course).slice(0, 18).map((w, i) => `${w} - ${conceptRow(ui)[i]}`)
await part('adding', async () => {
  await d.tap('#add-list'); await sleep(300); await d.shot('04-list-empty'); await d.type('#add-text', rows.slice(0, 9).join('\n') + '\nzzzz'); await sleep(400); await d.shot('04-list')
  await d.type('#add-text', rows.slice(0, 9).join('\n')); await sleep(200); await d.tap('#add-list-save'); await sleep(1200); await d.tap('#first-lesson')
  await d.play((_, n) => n % 4 !== 2, true)
  await sleep(500)
})
await part('path', async () => {
  await tab('path'); await d.shot('05-path'); await down('main.scroll', '05-path')
  for (const pos of [0, 1, 3, 4, 6]) { await p.evaluate((x) => document.querySelector<HTMLElement>(`[data-pos="${x}"]`)?.click(), pos); await sleep(400); await d.shot(`05-node-${pos}`); await close() }
  await d.tap('#rename-unit'); await sleep(400); await d.shot('05-rename'); await close()
  await d.tap('#streak'); await sleep(400); await d.shot('05-streak'); await down('.sheet-body', '05-streak'); await close()
  await d.tap('#course-switch'); await sleep(400); await d.shot('05-courses'); await d.tap('#new-course'); await sleep(400); await d.shot('05-new-course'); await down('.sheet-body', '05-new-course'); await close()
})
await part('add-one', async () => {
  await tab('path'); await d.tap('#fab-add'); await sleep(400); await d.shot('06-add'); await d.type('#add-term', conceptRow(course)[2]!); await sleep(2500); await d.shot('06-add-known'); await down('.sheet-body', '06-add-known')
  await d.type('#add-term', conceptRow(ui)[19]!); await sleep(2500); await d.shot('06-add-own'); await close()
})
await part('words', async () => {
  await tab('words'); await d.shot('07-words'); await d.type('#word-search', 'zzz'); await sleep(300); await d.shot('07-none'); await d.type('#word-search', ''); await sleep(300)
  await d.tap('.word-row'); await sleep(500); await d.shot('07-word'); await down('.sheet-body', '07-word'); await d.tap('#word-delete'); await sleep(400); await d.shot('07-delete'); await close(); await close()
  if (await d.has('#select')) { await d.tap('#select'); await sleep(300); await d.tap('.word-row'); await sleep(200); await d.shot('07-select') }
  await go()
})
await part('lists', async () => {
  for (const t of ['quests', 'shop', 'me']) { await tab(t); await d.shot(`08-${t}`); await down('main.scroll', `08-${t}`) }
  await tab('shop'); await d.tap('#item-bow'); await sleep(500); await d.shot('08-fitting'); await close()
  await tab('me'); for (const i of [1, 2, 3, 4]) { await d.tap(`.team button:nth-of-type(${i})`); await sleep(400); await d.shot(`08-team-${i}`) }
})
await part('settings', async () => {
  await go(); await tab('me'); await d.tap('#open-settings'); await sleep(500); await d.shot('09-settings'); await down('.sheet-body', '09-settings'); await d.tap('#ui-lang'); await sleep(400); await d.shot('09-language'); await close(); await close()
})
await part('drop-course', async () => { await d.tap('#course-switch'); await sleep(400); await d.tap('.course-row .icon-btn'); await sleep(400); await d.shot('09-drop-course'); await close(); await close() })
await part('quit', async () => {
  await tab('path'); await d.tap('#continue'); await p.waitForSelector('.lesson-intro, main.lesson'); await sleep(2200); for (let i = 0; i < 6; i++) { const cur = await d.exercise(); if (!cur) break; await d.solve(cur.ex, true); await sleep(200); if (cur.ex.type !== 'intro') break } await d.tap('#quit'); await sleep(500); await d.shot('10-quit'); await d.tap('#leave'); await sleep(600)
  await go(); await p.waitForSelector('#drop-lesson'); await d.shot('10-resume'); await d.tap('#drop-lesson'); await sleep(900); await d.shot('10-dropped')
})
// Every kind of lesson on the path, with its stories; wrong answers now and then.
await part('stories', async () => {
  for (const [day, pos] of [[1, 5], [2, 7], [3, 9], [4, 11], [5, 2], [6, 5], [7, 13]] as const) {
    await call('GET', 'dev/path', undefined, { 'x-dev-path': String(pos) }); await go(day)
    if (await d.has('#notice-ok')) { await d.shot(`11-notice-${day}`); await d.tap('#notice-ok'); await sleep(500) }
    if (await d.has('#goal-save')) { await d.tap('#goal-save'); await sleep(400) }
    await d.tap('#continue'); await sleep(500)
    if (await d.has('#open-chest')) { await d.shot('11-chest'); await d.tap('#open-chest'); await sleep(900); await d.shot('11-chest-open'); await close(); continue }
    await d.play((_, n) => n % 4 !== 1, true)
  }
})
await part('story', async () => {
  const word = conceptRow(course)[17]!
  await call('GET', 'dev/gift', undefined, { 'x-dev-gift': encodeURIComponent(JSON.stringify({ user: 1, scenes: [...CHAPTERS, ...MILESTONES.map((n) => `day${n}`)].map((id) => ({ id, word })), owned: ['room-dog', 'room-cat', 'room-fox', 'room-hedgehog'], friend: 2, name: 'Alexandra' })) }); await go()
  await tab('me'); await down('main.scroll', '12-me')
  for (const id of [...CHAPTERS, ...MILESTONES.map((n) => `day${n}`)]) {
    await d.tap(`#scene-${id}`); await sleep(350)
    for (let i = 0; i < 6 && await d.has('#scene-next'); i++) { await d.shot(`12-${id}-${i + 1}`); await d.tap('#scene-next'); await sleep(260) }
  }
  await d.tap('#leave-friend'); await sleep(400); await d.shot('12-leave-friend'); await close()
  await tab('path'); await d.shot('12-home'); for (let i = 0; i < 6; i++) { await d.tap('.greeting'); await sleep(250); await d.shot(`12-home-${i}`) }
})
await part('away', async () => {
  await go(today + 1); await sleep(300); await d.shot('13-day-missed')
  await go(today + 5); await sleep(300); await d.shot('13-back'); if (await d.has('#notice-ok')) await d.tap('#notice-ok'); await sleep(400); await d.shot('13-path'); await d.tap('#streak'); await sleep(400); await d.shot('13-streak'); await close()
  const s = await call<AppState>('GET', 'state'); if (!s.user.onboarded) d.problems.push('the first visit did not end')
})
await part('trouble', async () => { d.blocked = (u) => u.includes('/api/'); await p.reload({ waitUntil: 'load' }); await sleep(900); await d.shot('14-offline'); d.blocked = () => false; await d.tap('.center-screen .btn'); await sleep(700); if (!await d.has('.topbar')) d.problems.push('no way back from being offline') })
await part('no-texts', async () => {
  d.blocked = (u) => /\/assets\/[a-z]{2}-[\w-]+\.js/.test(u); await p.setCacheEnabled(false); await p.reload({ waitUntil: 'load' }); await sleep(1800); await d.shot('15-no-texts')
  if (!await d.has('#texts-retry')) d.problems.push('missing texts are not reported')
  d.blocked = () => false; await d.tap('#texts-retry'); if (!await p.waitForSelector('.topbar', { timeout: 9000 }).catch(() => null)) d.problems.push('the texts cannot be asked for again')
})
const list = [...new Set(d.problems)]
console.log(`== ${ui}${dark ? ' dark' : ''} ${width}x${height}, course ${course}: ${list.length ? `${list.length} problems` : 'no problems'}`)
for (const x of list) console.log('  ' + x)
await b.close()
srv.stop()
process.exit(0)
