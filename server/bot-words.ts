// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { dict, languageName, type Lang } from '../shared/i18n/index.ts'
import { getLanguage } from '../shared/languages.ts'
import { CONTRACTIONS } from '../shared/english.ts'
import { parseWordList, shareOf, type ParsedLine } from '../shared/list.ts'
import '../shared/locales/index.ts'
import { repairLetters } from '../shared/lookalikes.ts'
import { joinWords, normalize, splitTranslations } from '../shared/text.ts'
import type { Who } from '../shared/types.ts'
import { END } from './capitals.ts'
import { TIE, UNKNOWN } from './fit.ts'
import type { CourseRow, Store, UserRow } from './store.ts'

// Words that arrive as chat messages: "awkward", "awkward - неловкий", a whole list, a forwarded
// sentence. The answer is a card with buttons; what a button needs to know is kept with the card,
// because Telegram allows only 64 bytes in the button itself.

export interface Button { text: string; data: string }
export interface Reply { text: string; buttons: Button[][]; card: Card | null; /** Adds the button that opens the app. */ open?: boolean }
/** `word` is a card about one word, `list` about several, `pick` offers the words of a sentence. */
export type Card =
  | WordCard
  | { kind: 'list'; course: number; batch: number }
  /** One due word under a reminder. `text` is the reminder, `who` has sent it and comments on the answer. Older cards do not know who. */
  | { kind: 'quiz'; word: number; term: string; options: string[]; correct: number; text: string; who?: Who }
  | { kind: 'friend'; start: string }
  | { kind: 'shared'; start: string }
  | ({ kind: 'pick'; course: number } & Source)
/** `own`: the word of the learner's language it was asked with; then `options` are words to learn. `typed`: what was written before the correction; `raw`: before its capital was dropped. */
interface WordCard { kind: 'word'; id: number; course: number; created: boolean; options: string[]; own?: string; typed?: string; raw?: string; from?: Source }

/** Where a word was picked from, so that another one of the same sentence can follow. */
interface Source {
  text: string
  /** As they stand in the sentence, and what is added for each: "waited", "wait". Older cards have only the first. */
  words: string[]; terms?: string[]
  /** Already taken. */
  ids: Record<string, number>
  /** The sentence is in the learner's own language. */
  own?: boolean
}
interface Addition { term: string; translations?: string[]; example?: string; reading?: string; own?: boolean; from?: Source; /** Nothing is corrected. */ exact?: boolean; /** A capital it has is known to be right. */ cased?: boolean }
interface Pair { term: string; translations: string[]; example: string; reading: string; score: number }

/** More buttons than this are no tidy keyboard. */
const MAX_WORDS = 10
/** What stands in front of a word that does not begin a sentence. */
const INSIDE = /[\p{L}\p{N},;:]\s*$/u

/** Text of somebody else: an address or a @name in it must not become something to tap on. */
const harmless = (s: string) => s.replace(/[\u202A-\u202E\u2066-\u2069]/g, '').replace(/(?<=[\p{L}\p{N}])\.(?=[\p{L}\p{N}])|:(?=\/\/)|@(?=\w)|(?<!\S)\/(?=\w)/gu, '$&\u2060')

export class ChatWords {
  private store: Store
  constructor(store: Store) { this.store = store }

  private name(code: string, lang: Lang) { return languageName(code, lang) }
  private t(u: UserRow) { return dict(u.lang).bot.words }
  /** The open course first. */
  private courses(u: UserRow): CourseRow[] {
    const all = this.store.courseRows(u.id)
    return [...all.filter((c) => c.id === u.course_id), ...all.filter((c) => c.id !== u.course_id)]
  }

  // ---------------------------------------------------------------- what kind of message is it

  /** The course and the side of it a text belongs to. The open course decides only a real tie. */
  private sideOf(courses: CourseRow[], text: string): { course: CourseRow; own: boolean } {
    const fit = this.store.fit
    const sides = courses.flatMap((course) => [{ course, own: false, lang: course.lang }, { course, own: true, lang: course.base }])
    const scored = sides.map((s) => ({ ...s, score: fit.of(text, s.lang) }))
    const max = Math.max(...scored.map((s) => s.score))
    if (max > UNKNOWN) {
      const best = scored.find((s) => s.score >= max - TIE)!
      // Within one course both sides may fit: then the language being learned is meant.
      return best.own && !scored.some((s) => s.course === best.course && !s.own && s.score >= max - TIE) && !fit.own(text, best.course.lang, best.course.base) && scored.some((s) => s.course === best.course && !s.own && s.score > 0) ? { course: best.course, own: false } : best
    }
    // Nobody knows the word. Perhaps it is misspelled in one of the languages.
    const letters = sides.filter((s) => shareOf(text, getLanguage(s.lang).script) >= 0.5)
    const slip = fit.single(text, courses[0]!.lang) ? letters.find((s) => this.corrected(text, s.lang)) : undefined
    return slip ?? letters.find((s) => !s.own) ?? letters[0] ?? { course: courses[0]!, own: false }
  }
  /** Phones capitalise the first word of a message, so a capital does not mean a name here. */
  private corrected(word: string, lang: string): string | null {
    // "l'eau" and "j'aime" are no misspellings.
    const rest = /^\p{L}+['’](\p{L}{2,})$/u.exec(word)?.[1]
    if (rest && this.store.lexicon?.isWord(rest, lang)) return null
    return this.store.lexicon?.correct(lang === 'de' ? word : word.charAt(0).toLowerCase() + word.slice(1), lang) ?? null
  }

  /** The line as a pair of this course, when its two sides are in the two languages of it. */
  private pair(row: ParsedLine, c: CourseRow): Pair | null {
    if (!row.translations.length) return null
    const fit = this.store.fit
    const tr = joinWords(row.translations, c.base)
    const [a, b] = [getLanguage(c.lang).script, getLanguage(c.base).script]
    const asIs = { term: tidy(row.term, false), translations: row.translations, example: row.example, reading: row.reading }
    if (a !== b) return shareOf(row.term, a) >= 0.5 && shareOf(tr, b) >= 0.5 ? { ...asIs, score: 1 + fit.of(row.term, c.lang) } : null
    const [tl, tb, rl, rb] = [fit.of(row.term, c.lang), fit.of(row.term, c.base), fit.of(tr, c.lang), fit.of(tr, c.base)]
    // "Yes, please" has a comma as well: a weak sign needs two sides that clearly differ.
    const clear = row.by !== 'comma' && row.by !== 'loose'
    const fits = (here: number, there: number, other: number, otherThere: number) => here >= there - TIE && other >= otherThere - TIE && (clear || (here > 0 && other > 0 && here - there + other - otherThere > 0.4))
    if (fits(tl, tb, rb, rl)) return { ...asIs, score: tl + rb }
    if (fits(tb, tl, rl, rb) && tb > 0 && rl > 0) return { ...asIs, term: tr, translations: splitTranslations(row.term), score: tb + rl }
    return null
  }

  async receive(u: UserRow, raw: string): Promise<Reply> {
    const t = this.t(u)
    const courses = this.courses(u)
    if (!courses.length) return { text: t.noCourse, buttons: [], card: null }
    await this.store.lexicon?.prepare(...courses.flatMap((c) => [c.lang, c.base]))
    const text = raw.trim().slice(0, 8000).replace(/https?:\/\/\S+/g, ' ').trim()
    const langs = [...new Set(courses.flatMap((c) => [c.lang, c.base]))]
    const lines = text.split(/\r?\n/).filter((x) => /[\p{L}\p{N}]/u.test(x)).map((x) => repairLetters(x, ...langs))
    if (!lines.length) return { text: t.nothing, buttons: [], card: null }
    return lines.length > 1 ? this.several(u, courses, lines) : this.one(u, courses, lines[0]!.trim())
  }

  private async one(u: UserRow, courses: CourseRow[], text: string, from?: Source): Promise<Reply> {
    const t = this.t(u)
    // A sentence in the own language is no example of the word.
    const example = from && !from.own ? from.text : ''
    const pairs = courses.flatMap((c) => {
      const row = parseWordList(text, c)[0]
      const p = row && this.pair(row, c)
      return p ? [{ ...p, course: c, row }] : []
    })
    if (pairs.length) {
      const max = Math.max(...pairs.map((p) => p.score))
      const { course, row, score: _, ...p } = pairs.find((x) => x.score >= max - TIE)!
      // "How do you say awkward" without a dash: a question about a word and not its translation.
      const asked = row.by === 'script' && text.startsWith(row.translations[0]!.slice(0, 3)) && row.translations.join(' ').split(/\s+/).length > 1
      return this.add(u, course, asked ? { term: p.term.replace(/[?!.]+$/, ''), example, from } : { ...p, example: p.example || example, from })
    }
    const bare = parseWordList(text, courses[0])[0]
    // The number or the bullet in front of a line is not part of it, and neither is [ˈɔːkwəd].
    const line = bare && !bare.translations.length ? bare.term : text
    const { course, own } = this.sideOf(courses, line)
    const lang = own ? course.base : course.lang
    if (!this.store.fit.words(line, lang).length) return { text: t.nothing, buttons: [], card: null }
    if (from || this.store.fit.single(line, lang) || this.store.fit.expression(line, lang)) return this.add(u, course, { term: line, reading: bare?.reading, own, from, example: own ? '' : example })
    return this.offer(u, course, text.replace(/\s+/g, ' ').slice(0, 280), own)
  }

  /** Several lines: a list, unless they turn out to be sentences. */
  private async several(u: UserRow, courses: CourseRow[], lines: string[]): Promise<Reply> {
    const t = this.t(u)
    const fit = this.store.fit
    const read = courses.map((c) => {
      const rows = parseWordList(lines.join('\n'), c).slice(0, 200)
      const split = rows.filter((r) => r.translations.length)
      const same = split.length >= 2 && split.length >= rows.length * 0.8 && split.every((r) => r.by === split[0]!.by) && split.every((r) => short(r.term) && r.translations.every(short))
      let score = 0
      const words: { term: string; translations: string[]; example: string; reading: string }[] = []
      const sentences: string[] = []
      for (const r of rows) {
        const p = this.pair(r, c)
        const bare = !r.translations.length
        if (p) { score += p.score / 2; words.push(p) }
        // Every line has the same form, so it is a list whatever the languages are.
        else if (!bare && same) words.push({ term: r.term, translations: r.translations, example: r.example, reading: r.reading })
        else {
          const line = bare ? r.term : lines[r.line]!.replace(/^\s*(?:[-*•·–—]\s+|・\s*|\p{Nd}{1,3}(?:[.)]\s+|[、．]\s*))/u, '').trim()
          const own = fit.own(line, c.lang, c.base)
          const lang = own ? c.base : c.lang
          score += own ? fit.of(line, lang) * 0.9 : fit.of(line, lang)
          if (bare && (fit.single(line, lang) || fit.expression(line, lang))) words.push({ term: tidy(line, true), translations: [], example: '', reading: r.reading })
          else sentences.push(line)
        }
      }
      return { c, words, sentences, score: score / Math.max(1, rows.length) }
    })
    const max = Math.max(...read.map((r) => r.score))
    const { c, words, sentences } = read.find((r) => r.score >= max - TIE / 2)!
    if (!words.length) {
      // One sentence that was broken into lines on its way here.
      const whole = lines.join(' ').replace(/\s+/g, ' ').trim()
      if (whole.length <= 280 && !lines.slice(0, -1).some((x) => END.test(x.trim())) && !/^\p{Lu}/u.test(lines[1]!.trim())) return this.one(u, courses, whole)
      if (!sentences.length) return { text: t.nothing, buttons: [], card: null }
      return { text: t.sentences(quoted(sentences)), buttons: [], card: null }
    }
    const r = await this.store.addWords(u.id, c.id, words)
    const failed = r.failed.map((f) => f.term)
    const out = [r.added ? t.list(r.added, this.name(c.lang, u.lang)) : r.merged ? t.listKnown(r.merged) : t.listNone]
    if (r.added && r.merged) out.push(t.alsoKnown(r.merged))
    if (failed.length && (r.added || r.merged)) out.push(t.noTranslation(joinWords(failed.slice(0, 10), c.lang)))
    if (sentences.length) out.push(t.sentences(quoted(sentences)))
    return { text: out.join('\n\n'), buttons: r.added ? [[{ text: t.undoList, data: 'undo' }]] : [], card: r.added ? { kind: 'list', course: c.id, batch: r.batch } : null }
  }

  // ---------------------------------------------------------------- a sentence

  /** What is added for a word of a sentence: its dictionary form, without the capital of the first word unless it is a `name`. */
  private entryOf(word: string, first: boolean, lang: string, base: string, name = false): { show: string; term: string } {
    const { lexicon, finder, fit } = this.store
    const { elided } = getLanguage(lang)
    const cut = /^(\p{L}+)['’](.+)$/u.exec(word)
    if (cut && elided?.includes(cut[1]!.toLowerCase())) word = cut[2]!
    const capital = word !== word.toLowerCase()
    const low = first && capital && !name && !(lang === 'en' && /^I(?:['’]|$)/.test(word)) && fit.of(word, lang) > 0 ? word.toLowerCase() : word
    const n = normalize(word, lang)
    const senses = (w: string) => finder?.dictionary?.senses(w, lang, base) ?? []
    if (/['’]/.test(word)) {
      const stem = word.replace(/['’]s$/i, '')
      return stem !== word && lang === 'en' && !CONTRACTIONS[n] && lexicon?.isWord(stem, lang) ? this.entryOf(stem, first, lang, base) : { show: low, term: low }
    }
    const bases = lexicon?.lemmas(n, lang) ?? [n]
    // "left" has an entry of its own and is more than a form of "leave".
    const stem = bases.includes(n) || senses(n).length ? n : bases[0]!
    if (lang === 'de') {
      const pos = senses(stem)[0]?.pos
      const noun = capital && name || (pos ? /^(?:substantiv|noun|eigenname|nachname|vorname|toponym)/i.test(pos) : capital && !first)
      const term = noun && capital ? stem.charAt(0).toUpperCase() + stem.slice(1) : stem === n ? (capital && !first ? word : low.toLowerCase()) : stem
      return { show: noun && capital ? word : low, term: stem === n && noun && capital ? word : term }
    }
    // A capital in the middle of a sentence belongs to a name.
    if (capital && !first) return { show: word, term: word }
    return { show: low, term: stem === n ? low : stem }
  }

  /** A sentence: which of its words is worth learning? */
  private async offer(u: UserRow, c: CourseRow, text: string, own: boolean): Promise<Reply> {
    const [lang, other] = own ? [c.base, c.lang] : [c.lang, c.base]
    const { lexicon } = this.store
    const listed = !!lexicon?.has(lang)
    const seen = new Set<string>()
    let at = 0
    const words = this.store.fit.words(text, lang).map((w) => {
      const i = text.indexOf(w, at)
      at = i + w.length
      return { w, first: !INSIDE.test(text.slice(0, i)) }
    })
    // "Monday was cold": some words begin a sentence with a capital of their own.
    const begins = [...new Set(words.filter((x) => x.first && !/['’]/.test(x.w)).map((x) => x.w))].slice(0, 3)
    const names = new Set((await Promise.all(begins.map(async (w) => (await this.store.isName(u.id, w, lang, other)) ? [w] : []))).flat())
    const list = words.flatMap(({ w, first }) => {
      const e = this.entryOf(w, first, lang, other, names.has(w))
      const key = normalize(e.term, lang)
      if (!key || seen.has(key)) return []
      seen.add(key)
      // Without a word list the short ones are taken for the common ones.
      return [{ ...e, rank: listed ? lexicon!.rank(e.term, lang) : /^\p{Script=Hiragana}{1,3}$/u.test(w) ? 0 : w.length }]
    })
    while (list.length > MAX_WORDS) list.splice(list.reduce((best, x, i) => (x.rank < list[best]!.rank ? i : best), 0), 1)
    return this.question(u, { kind: 'pick', course: c.id, text, words: list.map((x) => x.show), terms: list.map((x) => x.term), ids: {}, own })
  }
  private question(u: UserRow, card: Extract<Card, { kind: 'pick' }>, note = ''): Reply {
    const t = this.t(u)
    const c = this.store.courseRows(u.id).find((x) => x.id === card.course)
    const have = new Set(c && !card.own ? this.store.words(u.id, c.id).map((w) => normalize(w.term, c.lang)) : [])
    const all = card.words.map((w, i) => ({ text: card.ids[i] || (c && have.has(normalize(card.terms?.[i] ?? w, c.lang))) ? `✓ ${w}` : w, data: `take:${i}` }))
    const rows: Button[][] = []
    for (const b of all) {
      const row = rows.at(-1)
      if (row && row.length < 3 && row.reduce((n, x) => n + x.text.length, b.text.length) <= 26) row.push(b); else rows.push([b])
    }
    if (tidy(card.text, false).length <= 100) rows.push([{ text: t.whole, data: 'take:all' }])
    const ask = c ? (card.own ? t.pickOwn : t.pick)(this.name(c.lang, u.lang)) : t.gone
    return { text: [note, ask].filter(Boolean).join('\n\n'), buttons: rows, card }
  }

  // ---------------------------------------------------------------- one word

  private async add(u: UserRow, c: CourseRow, x: Addition): Promise<Reply> {
    const t = this.t(u)
    const { fit } = this.store
    const lang = x.own ? c.base : c.lang
    const given = x.translations ?? []
    // The list holds no longer ones, and the word is looked up there again below.
    x = { ...x, term: clip(x.term) }
    const back = (text: string): Reply => (x.from ? this.question(u, { kind: 'pick', course: c.id, ...x.from }, text) : { text, buttons: [], card: null })
    let term = tidy(x.term, fit.single(x.term, lang) || fit.expression(x.term, lang))
    let note = ''
    let typed = ''
    if (!given.length && !x.exact && fit.single(term, lang) && !/\s/.test(term)) {
      const better = this.corrected(term, lang)
      if (better && normalize(better, lang) !== normalize(term, lang)) { note = t.corrected(term, better); typed = term; term = better }
    }
    const asked = term
    // German answers with a capital of its own, so the one from the start of the message would stick.
    const question = x.own && c.lang === 'de' && fit.single(term, lang) && fit.of(term, lang) > 0 && !fit.name(term, lang) ? term.charAt(0).toLowerCase() + term.slice(1) : term
    let options: string[]
    try { options = (await (x.own ? this.store.suggest(u.id, question, c.base, c.lang) : this.store.suggest(u.id, term, c.lang, c.base))).slice(0, 6) } catch { if (!given.length) return back(t.noAnswer(term)); options = [] }
    // Chinese and Japanese share their characters: what one of them does not know may be a word of the other.
    if (!options.length && !given.length && !x.own && !x.exact && shareOf(term, getLanguage(c.base).script) > 0.5) { const r = await this.add(u, c, { ...x, own: true, exact: true, example: '' }); if (r.card?.kind === 'word') return r }
    let translations = given
    // Telegram begins every message with a capital. Where the service does not say how it is written, the
    // translation tells: "Awkward" becomes "awkward", "London" stays "London".
    if (!given.length && !x.cased) term = await this.store.lower(u.id, term, lang, x.own ? c.lang : c.base, options.slice(0, 1), lang !== 'de' && term.length > 1 && !!options[0] && options[0] === options[0].toLowerCase())
    if (!given.length && !x.own) term = this.store.capital(term, lang, c.base)
    const own = x.own ? term : undefined
    if (x.own) {
      // The message was in the learner's own language: "how do you say it?"
      if (!options[0]) return back(t.unknown(asked))
      translations = [term]
      term = options[0]
    }
    // A word that is on the list already keeps the translations it has, unless the message brings a new one.
    const old = this.store.words(u.id, c.id).find((w) => normalize(w.term, c.lang) === normalize(term, c.lang))
    const fresh = translations.filter((a) => !old?.translations.some((b) => normalize(a, c.base) === normalize(b, c.base)))
    if (!translations.length) translations = old?.translations ?? options.slice(0, 1)
    if (!translations.length) return back(t.unknown(asked))
    const r = await this.store.addWords(u.id, c.id, [{ term, translations, example: x.own ? '' : x.example ?? '', reading: x.reading ?? '', cased: !x.own && (x.cased || !given.length) }])
    const w = this.saved(u, c, r.ids, term)
    const card: WordCard = { kind: 'word', id: w.id, course: c.id, created: r.added > 0, options, ...(own ? { own } : {}), ...(typed ? { typed } : {}), ...(!x.own && w.term !== asked ? { raw: asked } : {}), ...(x.from ? { from: x.from } : {}) }
    const tr = joinWords(w.translations, c.base)
    const text = [note, r.added ? (x.from && !x.own && x.example ? t.picked : t.added)(w.term, tr) : (fresh.length ? t.knownMore : t.known)(w.term, tr)].filter(Boolean).join('\n\n')
    return { text, buttons: this.wordButtons(u, card, w.term, w.translations), card }
  }
  private wordButtons(u: UserRow, card: WordCard, term: string, translations: string[]): Button[][] {
    const t = this.t(u)
    const row: Button[] = []
    // For a word of the own language the choice is among words of the other one.
    if (card.own ? card.created && card.options.some((o) => o !== term) : card.options.some((o) => !translations.includes(o))) row.push({ text: t.other, data: 'tr' })
    if (this.store.courseRows(u.id).length > 1 && card.created) row.push({ text: t.course, data: 'courses' })
    return [
      ...(card.typed ? [[{ text: t.keep(card.typed), data: 'keep' }]] : []), ...(row.length ? [row] : []),
      ...(card.created ? [[{ text: t.remove, data: 'del' }]] : []), ...(card.from ? [[{ text: t.more, data: 'more' }]] : []),
    ]
  }

  /** A pressed button. Null when the card is too old to know what it was about. */
  async press(u: UserRow, card: Card | null, data: string): Promise<Reply | null> {
    const t = this.t(u)
    if (!card) return null
    const [action, arg] = data.split(':') as [string, string | undefined]
    if (card.kind === 'quiz') {
      const i = Number(arg)
      const right = card.options[card.correct]!
      if (action !== 'quiz' || !card.options[i]) return null
      const ok = i === card.correct
      this.store.answerQuiz(u.id, card.word, ok)
      return { text: `${card.text}\n\n${(ok ? t.quizRight : t.quizWrong)[card.who ?? 'dog'](card.term, right)}`, buttons: [], card: null, open: true }
    }
    if (card.kind === 'friend') {
      if (action !== 'yes') return { text: t.friendNo, buttons: [], card: null }
      const s = this.store.shared(card.start)
      const r = this.store.acceptFriend(u.id, card.start)
      return { text: r === 'ok' ? t.friendYes(harmless(s!.from.name)) : r === 'self' ? t.friendSelf : r === 'busy' ? t.friendBusy : t.linkGone, buttons: [], card: null, open: true }
    }
    if (card.kind === 'shared') {
      if (action !== 'yes') return { text: t.sharedNo, buttons: [], card: null }
      const s = this.store.shared(card.start)
      if (s?.kind !== 'list') return { text: t.linkGone, buttons: [], card: null }
      const before = this.store.courseRows(u.id).some((x) => x.lang === s.lang)
      if (!before) {
        this.store.createCourse(u.id, s.lang, this.baseFor(u, s))
        // A gift does not change which course is open.
        if (u.course_id) this.store.selectCourse(u.id, u.course_id)
      }
      const c = this.store.courseRows(u.id).find((x) => x.lang === s.lang)!
      // Translations into a language the other one does not read are looked up anew.
      // Its owner has them written the way they should be.
      const words = c.base === s.base ? s.words.map((w) => ({ ...w, cased: true })) : s.words.map((w) => ({ ...w, translations: [], exampleTr: '', cased: true }))
      const r = await this.store.addWords(u.id, c.id, words, c.base !== s.base).catch((e: unknown) => { if (!before) this.store.deleteCourse(u.id, c.id); throw e })
      const failed = r.failed.map((f) => f.term)
      const text = [r.added ? t.list(r.added, this.name(c.lang, u.lang)) : r.merged ? t.listKnown(r.merged) : t.listNone, ...(failed.length ? [t.noTranslation(joinWords(failed.slice(0, 30), c.lang))] : [])].join('\n\n')
      return { text, buttons: r.added ? [[{ text: t.undoList, data: 'undo' }]] : [], card: r.added ? { kind: 'list', course: c.id, batch: r.batch } : null, open: true }
    }
    if (card.kind === 'list') {
      if (action !== 'undo') return null
      const n = this.store.undoBatch(u.id, card.course, card.batch)
      return { text: n ? t.undone(n) : t.gone, buttons: [], card: null }
    }
    const courses = this.store.courseRows(u.id)
    if (card.kind === 'pick') {
      const all = arg === 'all'
      const word = all ? tidy(card.text, false) : card.terms?.[Number(arg)] ?? card.words[Number(arg)]
      const c = courses.find((x) => x.id === card.course)
      if (action !== 'take' || !word || !c) return null
      const { kind: _, course: __, ...from } = card
      // A capital in the middle of a sentence belongs to a name, and a whole sentence has one of its own.
      const cased = all ? END.test(card.text) : card.text.split(card.words[Number(arg)]!).slice(0, -1).some((before) => INSIDE.test(before))
      const r = await this.add(u, c, { term: word, cased, own: card.own, example: all || card.own ? '' : card.text, exact: true, from })
      // Only now is it known that the word is in the bag.
      if (!all && r.card?.kind === 'word') r.card.from = { ...from, ids: { ...from.ids, [Number(arg)]: 1 } }
      return r
    }
    if (action === 'more') return card.from ? this.question(u, { kind: 'pick', course: card.course, ...card.from }) : null

    const w = this.store.findWord(u.id, card.id)
    if (!w) return { text: t.gone, buttons: [], card: null }
    const translations = JSON.parse(w.translations) as string[]
    const shown = (list: string[]) => joinWords(list, w.base)
    const back: Button[] = [{ text: t.back, data: 'back' }]
    const buttons = (trs = translations, of = card) => this.wordButtons(u, of, w.term, trs)
    /** The same question once more, for another word or another course. */
    const again = async (c: CourseRow, x: Addition): Promise<Reply> => {
      const r = await this.add(u, c, { example: w.example, exact: true, from: card.from, ...x })
      if (r.card?.kind === 'word' && r.card.id !== w.id) this.store.deleteWord(u.id, w.id)
      return r
    }
    switch (action) {
      case 'tr': {
        const on = (o: string) => (card.own ? o === w.term : translations.includes(o))
        return { text: `${dict(u.lang).pair(w.term, shown(translations))}\n\n${card.own ? t.chooseWord : t.chooseTranslation}`, buttons: [...card.options.map((o, i) => [{ text: `${on(o) ? '✓ ' : ''}${o}`, data: `set:${i}` }]), back], card }
      }
      case 'set': {
        const pick = card.options[Number(arg)]
        if (!pick) return null
        if (card.own) return this.swap(u, card, w, pick)
        this.store.updateWord(u.id, w.id, { translations: [pick] })
        return { text: t.changed(w.term, pick), buttons: buttons([pick]), card }
      }
      case 'keep': {
        const c = courses.find((x) => x.id === card.course)
        if (!card.typed || !c) return null
        if (w.reps > 0) return { text: t.alreadyLearning(w.term), buttons: [], card }
        // Nobody may know a translation of it; then the one of the corrected word stays, to be changed.
        const options = card.own ? [] : await this.store.suggest(u.id, card.typed, c.lang, c.base).catch(() => [])
        const r = await this.add(u, c, { term: card.own ? w.term : card.typed, translations: card.own ? [card.typed] : options.length ? options.slice(0, 1) : translations, example: w.example, exact: true, from: card.from })
        if (card.created && r.card?.kind === 'word' && r.card.id !== w.id) this.store.deleteWord(u.id, w.id)
        return r
      }
      case 'courses': return {
        text: t.chooseCourse(card.own ?? w.term),
        buttons: [...courses.filter((c) => c.id !== card.course).slice(0, 8).map((c) => [{ text: this.name(c.lang, u.lang), data: `move:${c.id}` }]), back], card,
      }
      case 'move': {
        const c = courses.find((x) => x.id === Number(arg))
        if (!c || w.reps > 0) return { text: t.gone, buttons: [], card }
        const r = await again(c, card.own ? { term: card.own, own: true } : { term: card.typed ?? card.raw ?? w.term })
        if (r.card?.kind !== 'word') return { text: t.unknown(card.own ?? w.term), buttons: buttons(), card }
        return { ...r, text: t.moved(w.term, this.name(c.lang, u.lang), r.text) }
      }
      case 'del': {
        if (w.reps > 0) return { text: t.alreadyLearning(w.term), buttons: [], card }
        this.store.deleteWord(u.id, w.id)
        return { text: t.removed(w.term), buttons: card.from ? [[{ text: t.more, data: 'more' }]] : [], card: card.from ? { ...card, from: { ...card.from, ids: {} } } : null }
      }
      case 'back': return { text: (card.created ? t.added : t.known)(w.term, shown(translations)), buttons: buttons(), card }
    }
    return null
  }

  /** The entry a word has become: the new one, or the one that was there. The list may hold it shortened. */
  private saved(u: UserRow, c: CourseRow, ids: number[], term: string) {
    const all = this.store.words(u.id, c.id)
    return all.find((x) => ids.includes(x.id)) ?? all.find((x) => normalize(x.term, c.lang) === normalize(repairLetters(term, c.lang), c.lang))!
  }
  /** Another word to learn for the same word of the own language. */
  private async swap(u: UserRow, card: WordCard, w: { id: number; term: string; reps: number }, term: string): Promise<Reply> {
    const t = this.t(u)
    const c = this.store.courseRows(u.id).find((x) => x.id === card.course)!
    term = clip(repairLetters(term, c.lang))
    if (w.reps > 0) return { text: t.alreadyLearning(w.term), buttons: [], card }
    let created = card.created
    let ids: number[] = []
    if (normalize(term, c.lang) !== normalize(w.term, c.lang)) {
      // A word that was there before this card is not the card's to move or to remove.
      const r = await this.store.addWords(u.id, c.id, [{ term, translations: [card.own!] }])
      created = r.added > 0
      ids = r.ids
      this.store.deleteWord(u.id, w.id)
    }
    const now = this.saved(u, c, ids, term)
    const next: WordCard = { ...card, id: now.id, created }
    return { text: t.changed(now.term, joinWords(now.translations, c.base)), buttons: this.wordButtons(u, next, now.term, now.translations), card: next }
  }

  /** The language a shared list is translated into for this person: the one of their course, or else their own. */
  private baseFor(u: UserRow, s: { lang: string; base: Lang }): Lang {
    return this.store.courseRows(u.id).find((c) => c.lang === s.lang)?.base ?? (u.lang === s.lang ? s.base : u.lang)
  }
  /** A link from a friend: an invitation or a list of words. Nothing happens before a button is pressed. */
  follow(u: UserRow, start: string): Reply {
    const t = this.t(u)
    const s = this.store.shared(start)
    if (!s) return { text: t.linkGone, buttons: [], card: null, open: true }
    if (s.kind === 'friend') {
      if (s.from.id === u.id) return { text: t.friendSelf, buttons: [], card: null }
      if (this.store.friend(u.id) || this.store.friend(s.from.id)) return { text: t.friendBusy, buttons: [], card: null, open: true }
      return { text: t.friendAsk(harmless(s.from.name)), buttons: [[{ text: t.yes, data: 'yes' }, { text: t.no, data: 'no' }]], card: { kind: 'friend', start } }
    }
    const sample = harmless(s.words.slice(0, 8).map((w) => (this.baseFor(u, s) === s.base ? dict(u.lang).pair(w.term, joinWords(w.translations, s.base).slice(0, 200)) : w.term)).join('\n'))
    return { text: t.sharedAsk(harmless(s.from.name), s.words.length, this.name(s.lang, u.lang), sample + (s.words.length > 8 ? '\n…' : '')), buttons: [[{ text: t.sharedYes, data: 'yes' }, { text: t.no, data: 'no' }]], card: { kind: 'shared', start } }
  }

  /** A reply to a card is a translation typed by hand; a reply to a question is the word to take. */
  async correct(u: UserRow, card: Card, text: string): Promise<Reply | null> {
    if (card.kind === 'pick') {
      const c = this.store.courseRows(u.id).find((x) => x.id === card.course)
      const line = text.replace(/\s+/g, ' ').trim()
      if (!c || !line || /\n/.test(text.trim()) || line.length > 100) return null
      await this.store.lexicon?.prepare(c.lang, c.base)
      const { kind: _, course: __, ...from } = card
      return this.one(u, [c], repairLetters(line, c.lang, c.base), from)
    }
    if (card.kind !== 'word') return null
    const w = this.store.findWord(u.id, card.id)
    const list = splitTranslations(text.slice(0, 200))
    const c = this.store.courseRows(u.id).find((x) => x.id === card.course)
    if (!w || !c || !list.length) return null
    await this.store.lexicon?.prepare(c.lang, c.base)
    if (card.own && card.created && !this.store.fit.own(list[0]!, c.lang, c.base)) return this.swap(u, card, w, list[0]!)
    const translations = list.map((x) => repairLetters(x, c.base))
    this.store.updateWord(u.id, w.id, { translations })
    return { text: this.t(u).changed(w.term, joinWords(translations, c.base)), buttons: this.wordButtons(u, card, w.term, translations), card }
  }
}

/** Without the marks around it. The question mark of "How are you?" belongs to it, a full stop to nothing. */
function tidy(s: string, word: boolean): string {
  const out = s.replace(/\s+/g, ' ').replace(/^[\s"«“„‹'*_]+(?=\S)|[\s"»”‹*_]+$/gu, '').replace(word ? (/\s/.test(s.trim()) ? /[\s.,;:!…。、！，،؛]+$/u : /[\s.,;:!?…。、！？，،؛؟]+$/u) : /[\s,;:、，،؛]+$|(?<![.…])[.。]$/u, '').trim()
  return out || s.trim()
}
/** As long as a word may be in the list, and no word cut in half. */
const clip = (s: string) => { s = s.replace(/\s+/g, ' ').trim(); return s.length <= 100 ? s : (/^.{20,100}(?=\s)/.exec(s)?.[0] ?? s.slice(0, 100)).toWellFormed() }
/** Short enough for a cell of a list, and no sentence. */
const short = (s: string) => !END.test(s) && s.split(/\s+/).length <= 6
const quoted = (list: string[]) => list.slice(0, 5).map((s) => (s.length > 60 ? s.slice(0, 57).trimEnd() + '…' : s)).map((s) => `• ${s}`).join('\n') + (list.length > 5 ? '\n…' : '')
