// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Lookup, Phrase } from '../shared/api.ts'
import { conceptRow } from '../shared/fallback.ts'
import { UI_LANGS } from '../shared/i18n/index.ts'
import { getLanguage } from '../shared/languages.ts'
import { shareOf } from '../shared/list.ts'
import { NEEDS_READING, transliterate } from '../shared/reading.ts'
import { ARABIC_MARKS, foldAccents, normalize } from '../shared/text.ts'
import { isDoubtful, isPlain, isWritten, smallFirst, writtenIn, type Written } from './capitals.ts'
import { log } from './config.ts'
import type { Db } from './db.ts'
import type { Dictionary, Sense } from './dictionary.ts'
import { Fit } from './fit.ts'
import type { Lexicon } from './lexicon.ts'
import { list as rows, readAnswer, text as str } from './outside.ts'
import type { Phrases } from './phrases.ts'

// Everything the app can find out about a word that is being added: translations, a misspelling,
// the article, the reading, example sentences. The services are free, need no key and may fail at
// any time; the user can always type a translation instead.

const mt = (code: string) => getLanguage(code).mt ?? code

/** Counts answers and failures, for "npm run status". */
export interface Health { ok(service: string): void; fail(service: string, why: string): void }
const silent: Health = { ok: () => undefined, fail: () => undefined }

interface Google { main: string | null; dict: string[]; reading: string | null; spelling: string | null; written: Written }
interface Memory { segment: string; translation: string; match: number; quality: number }

/** "ходил/а — ездил/а" and the like are notes of a translator, not translations. */
const isNote = (t: string) => /[/()[\]{}@#|=]|\s[-–—]\s|\d{2,}/.test(t)

/** `failed`: nothing was found, and a service that might have known did not answer. `unsure`: only one weak source says so. */
export interface Translations { list: string[]; reading: string | null; spelling: string | null; failed: boolean; unsure?: boolean; /** How the service writes the word itself; only where it may matter. */ written?: Written }

/** Languages written with the same characters. */
const SHARED = ['ja', 'zh']

export class Finder {
  private db: Db
  private lexicon: Lexicon | null
  readonly dictionary: Dictionary | null
  private phrases: Phrases | null
  private fetcher: typeof fetch
  private health: Health
  /** Between a failed request and its repetition. */
  pause = 300
  /** Requests under way: whoever asks the same meanwhile gets the same answer. */
  private underway = new Map<string, Promise<unknown>>()

  constructor(db: Db, parts: { lexicon?: Lexicon | null; dictionary?: Dictionary | null; phrases?: Phrases | null; fetcher?: typeof fetch; health?: Health } = {}) {
    this.db = db
    this.lexicon = parts.lexicon ?? null
    this.dictionary = parts.dictionary ?? null
    this.phrases = parts.phrases ?? null
    this.fetcher = parts.fetcher ?? fetch
    this.health = parts.health ?? silent
  }

  /** A single lost request must not decide which translation a word gets, so it is sent once more. */
  private async get(service: string, url: string): Promise<unknown> {
    for (let tries = 0; ; tries++) {
      let status = 0
      try {
        const res = await this.fetcher(url, { signal: AbortSignal.timeout(tries ? 3000 : 4000), headers: { 'user-agent': 'Mozilla/5.0' } })
        status = res.status
        if (!res.ok) throw new Error(`status ${res.status}`)
        const data = await readAnswer(res)
        this.health.ok(service)
        return data
      } catch (e) {
        // "Too many requests" does not get better by asking again at once.
        if (!tries && status !== 429) { await new Promise((r) => setTimeout(r, this.pause)); continue }
        const why = e instanceof Error ? e.message : String(e)
        this.health.fail(service, why)
        log('lookup', service, why)
        throw e
      }
    }
  }
  private async cached<T>(key: string, make: () => Promise<{ value: T; keep: boolean }>): Promise<T> {
    const hit = this.db.prepare('SELECT value FROM suggestions WHERE key = ?').get(key) as { value: string } | undefined
    if (hit) return JSON.parse(hit.value) as T
    const { value, keep } = await make()
    // Partial answers are not kept, so that a better one can arrive later.
    if (keep) this.db.prepare('INSERT OR REPLACE INTO suggestions (key, value, at) VALUES (?, ?, ?)').run(key, JSON.stringify(value), Date.now())
    return value
  }

  private async google(q: string, from: string, to: string): Promise<Google> {
    const p = new URLSearchParams([['client', 'dict-chrome-ex'], ['sl', mt(from)], ['tl', mt(to)], ['dt', 't'], ['dt', 'bd'], ['dt', 'rm'], ['dt', 'qca'], ['dj', '1'], ['q', q]])
    const url = `https://clients5.google.com/translate_a/single?${p}`
    const asked = this.underway.get(url) ?? this.get('google', url).finally(() => this.underway.delete(url))
    this.underway.set(url, asked)
    const r = (await asked) as { sentences?: unknown; spell?: { spell_res?: unknown }; dict?: unknown } | null
    const dict = rows(r?.dict)
    const sentences = rows(r?.sentences)
    // Arabic verbs are taught in the present, "يكتب"; the service lists them in the past, as dictionaries do.
    const taught = (w: string, pos: unknown) => (to === 'ar' && pos === 'verb' ? w.replace(/^\S+/, (v) => this.dictionary?.present?.(v) ?? v) : w)
    const entries = dict.flatMap((d) => rows(d.entry).map((e) => ({ word: taught(str(e.word), d.pos), score: Number(e.score) || 0 }))).filter((e) => e.word && (e.score > 0.0003 || dict.length === 1))
    const short = (s: string) => (s.length <= 200 && s) || null
    return {
      main: sentences.map((s) => str(s.trans)).join('').trim() || null,
      dict: entries.sort((a, b) => b.score - a.score).map((e) => e.word),
      reading: short(sentences.map((s) => str(s.src_translit)).join('').trim()),
      spelling: short(str(r?.spell?.spell_res)),
      written: writtenIn(r?.dict, q, from),
    }
  }
  private async myMemory(q: string, from: string, to: string): Promise<{ sure: string[]; rest: string[] }> {
    const p = new URLSearchParams({ q, langpair: `${mt(from)}|${mt(to)}` })
    const r = (await this.get('mymemory', `https://api.mymemory.translated.net/get?${p}`)) as { responseStatus?: unknown; responseData?: { translatedText?: unknown }; matches?: unknown } | null
    if (Number(r?.responseStatus) !== 200) throw new Error(`status ${String(r?.responseStatus).slice(0, 20)}`)
    const want = normalize(q, from)
    // Community entries are noisy: only exact hits count, and unreviewed ones are a last resort.
    const hits = rows(r?.matches).map((m): Memory => ({ segment: str(m.segment), translation: str(m.translation), match: Number(m.match), quality: Number(m.quality) })).filter((m) => m.translation && normalize(m.segment, from) === want && m.match >= 0.95)
    return {
      sure: hits.filter((m) => m.quality >= 70).map((m) => m.translation),
      rest: [...hits.map((m) => m.translation), str(r?.responseData?.translatedText)].filter(Boolean),
    }
  }

  /** `same`: a translation spelled like the word itself is a real one. `names`: written with a capital in the dictionary as well. */
  private clean(t: string, q: string, from: string, to: string, same = false, names: string[] = [], verb = false): string | null {
    t = t.replace(/<[^>]*>/g, '').replace(/^[\s\p{Pd}"«»“”.…¡]+|[\s"«»“”.…!！]+$/gu, '').replace(/\s+/g, ' ').trim()
    // Asked about "der Hund", the services like to answer "the dog".
    if (to === 'en') t = t.replace(/^(?:the|an?)\s+(?=\S)/i, '')
    else if (this.withArticle(q, from)) { const bare = this.withArticle(t, to); if (bare) t = bare }
    // Adjectives come as "便宜的"; a dictionary says "便宜".
    if (to === 'zh') { t = (this.dictionary?.simplified?.(t) ?? t).replace(/^(\p{Script=Han}{2,4})的$/u, '$1'); if (/^.的$/u.test(t) && this.dictionary?.pairs && !this.dictionary.read(t, 'zh')) t = t.slice(0, -1) }
    if (to === 'de' && (verb ? /^\p{Lu}\p{Ll}+n$/u.test(t) && !this.kinds(t).every((k) => /^substantiv/i.test(k)) : this.writtenSmall(t))) t = t.charAt(0).toLowerCase() + t.slice(1)
    // Vowel signs are for children and poems; nobody types them.
    if (to === 'ar') t = t.replace(ARABIC_MARKS, '').replace(/ الى(?=\s|$)/g, ' إلى')
    const { script } = getLanguage(to)
    // An answer in other letters is the question itself, or a name of something.
    if (script !== 'latin' && shareOf(t, script) === 0) return null
    if (!t || t.length > Math.max(40, q.length * 3) || isNote(t) || (/[,;、，؛،；]/.test(t) && !/[,;、，؛،；]/.test(q))) return null
    const lower = q.charAt(0) === q.charAt(0).toLowerCase() || from === 'de'
    if (lower && to !== 'de' && t !== t.toUpperCase() && !names.includes(t)) t = t.charAt(0).toLowerCase() + t.slice(1)
    const n = normalize(t, to)
    return !n || (n === normalize(q, from) && from !== to && !same) ? null : t
  }

  /** "Tun" at the head of an answer is the verb "tun", as long as no dictionary knows a noun. */
  private writtenSmall(t: string): boolean {
    if (!/^\p{Lu}\p{Ll}+$/u.test(t)) return false
    const kinds = this.kinds(t)
    // "Vielleicht" is an adverb, although the dictionary knows "das Vielleicht" as well.
    return kinds.length > 0 && (kinds.every((k) => /^(?:verb|adjekt|adverb|konjunktion|pr[äa]position)/i.test(k)) || /^(?:adverb|konjunktion|pr[äa]position)/i.test(kinds[0]!))
  }
  /** The parts of speech a German word can be. */
  private kinds(t: string): string[] { return UI_LANGS.flatMap((l) => (l as string) === 'de' ? [] : this.dictionary?.senses(t, 'de', l).map((s) => s.pos) ?? []) }
  /** "der Hund" without its article, or null when there is none. */
  private withArticle(t: string, lang: string): string | null {
    const { articles = [], elided = [] } = getLanguage(lang)
    const m = /^(\p{L}+)(\s+|['’])(\S.*)$/u.exec(t)
    return m && (/\s/.test(m[2]!) ? articles : elided).includes(m[1]!.toLowerCase()) ? m[3]! : null
  }
  /** "излучению" is never what a dictionary would say; "очки" is. */
  private isBaseForm(t: string, to: string): boolean {
    const n = normalize(t, to)
    return n.includes(' ') || !this.lexicon?.isWord(n, to) || this.lexicon.lemmas(n, to).includes(n)
  }

  /**
   * Translations, the likeliest first. The first one may stand on its own; any other has to be
   * confirmed by a second source, because each of them alone is wrong too often.
   */
  async translations(text: string, from: string, to: string): Promise<Translations> {
    const q = text.replace(/\s+/g, ' ').trim().slice(0, 120)
    if (!q) return { list: [], reading: null, spelling: null, failed: false }
    await this.lexicon?.prepare(from, to)
    // The spelling is kept with the translation, or alone when the translation is not kept.
    const matters = from === 'de' || isDoubtful(q, from) || isPlain(q)
    // Case matters: "Arm" and "arm" are two words in German, and whoever asks first must not decide for both.
    // Answers kept from before are asked again where the rules have changed since.
    const strict = !['ru', 'en'].includes(to)
    return this.cached(this.cacheKey(q, from, to), async () => {
      const row = conceptRow(from).findIndex((t) => normalize(t, from) === normalize(q, from))
      const bundled = row >= 0 ? [conceptRow(to)[row]].filter((x): x is string => !!x) : []
      const senses = this.senses(q, from, to)
      const [g, m] = await Promise.allSettled([this.google(q, from, to), this.myMemory(q, from, to)] as const)
      const google: Google = g.status === 'fulfilled' ? g.value : { main: null, dict: [], reading: null, spelling: null, written: { dict: false, forms: [] } }
      const written = matters && g.status === 'fulfilled' ? { written: google.written } : {}
      const memory = m.status === 'fulfilled' ? m.value : { sure: [], rest: [] }

      // "Hand" is "hand" in English. A service that knows nothing answers with the word as well, so
      // only a dictionary can vouch for it.
      const n0 = normalize(q, from)
      const same = [...spread(senses), ...google.dict, ...bundled].some((t) => normalize(t, to) === n0) || this.leadsBack(q, q, from, to)
        // 雨 and 春 are the same word in Chinese and Japanese.
        || (SHARED.includes(from) && SHARED.includes(to) && !!this.dictionary?.read(q, 'ja') && !!this.dictionary.read(q, 'zh'))

      // "Вена" has a capital in every meaning; "Луна" is only one way to write "луна".
      const own = senses.flatMap((s) => s.list)
      const names = own.filter((t) => t !== t.toLowerCase() && !own.includes(t.toLowerCase()))
      const votes = new Map<string, { text: string; from: Set<string>; weight: number }>()
      // "الشماتة", "الشماته" and "شماتة" are one answer, whichever way a source writes it.
      const keyOf = (t: string) => (to === 'ar' ? foldAccents(normalize(t, to)).replace(/^ال(?=.{3})/u, '') : normalize(t, to))
      const careful = (t: string) => (t.match(/[أإآةى]/gu) ?? []).length - (/^ال/u.test(t) ? 0.5 : 0)
      const vote = (source: string, list: string[], top: number) => list.forEach((raw, i) => {
        const t = this.clean(raw, q, from, to, same, names, /^verb/i.test(senses[0]?.pos ?? ''))
        if (!t) return
        const key = keyOf(t)
        const v = votes.get(key) ?? { text: t, from: new Set<string>(), weight: 0 }
        // "Pen" at the start of a message gives "Ручка"; a name is capitalised everywhere.
        if (t.includes('ё') || (to === 'de' && own.includes(t)) || names.includes(t) || (to !== 'de' && t === t.toLowerCase() && v.text.toLowerCase() === t && !names.includes(v.text))) v.text = t
        if (to === 'ar' && careful(t) > careful(v.text)) v.text = t
        if (!v.from.has(source)) v.weight += Math.max(0.2, top - i * 0.25)
        v.from.add(source)
        votes.set(key, v)
      })
      vote('google', google.main ? [google.main] : [], 2)
      vote('google-dictionary', google.dict, 2)
      vote('dictionary', spread(senses), 2)
      vote('memory', memory.sure, 1)
      vote('bundled', bundled, 3)
      vote('english', this.throughEnglish(q, from, to), 1.2)
      // "банка" does not lead back to "bank", "берег" does. The way back is a source of its own.
      for (const v of votes.values()) if (this.leadsBack(v.text, q, from, to)) { v.weight += 1; v.from.add('back') }
      // 難しい and むずかしい are one answer as well; the usual spelling collects the votes of both.
      if (to === 'ja') for (const [key, v] of votes) for (const [k, w] of votes) if (k !== key && this.dictionary?.read(w.text, 'ja') === v.text) { w.weight += v.weight; for (const x of v.from) w.from.add(x); votes.delete(key); break }
      // Where no dictionary knows the two languages, the service is asked the other way round.
      // So are its Arabic words, single ones only: "butterfly" is no "person in pursuit of pleasure".
      if (google.dict.length && (this.unheard(from, to) || (to === 'ar' && strict))) {
        const list = google.dict.slice(0, 4).filter((t) => to !== 'ar' || !/\s/.test(t.trim()) || /\s/.test(q))
        const ways = await Promise.allSettled(list.map((t) => this.google(t, to, from)))
        ways.forEach((w, i) => { const v = votes.get(keyOf(this.clean(list[i]!, q, from, to, same, names) ?? '')); if (v && w.status === 'fulfilled' && [w.value.main ?? '', ...w.value.dict].some((x) => normalize(x, from).replace(/^to /, '') === n0.replace(/^to /, ''))) { v.weight += 1; v.from.add('back') } })
      }
      // The service's first answer is mostly the commonest meaning. Alone it has to stand a test: does it lead back?
      const main = votes.get(keyOf(this.clean(google.main ?? '', q, from, to, same, names) ?? ''))
      if (strict && main?.from.size === 1 && await this.comesBack(main.text, q, from, to)) { main.weight += 1; main.from.add('back') }
      const base = normalize(q, from)
      const asked = !this.lexicon?.isWord(base, from) || this.lexicon.lemmas(base, from).includes(base)
      const all = [...votes.values()]
      const sure = all.filter((v) => v.from.size >= 2 && (!asked || this.isBaseForm(v.text, to))).sort((a, b) => b.weight - a.weight)
      // Google's sentence engine is the weakest of the sources: "Feierabend" is no "время выхода".
      const alone = [votes.get(keyOf(google.dict[0] ?? '')), votes.get(keyOf(spread(senses)[0] ?? '')), votes.get(keyOf(google.main ?? '')), ...all.filter((v) => v.from.has('memory'))].find((v) => v && (!asked || this.isBaseForm(v.text, to) || all.length === 1))
      // "банка" is confirmed by two sources because it is also a form of "банк". Two forms of one
      // word are never two meanings, so the weaker one goes.
      for (let i = sure.length - 1; i > 0; i--) if (sure.slice(0, i).some((v) => this.lexicon?.related(normalize(v.text, to), normalize(sure[i]!.text, to), to))) sure.splice(i, 1)
      let unsure = false
      if (strict && !sure.length && all.length) {
        const found = await this.witnesses((alone ?? all[0]!).text, q, from, to)
        const better = found.flatMap((t) => { const c = this.clean(t, q, from, to, same, names); return c ? [votes.get(keyOf(c)) ?? { text: c, from: new Set<string>(), weight: 0 }] : [] }).filter((v) => !asked || this.isBaseForm(v.text, to))
        if (better.length) sure.push(...better)
        // Nobody confirms it. A single word may still help if it is marked as a guess; a description of three words is mostly one of something else.
        else if (this.count((alone ?? all[0]!).text, to) > this.count(q, from) + 1) return { value: { list: [], reading: google.reading, spelling: google.spelling, failed: false, ...written }, keep: g.status === 'fulfilled' && m.status === 'fulfilled' }
        else unsure = true
      }
      const list = (sure.length ? sure : alone ? [alone] : all.slice(0, 1)).map((v) => v.text)
      // A description next to a word is mostly a rare thing of the same name: "red-billed worker" for "difficult".
      if (strict) for (let i = list.length - 1; i > 0; i--) if (this.count(list[i]!, to) > this.count(q, from) + 2) list.splice(i, 1)
      // "the dog" next to "dog" says nothing new.
      if (to === 'ar') for (let i = list.length - 1; i >= 0; i--) if (list[i]!.startsWith('ال') && list.includes(list[i]!.slice(2))) list.splice(i, 1)
      // 川 and かわ are one word. The way it is usually written is enough.
      if (to === 'ja') for (let i = list.length - 1; i >= 0; i--) if (list.some((t, k) => k !== i && this.dictionary?.read(t, 'ja') === list[i])) list.splice(i, 1)
      if (!list.length) for (const raw of memory.rest.slice(0, 2)) { const t = this.clean(raw, q, from, to); if (t) { list.push(t); break } }
      const broken = g.status === 'rejected' || m.status === 'rejected'
      const value: Translations = { failed: broken && !list.length, list: distinct(list, to).slice(0, 5), reading: google.reading, spelling: google.spelling && normalize(google.spelling, from) !== normalize(q, from) ? google.spelling : null, ...(unsure && list.length ? { unsure } : {}), ...written }
      const keep = list.length > 0 && !broken
      if (!keep && value.written) this.keepWritten(q, from, to, value.written)
      return { value, keep }
    })
  }

  private cacheKey(q: string, from: string, to: string): string { return `${!['ru', 'en'].includes(to) || from === 'ar' ? 'v5' : 'v4'}:${from}|${to}|${q}` }
  private keepWritten(q: string, from: string, to: string, w: Written): void {
    this.db.prepare('INSERT OR REPLACE INTO suggestions (key, value, at) VALUES (?, ?, ?)').run(`written:${from}|${to}|${q}`, JSON.stringify(w), Date.now())
  }
  /** How the service writes a word, as far as an earlier answer said so. */
  keptWritten(q: string, from: string, to: string): Written | null {
    for (const key of [this.cacheKey(q, from, to), `written:${from}|${to}|${q}`]) {
      const hit = this.db.prepare('SELECT value FROM suggestions WHERE key = ?').get(key) as { value: string } | undefined
      const kept = hit && JSON.parse(hit.value) as Translations | Written
      const w = kept && 'list' in kept ? kept.written : kept
      if (isWritten(w)) return w
    }
    return null
  }
  /** The same, but the service is asked once if need be and `may` allows it. Throws when it does not answer, and then nothing is kept. */
  private async asWritten(q: string, from: string, to: string, may: () => boolean): Promise<Written | null> {
    const kept = this.keptWritten(q, from, to)
    if (kept || !may()) return kept
    const w = (await this.google(q, from, to)).written
    this.keepWritten(q, from, to, w)
    return w
  }
  /** How a word is written that was typed with a capital, perhaps by accident. Null when `may` forbids to ask. */
  async written(word: string, from: string, to: string, may: () => boolean): Promise<Written | null> {
    const q = word.replace(/\s+/g, ' ').trim().slice(0, 120)
    // Asked about "Laufen", the service knows only the noun; asked about "laufen", it knows both.
    if (from === 'de') return this.asWritten(smallFirst(q, from), from, to, may)
    const w = await this.asWritten(q, from, to, may)
    // Between two languages other than English there is often no dictionary.
    return w && !w.dict && from !== 'en' && to !== 'en' ? this.asWritten(q, from, 'en', may) : w
  }

  private count(text: string, lang: string): number { return new Fit(this.lexicon, this.dictionary).words(text, lang).length || 1 }
  /** The same word, apart from articles, "to" and inflection. */
  private alike(x: string, y: string, lang: string): boolean {
    const bare = (t: string) => { const n = normalize(this.withArticle(t.trim(), lang) ?? t, lang); return lang === 'en' ? n.replace(/^to /, '') : lang === 'ar' ? foldAccents(n).replace(/^ال(?=.{3})/u, '') : n }
    const [a, b] = [bare(x), bare(y)]
    return !!a && (a === b || !!this.lexicon?.related(a, b, lang) || (lang === 'ja' && this.dictionary?.read(x.trim(), 'ja') === y.trim()))
  }
  /** What the service says, without an answer when it does not answer. */
  private async ask(text: string, from: string, to: string): Promise<string[]> {
    const r = await this.google(text, from, to).catch(() => null)
    return r ? [r.main ?? '', ...r.dict.slice(0, 6)].filter(Boolean) : []
  }
  private async comesBack(t: string, q: string, from: string, to: string): Promise<boolean> { return (await this.ask(t, to, from)).some((x) => this.alike(x, q, from)) }
  /**
   * Looks for somebody who confirms the only translation there is. Between rare pairs the service
   * goes through English without saying so, and that is where it goes wrong: "Feierabend" became
   * "quitting time" and then "time to give up smoking". So the way is gone on foot, with the
   * dictionaries as company. An English word with many meanings, such as "miss", proves nothing.
   */
  private async witnesses(t: string, q: string, from: string, to: string): Promise<string[]> {
    if (from === 'en') return []
    const own = distinct(this.senses(q, from, 'en').slice(0, 3).map((s) => s.list[0] ?? '').filter(Boolean), 'en')
    const en = own.length ? own : (await this.ask(q, from, 'en')).slice(0, 1)
    const ways = await Promise.all(en.map(async (e) => {
      const senses = this.senses(e, 'en', to).filter((s) => s.pos !== 'name')
      const [main = '', ...dict] = await this.ask(e, 'en', to)
      return { main, list: [...senses.flatMap((s) => s.list.slice(0, 2)), ...dict], plain: senses.length <= 2 }
    }))
    const out: string[] = []
    const add = (x: string | undefined) => { if (x && !out.some((y) => this.alike(x, y, to))) out.push(x) }
    for (const w of ways) if (w.plain || ways.filter((y) => y.list.some((x) => this.alike(x, t, to))).length > 1) add(w.list.find((x) => this.alike(x, t, to)))
    // A meaning from the dictionary, translated alike by two others, is worth more than the guess.
    if (own.length) for (const w of ways) if (w.plain && w.main) add(w.list.find((x) => this.alike(x, w.main, to)))
    return out.slice(0, 3)
  }

  /** No offline dictionary in either direction. Pairs with Russian and into English are judged the way they always were. */
  private unheard(from: string, to: string): boolean {
    return to !== 'en' && from !== 'ru' && to !== 'ru' && !!this.dictionary?.pairs && !this.dictionary.pairs.has(`${from}|${to}`) && !this.dictionary.pairs.has(`${to}|${from}`)
  }
  /**
   * "traurig" is "sad", and "sad" is "triste": a witness for pairs of languages that are seldom
   * described directly. Russian and English have better ones.
   */
  private throughEnglish(q: string, from: string, to: string): string[] {
    if ([from, to].some((l) => l === 'en' || l === 'ru')) return []
    return distinct(this.senses(q, from, 'en').slice(0, 3).flatMap((s) => {
      const senses = s.list[0] ? this.senses(s.list[0], 'en', to).filter((x) => x.pos !== 'name') : []
      // "echar de menos" is "miss", and "miss" is a young lady and a lost train as well: such a word leads anywhere.
      return senses.length > 3 ? [] : senses.flatMap((x) => x.list.slice(0, 2))
    }), to).slice(0, 6)
  }
  private leadsBack(t: string, q: string, from: string, to: string): boolean {
    const want = normalize(q, from)
    return (this.dictionary?.senses(t, to, from) ?? []).some((s) => s.list.some((x) => normalize(x, from) === want))
  }

  private senses(q: string, from: string, to: string): Sense[] {
    // "sich erinnern", "se souvenir": the entry stands under the verb itself.
    if (from === 'de') q = q.replace(/^sich\s+(?=\S)/, '')
    if (from === 'fr') q = q.replace(/^(?:se\s+|s['’])(?=\S)/, '')
    const own = this.dictionary?.senses(q, from, to) ?? []
    const bare = own.length ? null : this.withArticle(q, from)
    return bare ? this.dictionary?.senses(bare, from, to) ?? [] : own
  }

  /** A likely correction of a word no list knows, or null. */
  spelling(text: string, lang: string): string | null { return this.lexicon?.correct(text, lang) ?? null }

  reading(term: string, lang: string, guess: string | null): string | null {
    if (!NEEDS_READING.includes(lang)) return null
    const own = this.dictionary?.read(term, lang) ?? transliterate(term, lang)
    if (own) return own
    // Hebrew without vowel points cannot be spelled out by a machine: "shlum" helps nobody.
    if (lang === 'he' || lang === 'ja' || !guess) return null
    return /^[\p{Script=Latin}\p{M}\s'’ʼ‘ʻʿʾ-]+$/u.test(guess) && normalize(guess, 'en') !== normalize(term, lang) ? guess.toLowerCase() : null
  }

  async lookup(text: string, from: string, to: string): Promise<Omit<Lookup, 'existing'>> {
    await this.lexicon?.prepare(from, to)
    // A word of one's own language is the question "how do you say it?".
    if (text.trim() && new Fit(this.lexicon, this.dictionary).own(text, from, to)) {
      const r = await this.translations(text, to, from)
      return { suggestions: [], spelling: null, reading: null, own: r.list, failed: r.failed, ...(r.unsure ? { unsure: true } : {}) }
    }
    const r = await this.translations(text, from, to)
    // "朋友" is written with characters that Japanese has as well, and only Chinese people know it.
    if (!r.list.length && SHARED.includes(from) && SHARED.includes(to)) {
      const own = await this.translations(text, to, from)
      if (own.list.length) return { suggestions: [], spelling: null, reading: null, own: own.list, failed: false, ...(own.unsure ? { unsure: true } : {}) }
    }
    const spelling = this.spelling(text, from) ?? (this.lexicon?.has(from) ? null : r.spelling)
    return { suggestions: r.list, spelling, reading: this.reading(text.trim(), from, r.reading), own: null, failed: r.failed, ...(r.unsure ? { unsure: true } : {}) }
  }

  /** Everyday expressions with a given number of words, for wrong options next to a phrase. */
  expressions(lang: string, words: number): string[] {
    // The dictionary has no capital letters, and in German that would give the answer away.
    if (!this.dictionary || !this.lexicon || lang === 'de') return []
    const out: string[] = []
    for (let tries = 0; tries < 6 && out.length < 4; tries++) {
      const start = this.lexicon.anyWord(lang, Math.random())
      if (!start) break
      const list = this.dictionary.expressions(lang, lang === 'en' ? 'ru' : 'en', start).filter((x) => x.split(' ').length === words && x.split(' ').every((w) => this.lexicon!.rank(w, lang) < 4000))
      const pick = list[Math.floor(Math.random() * list.length)]
      if (pick && !out.includes(pick)) out.push(pick)
    }
    return out
  }

  // ---------------------------------------------------------------- things that take longer

  /** "Schmetterling" gives "der Schmetterling"; null when the word is no noun or nobody is sure. */
  async article(term: string, lang: string): Promise<string | null> {
    const { articles = [], genderedArticles } = getLanguage(lang)
    const word = term.trim()
    if (!genderedArticles || !word || /[\s\d]/.test(word) || word.length < 2) return null
    const noun = /^(noun|substantiv|nombre|sustantivo|nom|sostantivo|substantivo|rzeczownik|zelfstandig|ουσιαστικό|nomen)/i
    const senses = this.dictionary?.senses(word, lang, 'en') ?? []
    if (senses.length && !noun.test(senses[0]!.pos)) return null
    return this.cached(`article2:${lang}|${word.toLowerCase()}`, async () => {
      const en = senses[0]?.list[0] ?? (await this.google(word, lang, 'en')).main
      // Nor does a word that comes back as it went exist for the service: "qqzzxv" is no noun.
      if (!en || /^to /.test(en) || (!senses.length && normalize(en, 'en') === normalize(word, lang))) return { value: null, keep: true }
      // Scandinavian nouns carry "the" as an ending, so the other article is asked for.
      const ask = `${['sv', 'no', 'da'].includes(lang) ? (/^[aeiou]/i.test(en) ? 'an' : 'a') : 'the'} ${en}`
      const got = (await this.google(ask, 'en', lang)).main ?? ''
      const i = got.search(/[\s'’]/)
      const same = i > 0 && articles.includes(normalize(got.slice(0, i), lang)) && normalize(got.slice(i + 1), lang) === normalize(word, lang)
      return { value: same ? got.charAt(0).toLowerCase() + got.slice(1) : null, keep: true }
    }).catch(() => null)
  }

  /** Gets everything ready for a language that is about to be needed. */
  prepare(...langs: string[]): void { void this.lexicon?.prepare(...langs); this.phrases?.prepare(...langs) }

  async examples(term: string, from: string, to: string, translations?: string[], count = 3): Promise<Phrase[]> {
    if (!this.phrases || !term.trim()) return []
    const own = translations ?? (await this.translations(term, from, to)).list
    // Rarer meanings are worth an example too, even when they are not suggested as translations.
    const more = translations ? [] : spread(this.senses(term, from, to)).map((t) => this.clean(t, term, from, to)).filter((t): t is string => !!t && this.isBaseForm(t, to))
    try { return await this.phrases.search(term, from, to, distinct([...own, ...more], to), count) } catch (e) {
      this.health.fail('tatoeba', e instanceof Error ? e.message : String(e))
      return []
    }
  }
}

/** The main translation of every meaning first, then the second ones. */
const spread = (senses: Sense[]): string[] => {
  const seen = new Set<string>()
  const out: string[] = []
  for (let i = 0; i < 3; i++) for (const s of senses) { const t = s.list[i]; if (t && !seen.has(t)) { seen.add(t); out.push(t) } }
  return out
}
function distinct(list: string[], lang: string): string[] {
  const seen = new Set<string>()
  return list.filter((t) => { const n = normalize(t, lang); if (seen.has(n)) return false; seen.add(n); return true })
}
