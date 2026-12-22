// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// node scripts/sheet.ts name "query" [width] [height]
import { gallery, launch, SHOTS } from './browser.ts'

const [name = 'sheet', query = '', w = '1700', h = '1000'] = process.argv.slice(2)
const g = await gallery()
const b = await launch()
const p = await b.newPage()
p.on('pageerror', (e) => console.log('page error', e))
p.on('console', (m) => { if (m.type() === 'error') console.log(m.text()) })
await p.setViewport({ width: Number(w), height: Number(h) })
await p.goto(`${g.url}gallery.html?${query}`, { waitUntil: 'networkidle0' })
await p.screenshot({ path: `${SHOTS}/${name}.png` as `${string}.png` })
await b.close()
await g.close()
