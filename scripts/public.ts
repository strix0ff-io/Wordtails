// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// What the two checks of the public address share: the address, a test user signed in with the
// real token, and its removal. The database belongs to the server alone, so the server removes it.
import fs from 'node:fs'
import path from 'node:path'
import { CHECK_USER, signInitData } from '../server/auth.ts'
import { readToken, ROOT } from '../server/config.ts'

export const { url } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'runtime.json'), 'utf8')) as { url: string }

export function signIn(lang: string): string {
  const token = readToken()
  if (!token) throw new Error('no token')
  return signInitData({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'check', user: JSON.stringify({ id: CHECK_USER, first_name: 'Check', language_code: lang }) }, token)
}

/** Ctrl+C ends the step under way and not the program, so that "finally" still gets its turn. A second one ends it at once. */
const stop = new AbortController()
export const stopped = stop.signal
for (const s of ['SIGINT', 'SIGTERM'] as const) process.once(s, () => stop.abort(new Error('stopped')))

/** Belongs into "finally": the user has to go when a step has failed as well. */
export async function removeUser(): Promise<void> {
  let said = ''
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => setTimeout(r, 2000))
    try {
      const { status } = await fetch(`${url}/api/user`, { method: 'DELETE', headers: { authorization: `tma ${signIn('ru')}` }, signal: AbortSignal.timeout(10_000) })
      said = String(status)
      if (status === 200) break
    } catch (e) { said = String(e) }
  }
  console.log('cleanup', said)
  if (said !== '200') { console.error('The test user "Check" is still in the database. Running the check again removes it.'); process.exitCode = 1 }
}
