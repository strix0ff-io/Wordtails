// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Loaded before every test by "npm test", and by the servers the tests start: nothing that runs
// here may reach Telegram or the translation and speech services, whatever goes wrong.
import { pathToFileURL } from 'node:url'

const real = globalThis.fetch
const here = /^(?:127\.0\.0\.1|localhost|\[::1\])$/
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (here.test(url.hostname)) return real(input, init)
  throw new Error(`tests stay offline: ${url.hostname}`)
}) as typeof fetch

const load = `--import=${pathToFileURL(import.meta.filename)}`
if (!process.env.NODE_OPTIONS?.includes(load)) process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ''} ${load}`.trim()
