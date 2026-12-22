// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'

const css = fs.readFileSync(path.join(import.meta.dirname, '../client/src/styles.css'), 'utf8')
const vars = (block: string) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{3,6})/g)].map((m) => [m[1]!, m[2]!]))
const light = vars(css.slice(css.indexOf(':root {'), css.indexOf(":root[data-theme='dark']")))
const dark: Record<string, string> = { ...light, ...vars(css.slice(css.indexOf(":root[data-theme='dark']"), css.indexOf('* { box-sizing'))) }

const luminance = (hex: string) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05) }

test('small text is readable: at least 4.5 to 1 in both themes', () => {
  for (const [name, t] of [['light', light], ['dark', dark]] as const) {
    for (const ink of ['ink', 'muted', 'brand-ink', 'green-ink', 'red-ink', 'blue-ink', 'yellow-ink', 'pink-ink']) assert.ok(contrast(t[ink]!, t.bg!) >= 4.5, `${name} ${ink}: ${contrast(t[ink]!, t.bg!).toFixed(2)}`)
    for (const c of ['brand', 'green', 'red', 'blue']) assert.ok(contrast(t[`${c}-ink`]!, t[`${c}-soft`]!) >= 4.5, `${name} ${c}-ink on ${c}-soft: ${contrast(t[`${c}-ink`]!, t[`${c}-soft`]!).toFixed(2)}`)
    assert.ok(contrast(t.muted!, t.soft!) >= 4.5, `${name} muted on soft: ${contrast(t.muted!, t.soft!).toFixed(2)}`)
  }
})
test('large white labels on buttons: at least 3 to 1', () => {
  for (const c of ['brand', 'green', 'red', 'blue', 'teal']) assert.ok(contrast('#fff', light[c]!) >= 3, `${c}: ${contrast('#fff', light[c]!).toFixed(2)}`)
})
