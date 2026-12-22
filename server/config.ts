// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const ROOT = path.resolve(import.meta.dirname, '..')
/**
 * Word lists, dictionaries and phrases fetched by "npm run data". Every one of them may be missing.
 * They live on the local disk and not in the project: they are read all the time, and the project
 * folder may be a network mount, where a single search takes a second.
 */
export const LANG_DATA = process.env.LANG_DATA ?? path.join(os.homedir(), '.cache', 'wordtails')
/** Speech synthesis on this machine, see voice.ts. */
export const VOICE_DATA = process.env.VOICE_DATA ?? path.join(ROOT, 'data', 'voice')

/** The bot token in the text of an .env file. A malformed one is not returned, only noted. */
export function findToken(env: string): { token: string | null; state: 'ok' | 'missing' | 'malformed' } {
  const m = /^\s*(?:export\s+)?TELEGRAM_BOT_TOKEN[ \t]*=[ \t]*(.*)$/m.exec(env)
  const v = (m?.[1] ?? '').trim().replace(/^(["'])(.*)\1$/, '$2').trim()
  if (/^\d+:[\w-]{30,}$/.test(v)) return { token: v, state: 'ok' }
  return { token: null, state: v ? 'malformed' : 'missing' }
}
/** Windows PowerShell 5 writes UTF-16 when a text is sent to a file with ">". */
export const decodeEnv = (raw: Buffer) => raw.toString(raw[0] === 0xff && raw[1] === 0xfe ? 'utf16le' : 'utf8')
const env = () => { try { return decodeEnv(fs.readFileSync(path.join(ROOT, '.env'))) } catch { return '' } }
/** Reads only the bot token from .env; nothing is copied into process.env, so child processes never see it. */
export const readToken = () => findToken(env()).token
export const tokenState = () => findToken(env()).state
/** Error texts may contain request URLs, and Bot API URLs contain the token. */
export const redact = (s: string) => s.replace(/\d{6,}:[\w-]{30,}/g, '<token>')
export const log = (...a: unknown[]) => console.log(new Date().toISOString(), ...a.map((x) => redact(x instanceof Error ? (x.stack ?? x.message) : typeof x === 'string' ? x : JSON.stringify(x))))
