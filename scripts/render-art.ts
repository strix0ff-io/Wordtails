// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Renders the avatar and the pictures the bot sends: node scripts/render-art.ts
import path from 'node:path'
import { gallery, launch, ROOT } from './browser.ts'

const g = await gallery()
const b = await launch()
const p = await b.newPage()
const shoot = async (query: string, file: string, w: number, h: number) => {
  await p.setViewport({ width: w, height: h })
  await p.goto(`${g.url}bot-art.html?${query}`, { waitUntil: 'networkidle0' })
  await p.evaluate(() => document.fonts.ready.then(() => undefined))
  await p.screenshot({ path: path.join(ROOT, 'assets', 'bot', `${file}.jpg`) as `${string}.jpg`, type: 'jpeg', quality: 90 })
}
await shoot('avatar=1', 'avatar', 640, 640)
for (const who of ['dog', 'cat', 'fox', 'hedgehog']) for (const mood of ['worry', 'cheer']) await shoot(`who=${who}&mood=${mood}`, `${who}-${mood}`, 1000, 600)
for (const mood of ['happy', 'idle', 'think']) await shoot(`who=dog&mood=${mood}`, `dog-${mood}`, 1000, 600)
await b.close()
await g.close()
