// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Several days with two courses: every exercise type answered right and wrong, then the numbers are compared.
// node scripts/full.ts ru|en [secondLanguage] [width] [height] [dark]
import type { AppState, WordView } from '../shared/api.ts'
import { parseWordList } from '../shared/list.ts'
import { GRADED_TYPES } from '../shared/types.ts'
import { devServer, Driver, launch, sleep } from './driver.ts'

const ui = (process.argv[2] ?? 'ru') as 'ru' | 'en'
const second = process.argv[3] ?? 'ar'
const width = Number(process.argv[4] ?? 390)
const height = Number(process.argv[5] ?? 780)
const dark = process.argv[6] === 'dark'
const port = 9100 + (process.pid % 800)
const LISTS: Record<string, string> = {
  es: ui === 'ru'
    ? 'el perro - собака, пёс - El perro duerme en casa.\nla ventana - окно - Abre la ventana, por favor.\nlluvia - дождь - Me gusta la lluvia.\nmariposa - бабочка - Vi una mariposa azul.\nazul - синий, голубой - El cielo es azul.\ncorrer - бежать - Quiero correr contigo.\nechar de menos - скучать - Te voy a echar de menos.'
    : 'el perro - dog, hound - El perro duerme en casa.\nla ventana - window - Abre la ventana, por favor.\nlluvia - rain - Me gusta la lluvia.\nmariposa - butterfly - Vi una mariposa azul.\nazul - blue - El cielo es azul.\ncorrer - to run - Quiero correr contigo.\nechar de menos - to miss someone - Te voy a echar de menos.',
  ar: ui === 'ru' ? 'كتاب - книга - هذا كتاب جديد\nبيت - дом - البيت كبير\nمدرسة - школа - أذهب إلى مدرسة قريبة\nشمس - солнце\nقمر - луна\nصباح الخير - доброе утро' : 'كتاب - book - هذا كتاب جديد\nبيت - house\nمدرسة - school - أذهب إلى مدرسة قريبة\nشمس - sun\nقمر - moon\nصباح الخير - good morning',
  ja: ui === 'ru' ? '犬 (いぬ) - собака - 犬が好きです。\n水 - вода - 水をください。\n食べる - есть - 魚を食べる。\nありがとう - спасибо\n友達 - друг - 友達と話す。\nさくら - сакура' : '犬 (いぬ) - dog - 犬が好きです。\n水 - water - 水をください。\n食べる - to eat - 魚を食べる。\nありがとう - thank you\n友達 - friend\nさくら - cherry blossom',
  ka: ui === 'ru' ? 'წყალი - вода\nსახლი - дом\nმზე - солнце\nპური - хлеб\nმეგობარი - друг\nგამარჯობა - привет' : 'წყალი - water\nსახლი - house\nმზე - sun\nპური - bread\nმეგობარი - friend\nგამარჯობა - hello',
  de: ui === 'ru' ? 'die Geschwindigkeitsbegrenzung - ограничение скорости - Hier gilt eine Geschwindigkeitsbegrenzung.\nder Schmetterling - бабочка\ndas Krankenhaus - больница\nüber - над, о\nsich verabschieden - прощаться\ndie Straße - улица - Die Straße ist lang.' : 'die Geschwindigkeitsbegrenzung - speed limit\nder Schmetterling - butterfly\ndas Krankenhaus - hospital\nüber - over, about\nsich verabschieden - to say goodbye\ndie Straße - street',
}
const srv = await devServer(port)
const b = await launch()
const d = await Driver.open(b, port, `full-${ui}-${second}${dark ? '-dark' : ''}`, { lang: ui, width, height, dark })
let today = 0
const get = <T>(p: string) => d.page.evaluate(async (path, lang, days) => (await fetch(`/api/${path}`, { headers: { authorization: `dev 1 ${lang}`, 'x-timezone': Intl.DateTimeFormat().resolvedOptions().timeZone, 'x-dev-days': String(days) } })).json() as unknown, p, ui, today) as Promise<T>
const state = () => get<AppState>('state')
const goDay = async (n: number) => { today = n; await d.page.evaluate((x) => sessionStorage.setItem('days', String(x)), n); await d.page.reload({ waitUntil: 'load' }); await sleep(700); if (await d.has('#goal-save')) { await d.tap('#goal-save'); await sleep(400) } }
const check = (ok: boolean, what: string) => { if (!ok) d.problems.push(`NUMBERS: ${what}`) }
const addList = async (code: string) => { await d.tap('#tab-path'); await d.tap('#fab-add, #cta-add'); await sleep(300); await d.tap('#add-list'); await d.type('#add-text', LISTS[code]!); await d.tap('#add-list-save'); await sleep(900); await d.tap('.sheet .icon-btn'); await sleep(400) }
const missing = (right: boolean) => GRADED_TYPES.filter((t) => !d.seen.get(t)?.has(right ? 'right' : 'wrong'))
// Prefers whichever verdict this type has not been seen with.
const answer = (ex: { type: string }, n: number) => { const s = d.seen.get(ex.type); if (!s?.has('right')) return true; if (!s.has('wrong')) return false; return n % 7 !== 5 }
async function lesson(source: 'path' | 'practise') {
  await d.tap('#tab-path'); await sleep(250)
  if (source === 'practise' && await d.has('#practise')) await d.tap('#practise')
  else {
    if (await d.has('.node.chest.now')) { await d.tap('.node.now'); await d.tap('#open-chest'); await sleep(600); await d.shot('chest'); await d.tap('.sheet .btn'); await sleep(400) }
    await d.tap('.node.now'); await sleep(250); await d.tap('#start-node')
  }
  return d.play(answer)
}
try {
  await d.firstVisit('es'); await d.tap('#later'); await sleep(700)
  await d.shot('empty')
  await addList('es')
  await d.tap('#course-switch'); await d.tap('#new-course'); await sleep(300); await d.type('#lang-search', second === 'ar' ? (ui === 'ru' ? 'араб' : 'arab') : second === 'ja' ? (ui === 'ru' ? 'япон' : 'japan') : second === 'ka' ? (ui === 'ru' ? 'груз' : 'georg') : (ui === 'ru' ? 'немец' : 'german')); await d.tap(`[data-lang="${second}"]`); await sleep(800)
  await addList(second)
  const s0 = await state()
  check(s0.courses.length === 2, 'two courses'); check(s0.course!.lang === second, 'the new course is current')
  const sw = async (code: string) => { if ((await state()).course!.lang === code) return; await d.tap('#course-switch'); await sleep(250); await d.tap(`.course-row [data-lang="${code}"]`); await sleep(600) }
  let xp = 0
  for (let day = 0; day < 9; day++) {
    await goDay(day)
    for (const code of [second, 'es']) {
      await sw(code)
      const before = await state()
      const other = before.courses.find((c) => c.lang !== code)!
      const otherWords = JSON.stringify((await get<{ words: WordView[] }>(`courses/${other.id}/words`)).words.map((w) => [w.term, w.reps, w.due]))
      const pages = await lesson(day % 3 === 2 ? 'practise' : 'path')
      const after = await state()
      check(after.xp > before.xp, `day ${day} ${code}: XP grows`)
      check(after.streak.count === day + 1, `day ${day} ${code}: streak ${after.streak.count}, expected ${day + 1}`)
      check(pages[0] === 'score', 'summary shown')
      check(JSON.stringify((await get<{ words: WordView[] }>(`courses/${other.id}/words`)).words.map((w) => [w.term, w.reps, w.due])) === otherWords, `${code} lesson touched the other course`)
      // Read the way the app reads it: "犬 (いぬ)" is the word 犬 with a reading.
      const terms = new Set(parseWordList(LISTS[code]!, { lang: code, base: ui }).map((x) => x.term))
      for (const ex of d.current!.exercises) if ('term' in ex) check(terms.has(ex.term), `${ex.term} does not belong to ${code}`)
      xp = after.xp
    }
    const left = [...missing(true).map((t) => `${t}+`), ...missing(false).map((t) => `${t}-`)]
    console.log(`day ${day}: xp ${xp}, not seen yet: ${left.join(' ') || 'nothing'}`)
    if (!left.length && day >= 4) break
  }
  // Chance and the order of the stories decide what comes up in nine days. Whatever is missing is
  // looked for at the steps of the path where Inky's proofs and the other stories take place.
  const unseen = () => [...missing(true).map((t) => `${t}+`), ...missing(false).map((t) => `${t}-`)]
  await sw('es')
  for (const pos of [7, 15, 23, 11, 9, 21, 39, 25]) {
    if (!unseen().length) break
    await d.page.evaluate(async (lang, days, p) => fetch('/api/dev/path', { headers: { authorization: `dev 1 ${lang}`, 'x-dev-days': String(days), 'x-dev-path': String(p) } }), ui, today, pos)
    await goDay(today)
    await lesson('path')
  }
  check(!unseen().length, `never seen: ${unseen().join(' ')}`)
  const s = await state()
  console.log('strength', (await get<{ words: WordView[] }>(`courses/${s.course!.id}/words`)).words.map((w) => `${w.term}:${w.strength}`).join(' '))
  console.log('awards', JSON.stringify(s.achievements), 'buttons', s.buttons, 'quests', s.today.quests.map((q) => `${q.kind} ${q.progress}/${q.target}`).join(', '))
  for (const t of ['path', 'words', 'quests']) { await d.tap(`#tab-${t}`); await sleep(600); await d.shot(`late-${t}`) }
  await d.tap('#tab-words'); await sleep(500); await d.tap('.word-row'); await sleep(500); await d.shot('word')
  await d.tap('.sheet .icon-btn'); await sleep(300); await d.tap('#course-switch'); await sleep(400); await d.shot('courses'); await d.tap('.sheet .icon-btn'); await sleep(300)
  // Freeze: bought, then a day is missed, then too many days.
  if (s.buttons >= 60) {
    await d.tap('#tab-shop'); await sleep(300); await d.tap('#buy-freeze'); await sleep(600)
    const f = await state(); check(f.streak.freezes === 1, 'freeze bought'); check(f.buttons === s.buttons - 60, 'freeze paid')
    await goDay(today + 2); await sleep(300); await d.shot('freeze-used'); await d.tap('#notice-ok'); await sleep(400); check((await state()).notice === null, 'notice dismissed')
    const g = await state(); check(g.streak.count === s.streak.count && g.streak.freezes === 0, `freeze kept the streak: ${g.streak.count}`)
    await goDay(today + 3); await sleep(300); await d.shot('streak-lost'); await d.tap('#notice-ok'); await sleep(400)
    check((await state()).streak.count === 0, 'streak lost after two missed days')
    await d.tap('#streak'); await sleep(500); await d.shot('streak-sheet')
  }
} catch (e) { console.log('FAILED', e); await d.shot('failed') }
console.log([...d.seen].map(([k, v]) => `${k}: ${[...v].join('/')}`).join('\n'))
console.log(d.problems.length ? [...new Set(d.problems)].join('\n') : 'no problems')
await b.close()
srv.stop()
