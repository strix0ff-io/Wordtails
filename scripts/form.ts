// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// The form for new words and the letter exercise with a keyboard, the way a person in a hurry
// would use them: node scripts/form.ts [ru|en] [light|dark] [port]
import type { TilesEx } from '../shared/types.ts'
import { devServer, Driver, launch, sleep } from './driver.ts'

const lang = process.argv[2] === 'en' ? 'en' : 'ru'
const dark = process.argv[3] === 'dark'
const PORT = Number(process.argv[4] ?? 8871)
/** A new person every time, so nothing of an earlier run has to go. */
const user = Date.now() % 1_000_000_000
const b = await launch()
const srv = await devServer(PORT, false)
const headers = { authorization: `dev ${user} ${lang}`, 'content-type': 'application/json', 'x-timezone': 'Europe/Berlin' }
const api = async (p: string, body: unknown) => (await fetch(`http://localhost:${PORT}/api/${p}`, { method: 'POST', headers, body: JSON.stringify(body) })).json() as Promise<{ course: { id: number } }>
// With an English interface the course is German, so both of its languages share an alphabet.
const [target, words, own] = lang === 'ru' ? ['en', ['pen', 'hare', 'spoon'], 'заяц'] as const : ['de', ['Löffel', 'Hand', 'warm'], 'spoon'] as const
const { course } = await api('courses', { lang: target, base: lang })
await api('settings', { onboarded: true, goal: 20 })
const d = await Driver.open(b, PORT, `form-${lang}-${dark ? 'dark' : 'light'}`, { lang, dark, user, width: 360, height: 640 })
const value = (sel: string) => d.page.$eval(sel, (e) => (e as HTMLInputElement).value)
const settled = async () => {
  await sleep(500)
  await d.page.waitForFunction(() => !!document.querySelector('.hints')?.children.length || !!document.querySelector('#own-word'), { timeout: 25_000 })
  await sleep(80)
}
const expect = (ok: boolean, what: string) => { console.log(ok ? '  ok ' : '  NO ', what); if (!ok) d.problems.push(what) }
const open = async () => { await d.tap('#tab-path'); await d.tap('#fab-add'); await sleep(400) }
const ask = async (w: string) => { await d.type('#add-term', w); await settled(); return value('#add-tr') }
const reload = async () => { await d.page.reload({ waitUntil: 'load' }); await sleep(600) }

const alone: Record<string, string> = {}
await open()
for (const w of words) { await d.type('#add-term', ''); alone[w] = await ask(w) }
console.log(alone)
expect(Object.values(alone).every(Boolean) && new Set(Object.values(alone)).size === words.length, 'every word has a translation of its own')
await ask(words[0])
await reload(); await open(); await settled()
expect(await value('#add-term') === words[0], 'the draft is restored')
expect(await ask(words[1]) === alone[words[1]], 'a restored draft follows the new word')
await ask(words[0])
const chips = await d.page.$$('.hints .chip:not(.on)')
if (chips[0]) { await chips[0].click(); await sleep(80); await d.shot('tapped') }
expect(await ask(words[1]) === alone[words[1]], 'a tapped suggestion does not stay for the next word')
if (await d.has('.phrase-card')) { await d.tap('.phrase-card'); expect(await ask(words[2]) === alone[words[2]], 'a tapped phrase does not stay either') }
await d.type('#add-tr', 'qwerty')
expect(await ask(words[1]) === 'qwerty', 'what was typed stays when the word is corrected')
await d.type('#add-term', '')
expect(await value('#add-tr') === '', 'an empty word field empties the rest')
await ask(own); await d.shot('own')
await d.tap('#own-word .chip'); await settled()
expect((await value('#add-tr')) === own && (await value('#add-term')) !== own, `the own word turns round: ${await value('#add-term')} = ${await value('#add-tr')}`)
let lost = 1
d.blocked = (u) => u.includes('/suggest?') && lost-- > 0
await d.type('#add-term', '')
expect(await ask(words[0]) === alone[words[0]], 'one lost request is repeated quietly')
d.blocked = (u) => u.includes('/suggest?')
await d.type('#add-term', ''); await d.type('#add-term', words[1])
await d.page.waitForSelector('#lookup-failed', { timeout: 20_000 }); await d.shot('failed')
expect(!await d.has('#no-suggest'), 'a failure is not called "no suggestions"')
d.blocked = () => false
await d.tap('#lookup-retry'); await settled()
expect(await value('#add-tr') === alone[words[1]], 'trying again works')
await d.type('#add-term', 'qqzzxxv'); await settled(); await d.shot('none')
// Saved faster than the answer comes, several in a row.
for (const w of [...words, own]) {
  await d.type('#add-term', w); await d.tap('#add-save')
  await d.page.waitForFunction(() => !(document.querySelector('#add-term') as HTMLInputElement).value, { timeout: 20_000 }).catch(() => d.problems.push(`"${w}" was not saved`))
}
const saved = (await (await fetch(`http://localhost:${PORT}/api/courses/${course.id}/words`, { headers })).json() as { words: { term: string; translations: string[] }[] }).words
console.log(saved.map((w) => `${w.term}: ${w.translations.join(', ')}`).join(' | '))
expect(words.every((w) => saved.some((x) => x.term === w && x.translations[0] === alone[w])), 'saved at once, each got the same translation')

// ---------------------------------------------------------------- letters or keyboard

const toTiles = async (): Promise<TilesEx | null> => {
  for (let guard = 0; guard < 90; guard++) {
    await sleep(140)
    if (await d.has('.lesson-intro')) { await d.page.click('.lesson-intro').catch(() => undefined); continue }
    if (await d.has('#retry-go')) { await d.tap('#retry-go'); continue }
    if (await d.has('main.results, main.scene')) return null
    const cur = await d.exercise()
    if (!cur) continue
    if (cur.ex.type === 'tiles') return cur.ex
    await d.solve(cur.ex, true)
  }
  return null
}
const lessonWithTiles = async (): Promise<TilesEx> => {
  for (let i = 0; i < 8; i++) {
    await reload(); await d.tap('#continue')
    const ex = await toTiles()
    if (ex) return ex
  }
  throw new Error('no letter exercise came up')
}
/** With the keyboard open about half of the screen is left. */
const squeeze = (on: boolean) => d.page.setViewport({ width: 360, height: on ? 350 : 640, deviceScaleFactor: 2, hasTouch: true, isMobile: true })
const hidden = () => d.page.evaluate(() => ['#answer', '#check', '#dont-know', '#tiles-mode'].filter((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return !r || r.top < 0 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1 }))
const more = lang === 'ru' ? [['umbrella', 'зонт'], ['window', 'окно'], ['bridge', 'мост']] : [['Fenster', 'window'], ['Brücke', 'bridge'], ['Regen', 'rain']]
await api(`courses/${course.id}/words`, { words: more.map(([term, tr]) => ({ term, translations: [tr] })) })
const one = await lessonWithTiles()
await d.shot('letters')
await d.tap('#tiles-mode')
expect(await d.page.$eval('#answer', (e) => e === document.activeElement), 'the tap opens the keyboard')
await d.type('#answer', one.accept[0]!); await d.shot('keyboard')
await squeeze(true); await sleep(250); await d.shot('keyboard-open')
expect(!(await hidden()).length, `visible above the keyboard, hidden: ${await hidden()}`)
await d.tap('#tiles-mode')
expect(await d.has('.bank .tile'), 'back to the letters')
await d.tap('#tiles-mode')
expect(await value('#answer') === one.accept[0], 'what was written is still there')
await d.type('#answer', 'qqqqq'); await d.tap('#check'); await sleep(300); await d.shot('appeal')
expect(await d.has('#appeal'), '"My answer is also right" is offered')
await squeeze(false); await sleep(500);  await d.tap('#next')
d.keyboard = true
await reload(); await d.tap(await d.has('#resume') ? '#resume' : '#continue')
const again = await toTiles()
expect(!again || !await d.has('.type-box.off'), 'the choice is remembered after the lesson was interrupted')
if (again) { await d.solve(again, true); const pages = await d.play(); expect(pages.length > 0, 'the lesson ends as usual') }
console.log(d.problems.length ? d.problems : 'no problems')
await b.close(); srv.stop()
process.exit(d.problems.length ? 1 : 0)
