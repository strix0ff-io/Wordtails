// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Sends messages to the bot the way Telegram would, with the real dictionaries and services and a
// fake Bot API, and prints the answers: node scripts/chat.ts [interface language] [course to open] [messages…]
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Bot } from '../server/bot.ts'
import { createStore } from '../server/setup.ts'
import { isLang, type Lang } from '../shared/i18n/index.ts'
import { getLanguage } from '../shared/languages.ts'

type Markup = { inline_keyboard: { text: string; callback_data: string }[][] }
export interface Seen { text: string; buttons: { text: string; callback_data: string }[][]; id: number }
/** A person with courses in these languages; `say` and `press` answer what the person sees. */
export async function chat(lang: Lang, courses: [string, string][], data = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-chat-'))) {
  const store = createStore(data, path.join(data, 'tts'))
  const real = globalThis.fetch
  let n = 0
  let last: Seen = { text: '', buttons: [], id: 0 }
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (!String(url).startsWith('https://api.telegram.org/')) return real(url, init)
    const method = String(url).split('/').at(-1)!
    const p = init?.body instanceof FormData ? Object.fromEntries(init.body) : JSON.parse(String(init?.body ?? '{}'))
    if (/^(sendMessage|sendPhoto|editMessage(Text|Caption))$/.test(method)) last = { text: String(p.text ?? p.caption), buttons: (p.reply_markup as Markup | undefined)?.inline_keyboard ?? [], id: p.message_id ?? ++n }
    return new Response(JSON.stringify({ ok: true, result: { message_id: last.id } }))
  }) as typeof fetch
  store.ensureUser(5, 'Dev', lang, 'Europe/Berlin')
  const ids = Object.fromEntries(courses.map(([l, b]) => [l, store.createCourse(5, l, b)]))
  const bot = new Bot('123456789:' + 'A'.repeat(35), store)
  const from = { id: 5, first_name: 'Dev', language_code: lang, is_bot: false }
  const here = { id: 5, type: 'private' }
  let t = 0
  const fresh = () => { store.db.exec('DELETE FROM words'); (bot as unknown as { load: Map<number, unknown> }).load.clear() }
  return {
    store, ids, fresh,
    open: (l: string) => store.selectCourse(5, ids[l]!),
    say: async (text: string, reply?: number): Promise<Seen> => { await bot.handle({ update_id: ++t, message: { message_id: 900 + t, text, chat: here, from, ...(reply ? { reply_to_message: { message_id: reply } } : {}) } }); return last },
    press: async (data: string, id = last.id): Promise<Seen> => { await bot.handle({ update_id: ++t, callback_query: { id: 'q', data, from, message: { message_id: id, chat: here } } }); return last },
    words: () => Object.entries(ids).flatMap(([l, id]) => store.words(5, id).map((w) => `${l}: ${w.term} = ${w.translations.join(', ')}${w.example ? ` (${w.example})` : ''}`)),
  }
}

if (import.meta.main) {
  const [lang = 'ru', open = 'de', ...messages] = process.argv.slice(2)
  const c = await chat(isLang(lang) ? lang : 'ru', [...new Set(['en', 'ja', 'de', open])].map((l) => (l === lang ? 'ru' : l)).map((l) => [l, lang]))
  console.log(`interface ${lang}, open: ${getLanguage(open).en}`)
  for (const m of messages.length ? messages : fs.readFileSync(0, 'utf8').split('\n---\n').map((x) => x.trim()).filter(Boolean)) {
    c.open(open); c.fresh()
    const r = await c.say(m.replaceAll('\\n', '\n'))
    console.log(`\n> ${m}\n${r.text.replace(/^/gm, '  ')}\n  ${r.buttons.map((row) => row.map((b) => `[${b.text}]`).join(' ')).join(' | ')}${c.words().map((w) => `\n  = ${w}`).join('')}`)
  }
  process.exit(0)
}
