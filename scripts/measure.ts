// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// How long a word waits for its phrases, and how much one person's list slows down everybody else:
// node scripts/measure.ts [project folder to keep the test database in]
// Reads the language data from where the app itself reads it.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from './browser.ts'

const PORT = 8899
const data = path.join(process.argv[2] ?? ROOT, 'data-dev', `measure-${Date.now()}`)
const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/dev.ts'], { cwd: ROOT, env: { ...process.env, DEV_PORT: String(PORT), DEV_DATA: data }, stdio: 'ignore' })
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const as = (user: number) => async (p: string, body?: unknown) => (await fetch(`http://localhost:${PORT}/api/${p}`, { method: body ? 'POST' : 'GET', headers: { authorization: `dev ${user} ru`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })).json() as Promise<{ course: { id: number }; phrases: unknown[] }>
const summary = (ms: number[]) => { const s = [...ms].sort((a, b) => a - b); const at = (q: number) => Math.round(s[Math.min(s.length - 1, Math.floor(s.length * q))]!); return `median ${at(0.5)} ms, p95 ${at(0.95)} ms, longest ${at(1)} ms (${s.length})` }

const WORDS: Record<string, string[]> = {
  en: ['bank', 'water', 'to read', 'street', 'friend', 'window', 'bread', 'quickly'], es: ['perro', 'casa', 'ventana', 'correr', 'amigo', 'calle', 'libro', 'noche'],
  de: ['Hund', 'Haus', 'laufen', 'Fenster', 'Freund', 'Straße', 'Buch', 'schnell'], fr: ['chien', 'maison', 'fenêtre', 'courir', 'ami', 'livre', 'nuit', 'vite'],
}
// With translations, so that the search for examples starts at once.
const LIST = `mesa стол, silla стул, puerta дверь, cocina кухня, cuchara ложка, plato тарелка, vaso стакан, leche молоко, queso сыр, manzana яблоко, naranja апельсин, ciudad город, playa пляж, montaña гора, río река,
  bosque лес, pájaro птица, caballo лошадь, vaca корова, oveja овца, zapato ботинок, camisa рубашка, sombrero шляпа, lluvia дождь, nieve снег, viento ветер, verano лето, invierno зима, hermano брат, abuela бабушка`.split(',').map((x) => x.trim().split(' ') as [string, string])

try {
  for (let i = 0; i < 60; i++) { if (await fetch(`http://localhost:${PORT}/healthz`).then((r) => r.ok, () => false)) break; await sleep(250) }
  const anna = as(1)
  const ben = as(2)
  const all: number[] = []
  for (const [lang, words] of Object.entries(WORDS)) {
    const { course } = await anna('courses', { lang, base: 'ru' })
    await sleep(1500) // nobody types their first word faster than this
    const ms: number[] = []
    let found = 0
    for (const w of words) {
      await anna(`courses/${course.id}/suggest?q=${encodeURIComponent(w)}`)
      const t = performance.now()
      found += (await anna(`courses/${course.id}/phrases?q=${encodeURIComponent(w)}`)).phrases.length
      ms.push(performance.now() - t)
    }
    all.push(...ms)
    console.log(`phrases ${lang}: ${summary(ms)}, ${found} found`)
  }
  console.log(`phrases, all: ${summary(all)}`)

  await ben('courses', { lang: 'en', base: 'ru' })
  await sleep(2000)
  const pings: number[] = []
  const idle: number[] = []
  const ping = async (into: number[], ms: number) => { const end = Date.now() + ms; while (Date.now() < end) { const t = performance.now(); await ben('state'); into.push(performance.now() - t); await sleep(40) } }
  await ping(idle, 4000)
  const { course } = await anna('courses', { lang: 'es', base: 'ru' })
  const adding = anna(`courses/${course.id}/words`, { words: LIST.map(([term, tr]) => ({ term, translations: [tr] })) })
  await ping(pings, 30_000)
  await adding
  console.log(`somebody else, quiet:      ${summary(idle)}`)
  console.log(`somebody else, 30 words:   ${summary(pings)}`)
} finally {
  try { console.log(`memory of the server: ${/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${child.pid}/status`, 'utf8'))![1]!.slice(0, -3)} MB`) } catch { console.log('memory of the server: can be measured on Linux only') }
  child.kill()
}
process.exit(0)
