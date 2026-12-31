// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Helpers for looking at the app from scripts: a Vite server for drafts and headless Chromium.
import puppeteer, { type Browser, type Page } from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'
import { browser } from '../server/platform.ts'

export const ROOT = path.resolve(import.meta.dirname, '..')
export const SHOTS = path.join(ROOT, 'shots')
fs.mkdirSync(SHOTS, { recursive: true })

/** The browser of this computer, or undefined. */
export const BROWSER = browser(process.platform, process.env)

/** The first start on a fresh machine can take long. */
const START = 2 * 60_000

/** With `signals` Ctrl+C ends the browser and this program at once, without any "finally". `kill` ends only the browser, by force. */
export async function launch(signals = true, kill?: AbortSignal): Promise<Browser> {
  // Puppeteer tells what the browser has printed only if the browser ends, and not if its own time is up. So the browser is ended first.
  const late = new AbortController()
  const timer = setTimeout(() => late.abort(), START)
  try {
    return await puppeteer.launch({ executablePath: BROWSER ?? 'chromium', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'], handleSIGINT: signals, handleSIGTERM: signals, timeout: START + 10_000, signal: AbortSignal.any(kill ? [kill, late.signal] : [late.signal]) })
  } catch (e) {
    if (late.signal.aborted) throw new Error(`The browser did not start within ${START / 1000} seconds and was ended`, { cause: e })
    throw e
  } finally { clearTimeout(timer) }
}

export async function gallery(): Promise<{ url: string; close: () => Promise<void> }> {
  const { createServer } = await import('vite')
  const s = await createServer({ root: path.join(ROOT, 'client'), configFile: path.join(ROOT, 'vite.config.ts'), logLevel: 'error', server: { port: 5199 } })
  await s.listen()
  return { url: s.resolvedUrls!.local[0]!, close: () => s.close() }
}
export type { Page }
