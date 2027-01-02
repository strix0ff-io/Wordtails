// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { defaultLang, dict, languageName, UI_LANGS, type Lang } from '../shared/i18n/index.ts'
import { fill, linesFor, speakers } from '../shared/lines/index.ts'
import '../shared/locales/index.ts'
import type { Mood, Who } from '../shared/types.ts'
import { log, redact, ROOT } from './config.ts'
import { tx } from './db.ts'
import { ChatWords, type Card, type Reply } from './bot-words.ts'
import { tableName, wordsTable } from './export.ts'
import { AppError, type Store } from './store.ts'

const ART = path.join(ROOT, 'assets', 'bot')

class TelegramError extends Error {
  code: number
  retryAfter: number
  constructor(method: string, code: number, text: string, retryAfter = 0) { super(`${method}: ${code} ${text}`); this.code = code; this.retryAfter = retryAfter }
}

interface Update {
  update_id: number
  message?: { message_id: number; text?: string; from?: { id: number; first_name: string; language_code?: string; is_bot: boolean }; chat: { id: number; type: string }; caption?: string; reply_to_message?: { message_id: number } }
  callback_query?: { id: string; from: { id: number; first_name: string; language_code?: string; is_bot: boolean }; data?: string; message?: { message_id: number; chat: { id: number; type: string }; photo?: unknown } }
  my_chat_member?: { chat: { id: number; type: string }; new_chat_member: { status: string } }
}
type ButtonKind = 'open' | 'go'

export class Bot {
  private token: string
  private store: Store
  private url: string | null = null
  private stopped = false
  private configuring: Promise<void> = Promise.resolve()
  username: string | null = null
  private words: ChatWords
  private queues = new Map<number, Promise<void>>()
  private load = new Map<string, { n: number; until: number }>()

  constructor(token: string, store: Store) {
    this.token = token
    this.store = store
    this.words = new ChatWords(store)
    // The button next to the field for messages speaks the language chosen in the app.
    store.onLang = (id, lang) => { if (this.url && !this.stopped) void this.call('setChatMenuButton', { chat_id: id, menu_button: this.menu(this.url, lang) }).catch((e: unknown) => log('menu', e instanceof Error ? e.message : String(e))) }
  }

  async call<T = unknown>(method: string, params: Record<string, unknown> = {}, files: Record<string, Buffer | { data: Buffer; name: string; type: string }> = {}, timeout = 20_000): Promise<T> {
    let body: BodyInit
    const headers: Record<string, string> = {}
    if (Object.keys(files).length) {
      const form = new FormData()
      for (const [k, v] of Object.entries(params)) form.set(k, typeof v === 'string' ? v : JSON.stringify(v))
      for (const [k, v] of Object.entries(files)) {
        const f = Buffer.isBuffer(v) ? { data: v, name: `${k}.jpg`, type: 'image/jpeg' } : v
        form.set(k, new Blob([new Uint8Array(f.data)], { type: f.type }), f.name)
      }
      body = form
    } else {
      // Texts are cut to fit buttons, and Telegram refuses a message with half an emoji in it.
      body = JSON.stringify(params, (_, v: unknown) => (typeof v === 'string' ? v.toWellFormed() : v))
      headers['content-type'] = 'application/json'
    }
    let res: Response
    try {
      res = await fetch(`https://api.telegram.org/bot${this.token}/${method}`, { method: 'POST', body, headers, signal: AbortSignal.timeout(timeout) })
    } catch (e) { throw new Error(redact(`${method}: ${e instanceof Error ? e.message : String(e)}`)) }
    const data = (await res.json()) as { ok: boolean; result: T; description?: string; error_code?: number; parameters?: { retry_after?: number } }
    if (!data.ok) throw new TelegramError(method, data.error_code ?? res.status, data.description ?? '', data.parameters?.retry_after)
    return data.result
  }

  // ---------------------------------------------------------------- set-up

  /** Called with every new public address. Safe to repeat. */
  setUrl(url: string): void {
    if (this.url === url) return
    this.url = url
    this.configuring = this.configuring.then(() => this.connect(url))
  }

  private async connect(url: string): Promise<void> {
    for (let wait = 5; !this.stopped && this.url === url; wait = Math.min(wait * 2, 300)) {
      try {
        await this.call('setChatMenuButton', { menu_button: this.menu(url, null) })
        // A button set for one chat overrides the default one, so each of them has to follow.
        for (const u of this.chats()) {
          await this.call('setChatMenuButton', { chat_id: u.id, menu_button: this.menu(url, u.lang) }).catch((e: unknown) => log('menu', e instanceof Error ? e.message : String(e)))
        }
        await this.refreshButtons()
        this.store.kvSet('bot_url', url)
        log('bot: menu button points to', url)
        // Takes a while for all languages, and a new address must not wait for it.
        void this.describe().catch((e: unknown) => { this.describing = false; log('bot', e instanceof Error ? e.message : String(e)) })
        return
      } catch (e) {
        const after = e instanceof TelegramError ? e.retryAfter : 0
        log('bot set-up failed, will retry:', e instanceof Error ? e.message : String(e))
        await new Promise((r) => setTimeout(r, Math.max(wait, after) * 1000))
      }
    }
  }
  private chats(): { id: number; lang: Lang }[] {
    return this.store.db.prepare('SELECT id, lang FROM users WHERE chat_ok = 1').all() as { id: number; lang: Lang }[]
  }
  /** Nobody knows the language of a person before the first contact, so the common button carries the name. */
  private menu(url: string, lang: Lang | null) { return { type: 'web_app', text: lang ? dict(lang).bot.menu : 'Wordtails', web_app: { url } } }

  /** Between two changes of the bot's profile, in milliseconds. */
  pace = 1500
  private describing = false
  /**
   * Name, texts, commands and picture change rarely and are strictly rate-limited, so they are sent
   * only when they differ, one after the other. What Telegram refuses waits as long as it asks for,
   * also across restarts, and everything that failed is tried again later.
   */
  async describe(): Promise<void> {
    if (this.describing) return
    this.describing = true
    let again = 0
    const later = (ms: number) => { again = again ? Math.min(again, ms) : ms }
    const step = async (method: string, key: string, value: unknown, run: () => Promise<unknown>) => {
      const h = createHash('sha1').update(Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex')
      if (this.stopped || this.store.kvGet(`bot:${key}`) === h) return
      const wait = Number(this.store.kvGet(`bot-wait:${method}`) ?? 0) - Date.now()
      if (wait > 0) { later(wait); return }
      try {
        await run()
        this.store.kvSet(`bot:${key}`, h)
      } catch (e) {
        log(`bot ${key}:`, e instanceof Error ? e.message : String(e))
        const after = e instanceof TelegramError ? e.retryAfter * 1000 : 0
        if (after) this.store.kvSet(`bot-wait:${method}`, String(Date.now() + after))
        later(after || 600_000)
      }
      await new Promise((r) => setTimeout(r, this.pace))
    }
    // People whose Telegram language has no version of its own see the one without a code.
    const common = dict('en').bot
    for (const [code, lang] of [['', 'en' as Lang], ...UI_LANGS.map((l) => [l, l])] as [string, Lang][]) {
      const t = dict(lang).bot
      const lc = code ? { language_code: code } : {}
      const commands = Object.entries(t.commands).map(([command, description]) => ({ command, description }))
      await step('commands', `commands:${code}`, commands, () => this.call('setMyCommands', { commands, ...lc }))
      await step('short', `short:${code}`, t.short, () => this.call('setMyShortDescription', { short_description: t.short, ...lc }))
      await step('about', `about:${code}`, t.description, () => this.call('setMyDescription', { description: t.description, ...lc }))
      // The name is limited most of all, and one that equals the common one is shown anyway.
      if (!code || t.name !== common.name || this.store.kvGet(`bot:name:${code}`)) await step('name', `name:${code}`, t.name, () => this.call('setMyName', { name: t.name, ...lc }))
    }
    const file = path.join(ART, 'avatar.jpg')
    if (fs.existsSync(file)) {
      const photo = fs.readFileSync(file)
      await step('photo', 'photo', photo, () => this.call('setMyProfilePhoto', { photo: { type: 'static', photo: 'attach://avatar' } }, { avatar: photo }, 60_000))
    }
    this.describing = false
    // A day is the longest anybody has to wait for a description.
    if (again && !this.stopped) setTimeout(() => void this.describe().catch((e: unknown) => { this.describing = false; log('bot', e instanceof Error ? e.message : String(e)) }), Math.min(Math.max(again, 5000), 86_400_000) + 1000).unref()
  }

  // ---------------------------------------------------------------- messages

  private keyboard(lang: Lang, kind: ButtonKind, quiz?: Extract<Card, { kind: 'quiz' }>): { inline_keyboard: Record<string, unknown>[][] } | undefined {
    const answers = quiz ? [0, 2].map((i) => quiz.options.slice(i, i + 2).map((text, k) => ({ text: text.slice(0, 60), callback_data: `quiz:${i + k}` }))) : []
    return this.url ? { inline_keyboard: [...answers, [{ text: kind === 'go' ? dict(lang).bot.go : dict(lang).bot.open, web_app: { url: this.url } }]] } : undefined
  }

  /** Buttons under earlier messages keep working after the address has changed. */
  private async refreshButtons(): Promise<void> {
    const rows = this.store.db.prepare(`SELECT m.chat_id, m.message_id, m.button, u.lang FROM bot_messages m JOIN users u ON u.id = m.chat_id
      WHERE u.chat_ok = 1 ORDER BY m.at DESC LIMIT 60`).all() as { chat_id: number; message_id: number; button: ButtonKind; lang: Lang }[]
    for (const m of rows) {
      await this.call('editMessageReplyMarkup', { chat_id: m.chat_id, message_id: m.message_id, reply_markup: this.keyboard(m.lang, m.button, quizOf(this.card(m.chat_id, m.message_id))) }).catch((e: unknown) => {
        if (e instanceof TelegramError && e.code === 400 && !/not modified/.test(e.message)) this.store.db.prepare('DELETE FROM bot_messages WHERE chat_id = ? AND message_id = ?').run(m.chat_id, m.message_id)
      })
      await new Promise((r) => setTimeout(r, 60))
    }
  }

  /** Sends a message from a character, with its picture when there is one. */
  async say(chatId: number, lang: Lang, text: string, who: Who, mood: Mood, kind: ButtonKind | null, quiz?: Extract<Card, { kind: 'quiz' }>): Promise<boolean> {
    const markup = kind ? this.keyboard(lang, kind, quiz) : undefined
    const extra = markup ? { reply_markup: markup } : {}
    try {
      const file = path.join(ART, `${who}-${mood}.jpg`)
      let sent: { message_id: number; photo?: { file_id: string }[] } | null = null
      if (fs.existsSync(file) && text.length <= 1000) {
        const data = fs.readFileSync(file)
        const key = `photo:${createHash('sha1').update(data).digest('hex')}`
        const known = this.store.kvGet(key)
        try {
          sent = known
            ? await this.call('sendPhoto', { chat_id: chatId, caption: text, photo: known, ...extra })
            : await this.call('sendPhoto', { chat_id: chatId, caption: text, photo: 'attach://art', ...extra }, { art: data }, 60_000)
          const id = sent?.photo?.at(-1)?.file_id
          if (id && !known) this.store.kvSet(key, id)
        } catch (e) {
          if (e instanceof TelegramError && (e.code === 403 || e.code === 429)) throw e
          log('photo:', e instanceof Error ? e.message : String(e))
        }
      }
      sent ??= await this.call<{ message_id: number }>('sendMessage', { chat_id: chatId, text, ...extra })
      if (kind && sent) this.store.db.prepare('INSERT OR REPLACE INTO bot_messages (chat_id, message_id, at, button) VALUES (?, ?, ?, ?)').run(chatId, sent.message_id, Date.now(), kind)
      if (quiz && sent) this.store.db.prepare('INSERT OR REPLACE INTO bot_cards (chat_id, message_id, at, data) VALUES (?, ?, ?, ?)').run(chatId, sent.message_id, Date.now(), JSON.stringify(quiz))
      return true
    } catch (e) {
      if (e instanceof TelegramError && e.code === 403) this.store.setChatOk(chatId, false)
      log('send:', e instanceof Error ? e.message : String(e))
      return false
    }
  }

  /** The words of every course as files. Sent only when the user asks for them in the app. */
  async sendWords(userId: number): Promise<boolean> {
    const { user, courses } = this.store.state(userId)
    const today = new Date(this.store.now()).toISOString().slice(0, 10)
    const full = courses.filter((c) => c.words > 0)
    try {
      for (const [i, c] of full.entries()) {
        const data = Buffer.from(wordsTable(this.store.words(userId, c.id), user.lang))
        const caption = i === 0 ? dict(user.lang).bot.exported(languageName(c.lang, user.lang)) : languageName(c.lang, user.lang)
        await this.call('sendDocument', { chat_id: userId, caption, document: 'attach://words' }, { words: { data, name: tableName(c.lang, today), type: 'text/csv' } }, 60_000)
      }
      return true
    } catch (e) {
      if (e instanceof TelegramError && e.code === 403) this.store.setChatOk(userId, false)
      log('export:', e instanceof Error ? e.message : String(e))
      return false
    }
  }

  // ---------------------------------------------------------------- words in the chat

  private card(chat: number, message: number | undefined): Card | null {
    const r = message === undefined ? undefined : this.store.db.prepare('SELECT data FROM bot_cards WHERE chat_id = ? AND message_id = ?').get(chat, message) as { data: string } | undefined
    return r ? (JSON.parse(r.data) as Card) : null
  }
  private async show(chat: number, reply: Reply, edit?: number, photo = false): Promise<void> {
    const lang = this.store.user(chat).lang
    const open = reply.open ? this.keyboard(lang, 'open')?.inline_keyboard ?? [] : []
    const markup = { inline_keyboard: [...reply.buttons.map((row) => row.map((b) => ({ text: b.text.slice(0, 60), callback_data: b.data }))), ...open] }
    const keep = (id: number) => {
      if (reply.card) this.store.db.prepare('INSERT OR REPLACE INTO bot_cards (chat_id, message_id, at, data) VALUES (?, ?, ?, ?)').run(chat, id, Date.now(), JSON.stringify(reply.card))
      else this.store.db.prepare('DELETE FROM bot_cards WHERE chat_id = ? AND message_id = ?').run(chat, id)
    }
    // The press has been carried out. Should the message not change, its buttons must not do it again.
    if (edit !== undefined) keep(edit)
    const preview = { link_preview_options: { is_disabled: true } }
    const sent = edit === undefined
      ? await this.call<{ message_id: number }>('sendMessage', { chat_id: chat, text: reply.text, ...preview, ...(markup.inline_keyboard.length ? { reply_markup: markup } : {}) })
      : await this.call<{ message_id: number }>(photo ? 'editMessageCaption' : 'editMessageText', { chat_id: chat, message_id: edit, [photo ? 'caption' : 'text']: reply.text, ...(photo ? {} : preview), reply_markup: markup }).catch((e: unknown) => { if (e instanceof TelegramError && /not modified/.test(e.message)) return { message_id: edit }; throw e })
    const id = edit ?? sent.message_id
    if (edit === undefined) keep(id)
    if (open.length) this.store.db.prepare('INSERT OR REPLACE INTO bot_messages (chat_id, message_id, at, button) VALUES (?, ?, ?, ?)').run(chat, id, Date.now(), 'open')
  }
  private async pressed(q: NonNullable<Update['callback_query']>): Promise<void> {
    const user = this.store.findUser(q.from.id)
    let note: string | undefined
    let trouble = false
    if (user && q.message?.chat.type === 'private' && q.data) try {
      if (!this.slowEnough(user.id, 'press', 60).ok) note = dict(user.lang).bot.words.slow
      else {
        const reply = await this.words.press(user, this.card(q.message.chat.id, q.message.message_id), q.data)
        if (reply) await this.show(user.id, reply, q.message.message_id, !!q.message.photo)
        else note = dict(user.lang).bot.words.old
      }
    } catch (e) { trouble = true; note = this.excuse(user.lang, e).slice(0, 200) }
    // Without an answer the button keeps spinning on the phone.
    await this.call('answerCallbackQuery', { callback_query_id: q.id, ...(note ? { text: note } : {}), ...(trouble ? { show_alert: true } : {}) }).catch(() => undefined)
  }
  /** What to say when a request could not be fulfilled. Whoever writes gets an answer in any case. */
  private excuse(lang: Lang, e: unknown): string {
    if (e instanceof AppError && e.code === 'too-many-words') return dict(lang).bot.words.full
    log('bot', e instanceof Error && !(e instanceof TelegramError) ? e : String(e))
    return dict(lang).bot.words.failed
  }
  /** False when somebody writes or presses faster than anybody could mean it. */
  private slowEnough(user: number, kind: 'message' | 'press', max: number): { ok: boolean; first: boolean } {
    const key = `${kind}:${user}`
    const now = Date.now()
    const load = this.load.get(key)
    if (load && load.until >= now) { load.n++; return { ok: load.n <= max, first: load.n === max + 1 } }
    if (this.load.size > 5000) this.load.clear()
    this.load.set(key, { n: 1, until: now + 60_000 })
    return { ok: true, first: false }
  }

  /** Messages of one person are answered in order, and a slow lookup holds up nobody else. */
  private enqueue(u: Update): void {
    const who = u.message?.from?.id ?? u.callback_query?.from.id ?? u.my_chat_member?.chat.id ?? 0
    const { db } = this.store
    const job = (this.queues.get(who) ?? Promise.resolve())
      .then(() => { db.prepare('UPDATE bot_updates SET tries = tries + 1 WHERE id = ?').run(u.update_id); return this.handle(u) })
      .catch((e: unknown) => log('update', e instanceof Error ? e.message : String(e)))
      .then(() => { db.prepare('DELETE FROM bot_updates WHERE id = ?').run(u.update_id) })
      .catch((e: unknown) => log('update', e instanceof Error ? e.message : String(e)))
    this.queues.set(who, job)
    void job.then(() => { if (this.queues.get(who) === job) this.queues.delete(who) })
  }
  /** Telegram forgets a message as soon as the next ones are asked for, so it is written down first. */
  private accept(updates: Update[]): void {
    if (!updates.length) return
    tx(this.store.db, () => {
      for (const u of updates) this.store.db.prepare('INSERT OR REPLACE INTO bot_updates (id, data) VALUES (?, ?)').run(u.update_id, JSON.stringify(u))
      this.store.kvSet('bot_offset', String(updates.at(-1)!.update_id + 1))
    })
    for (const u of updates) this.enqueue(u)
  }
  /** What was being handled when the process ended. A message that ended it twice is given up. */
  private resume(): void {
    const { db } = this.store
    db.prepare('DELETE FROM bot_updates WHERE tries >= 2').run()
    for (const r of db.prepare('SELECT id, data FROM bot_updates ORDER BY id').all() as { id: number; data: string }[]) {
      try { this.enqueue(JSON.parse(r.data) as Update) } catch { db.prepare('DELETE FROM bot_updates WHERE id = ?').run(r.id) }
    }
  }

  async handle(u: Update): Promise<void> {
    if (u.callback_query) return this.pressed(u.callback_query)
    if (u.my_chat_member?.chat.type === 'private') {
      const { chat, new_chat_member } = u.my_chat_member
      if (this.store.findUser(chat.id)) this.store.setChatOk(chat.id, new_chat_member.status === 'member')
      return
    }
    const m = u.message
    if (!m?.from || m.from.is_bot || m.chat.type !== 'private') return
    const user = this.store.findUser(m.from.id) ?? this.store.ensureUser(m.from.id, m.from.first_name.slice(0, 64), defaultLang(m.from.language_code))
    this.store.setChatOk(user.id, true)
    const t = dict(user.lang).bot
    // Somebody who sends more than this is not adding words.
    const pace = this.slowEnough(user.id, 'message', 30)
    if (!pace.ok) { if (pace.first) await this.call('sendMessage', { chat_id: user.id, text: t.words.slow }); return }
    const text = m.text ?? m.caption ?? ''
    const [, command, argument] = /^\/(\w+)(?:@\w+)?(?:\s+(\S+))?/.exec(text) ?? []
    if (command === 'start' && argument) await this.show(user.id, this.words.follow(user, argument))
    else if (command === 'start') {
      await this.say(user.id, user.lang, t.start(user.name), 'dog', 'happy', 'open')
      if (this.url) await this.call('setChatMenuButton', { chat_id: user.id, menu_button: this.menu(this.url, user.lang) }).catch((e: unknown) => log('menu', e instanceof Error ? e.message : String(e)))
    } else if (command === 'help') await this.say(user.id, user.lang, t.help, 'dog', 'cheer', 'open')
    else if (command === 'remind') {
      const on = !user.reminder
      this.store.setReminder(user.id, on)
      await this.say(user.id, user.lang, on ? t.remindOn(`${user.reminder_hour}:00`) : t.remindOff, 'dog', on ? 'happy' : 'idle', null)
    } else if (text.trim() && !command) {
      void this.call('sendChatAction', { chat_id: user.id, action: 'typing' }).catch(() => undefined)
      const about = this.card(user.id, m.reply_to_message?.message_id)
      const reply = await (async () => (about && await this.words.correct(user, about, text)) ?? await this.words.receive(user, text))()
        .catch((e: unknown): Reply => ({ text: this.excuse(user.lang, e), buttons: [], card: null }))
      if (!reply.card && !this.store.courseRows(user.id).length) await this.say(user.id, user.lang, reply.text, 'dog', 'think', 'open')
      else await this.show(user.id, reply)
    } else await this.say(user.id, user.lang, t.other, 'dog', 'think', 'open')
  }

  // ---------------------------------------------------------------- loops

  async poll(): Promise<void> {
    while (!this.stopped) {
      try {
        if (!this.username) {
          this.username = (await this.call<{ username: string }>('getMe')).username
          this.store.botName = this.username
          this.store.health?.ok('telegram')
          await this.call('deleteWebhook')
          this.resume()
        }
        const offset = Number(this.store.kvGet('bot_offset') ?? 0)
        const updates = await this.call<Update[]>('getUpdates', { offset, timeout: 50, allowed_updates: ['message', 'my_chat_member', 'callback_query'] }, {}, 65_000)
        this.accept(updates)
      } catch (e) {
        if (this.stopped) return
        const wait = e instanceof TelegramError ? Math.max(5, e.retryAfter) : 5
        const why = e instanceof Error ? e.message : String(e)
        log('bot:', why)
        // Only until the first answer: "npm run status" tells it to whoever sets the bot up.
        if (!this.username) this.store.health?.fail('telegram', why)
        await new Promise((r) => setTimeout(r, wait * 1000))
      }
    }
  }
  stop() { this.stopped = true }

  async remind(): Promise<void> {
    for (const r of this.store.dueReminders()) {
      // Marked first: a crash in between costs one reminder instead of sending two.
      this.store.markReminded(r.user.id, r.day)
      const t = dict(r.user.lang).bot
      // Once a week a look back takes the place of the reminder.
      const week = new Date(`${r.day}T00:00:00Z`).getUTCDay() === 0 ? this.store.weekOf(r.user.id) : null
      if (week) { await this.say(r.user.id, r.user.lang, t.week(week.lessons, week.grown, week.hardest), 'dog', 'happy', 'go'); continue }
      const { who, text } = reminderText(r.user.lang, r.kind, r.streak, r.xpLeft, `${r.user.id}:${r.day}`)
      const q = this.store.quizWord(r.user.id)
      const full = q ? `${text}\n\n${t.words.quiz[who](q.term)}` : text
      await this.say(r.user.id, r.user.lang, full, who, r.kind === 'remindStreak' ? 'worry' : 'cheer', 'go', q ? { kind: 'quiz', word: q.word, term: q.term, options: q.options, correct: q.correct, text, who } : undefined)
    }
  }
}

const quizOf = (c: Card | null) => (c?.kind === 'quiz' ? c : undefined)

/** Walks through all lines of all characters, so that none returns until the others were used. */
export function reminderText(lang: Lang, kind: 'remindStreak' | 'remindGoal' | 'remindStart' | 'remindAway', streak: number, xpLeft: number, seed: string): { who: Who; text: string } {
  const [user, day] = seed.split(':') as [string, string]
  const pool = speakers(lang, kind).flatMap((who) => linesFor(lang, who, kind).map((text) => ({ who, text })))
  const n = Math.round(Date.parse(day + 'T00:00:00Z') / 86_400_000) + (Number(user) % 97)
  // A step that shares no factor with the pool size visits every line once per cycle.
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  let step = 5
  while (gcd(step, pool.length) !== 1) step++
  const pick = pool[(n * step) % pool.length]!
  // The hedgehog writes everything small, German nouns included.
  return { who: pick.who, text: fill(pick.text, { days: pick.who === 'hedgehog' ? dict(lang).days(streak).toLowerCase() : dict(lang).days(streak), n: xpLeft }) }
}
