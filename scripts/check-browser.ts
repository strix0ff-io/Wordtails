// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Opens the public address the way Telegram does: launch data in the URL fragment, read by Telegram's own script.
// The test user is removed afterwards, also when a step has failed.
import path from 'node:path'
import { launch, SHOTS } from './browser.ts'
import { removeUser, signIn, stopped, url } from './public.ts'

const open = async (lang: string, dark: boolean) => {
  const init = signIn(lang)
  const theme = dark ? { bg_color: '#17212b', text_color: '#f5f5f5' } : { bg_color: '#ffffff', text_color: '#000000' }
  const page = await b.newPage()
  page.on('pageerror', (e) => console.log('page error', String(e)))
  page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()) })
  await page.setViewport({ width: 390, height: 760, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.goto(`${url}/#tgWebAppData=${encodeURIComponent(init)}&tgWebAppVersion=10.5&tgWebAppPlatform=android&tgWebAppThemeParams=${encodeURIComponent(JSON.stringify(theme))}`, { waitUntil: 'networkidle2' })
  await new Promise((r) => setTimeout(r, 800))
  console.log(lang, dark ? 'dark' : 'light', '|', await page.$eval('h1', (e) => e.textContent), '| theme', await page.evaluate(() => document.documentElement.dataset.theme))
  await page.screenshot({ path: path.join(SHOTS, `public-${lang}.png`) as `${string}.png` })
  await page.close()
}
const b = await launch(false)
stopped.addEventListener('abort', () => void b.close())
try {
  stopped.throwIfAborted()
  await open('ru', false)
  await open('en', true)
  const plain = await b.newPage()
  await plain.goto(`${url}/?dev=1`, { waitUntil: 'networkidle2' })
  console.log('without Telegram:', await plain.$eval('h1', (e) => e.textContent))
} finally {
  // First the browser: an open page could sign the user in again.
  await b.close()
  await removeUser()
}
