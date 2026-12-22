// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Draws the scenes with the characters: node scripts/readme/art.ts [scene…]
import fs from 'node:fs'
import path from 'node:path'
import { gallery, launch, ROOT } from '../browser.ts'

const OUT = path.join(ROOT, 'docs', 'media')
/** Those that look at the text beside them exist for both directions of writing. */
const ALL: [string, boolean][] = [['icon', false], ['team', false], ['mail', true], ['cat', true], ['start', false], ['lock', true], ['bye', false]]
const wanted = process.argv.slice(2)
fs.mkdirSync(OUT, { recursive: true })
const g = await gallery()
const b = await launch()
const p = await b.newPage()
p.on('pageerror', (e) => console.log('page error', e))
await p.setRequestInterception(true)
const src = `/@fs/${path.join(import.meta.dirname, 'scenes.tsx').replaceAll('\\', '/').replace(/^\//, '')}`
p.on('request', (r) => void (r.isNavigationRequest() ? r.respond({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><body style="margin:0"><script type="module" src="${src}"></script>` }) : r.continue()))
for (const [name, sides] of ALL) for (const rtl of sides ? [false, true] : [false]) {
  if (wanted.length && !wanted.includes(name)) continue
  await p.goto(`${g.url}readme-art?scene=${name}${rtl ? '&rtl=1' : ''}`)
  await p.waitForSelector('body[data-ready]')
  const svg = await p.$eval('#scene', (e) => new XMLSerializer().serializeToString(e))
  const small = svg.replace(/(\d+\.\d{2})\d{3,}/g, '$1').replace(/ aria-hidden="true"/g, '').replace(/ data-who="\w+"/g, '')
  const file = path.join(OUT, `${name}${rtl ? '-rtl' : ''}.svg`)
  fs.writeFileSync(file, `${small}\n`)
  console.log(path.relative(ROOT, file), small.length)
}
await b.close()
await g.close()
