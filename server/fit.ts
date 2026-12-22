// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { withoutPlaceholder } from '../shared/check.ts'
import { CONTRACTIONS } from '../shared/english.ts'
import { conceptRow } from '../shared/fallback.ts'
import { UI_LANGS } from '../shared/i18n/index.ts'
import { getLanguage, type Script } from '../shared/languages.ts'
import { shareOf } from '../shared/list.ts'
import { normalize } from '../shared/text.ts'
import type { Dictionary } from './dictionary.ts'
import type { Lexicon } from './lexicon.ts'

// Which language is this text in? Asked by the form, when a word of the learner's own language
// lands in the wrong field, and by the bot for every message. Each language judges the text by its
// own rules: "I'm" is two English words and not the German "im".

/** Written without spaces, so that only a dictionary can tell where a word ends. */
const SPACELESS: Script[] = ['japanese', 'han', 'thai']
export const spaceless = (lang: string): boolean => SPACELESS.includes(getLanguage(lang).script)

const APOSTROPHE = /(?<=[\p{L}\p{M}])['’ʼ‘`´](?=\p{L})/u
/** Languages in which the apostrophe is a part of ordinary words. */
/** Short words that lose their vowel before another one: "j'ai", "dell'acqua". */
const CLIPPED: Record<string, RegExp> = { fr: /^(?:[cdjlmnst]|qu|jusqu|lorsqu|puisqu|quoiqu)$/i, it: /^(?:[cdlmstv]|un|all|dall|dell|nell|sull|coll|quell|bell|dov|cos|com|quest|sant)$/i, ca: /^[dlmnst]$/i }
const WITH_APOSTROPHE = new Set(['uk', 'be', 'mk', 'uz', 'ga', 'cy', 'tr', 'az', 'ca', 'sw', 'tl', 'he', 'fr', 'it'])

/** A word in the right letters that no list can confirm or deny. Weaker than any real evidence. */
export const UNKNOWN = 0.1
/** Differences below this are no reason to leave the open course: "Hand", "warm", "Gift". */
export const TIE = 0.15

export class Fit {
  private lexicon: Lexicon | null
  private dictionary: Dictionary | null
  constructor(lexicon: Lexicon | null, dictionary: Dictionary | null) { this.lexicon = lexicon; this.dictionary = dictionary }

  /** The words of a text, as they are written there. */
  words(text: string, lang: string): string[] {
    if (!spaceless(lang)) return text.split(/[\s\u2026]+|(?<=\p{L})[/—–](?=\p{L})/u).map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '')).filter((w) => /\p{L}/u.test(w))
    return [...new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)].filter((x) => x.isWordLike && /\p{L}/u.test(x.segment)).map((x) => x.segment)
  }

  /** From 0, unknown, to 1, one of the most common words. */
  private word(word: string, lang: string): number {
    if (APOSTROPHE.test(word)) {
      const { elided } = getLanguage(lang)
      const parts = word.split(APOSTROPHE)
      if (lang === 'en') {
        if (CONTRACTIONS[normalize(word, 'en')]) return 1
        return /^(?:s|re|ll|ve|d|t|m)$/i.test(parts.at(-1)!) ? this.word(parts.slice(0, -1).join(''), lang) : 0
      }
      if (parts.length === 2 && CLIPPED[lang]?.test(parts[0]!)) return this.word(parts[1]!, lang)
      if (elided && parts.length === 2 && elided.includes(parts[0]!.toLowerCase())) return this.word(parts[1]!, lang)
      if (lang === 'de' || lang === 'nl') return /^s$/i.test(parts.at(-1)!) ? this.word(parts[0]!, lang) : 0
      if (!WITH_APOSTROPHE.has(lang)) return 0
    }
    const n = normalize(word, lang)
    if (this.lexicon?.has(lang)) {
      const ranks = n.split(' ').map((w) => this.lexicon!.rank(w, lang))
      const rank = Math.max(...ranks)
      if (Number.isFinite(rank)) {
        const score = Math.max(0.3, 1 - Math.log10(rank / 200 + 1) / 3)
        // German nouns have a capital, so "hand" looks more like English than "Hand" does.
        return lang === 'de' && word === word.toLowerCase() && this.onlyNoun(n) ? score * 0.8 : score
      }
      return this.entry(n, lang) ? 0.5 : 0
    }
    // Without a word list the letters have to do.
    const { script, extra = '' } = getLanguage(lang)
    if (script === 'latin' && [...n.normalize('NFC')].some((c) => /\p{L}/u.test(c) && !/[a-z]/.test(c) && !extra.includes(c))) return 0
    if (this.entry(n, lang)) return 0.7
    return script === 'latin' || script === 'cyrillic' ? ([...n].some((c) => extra.includes(c)) ? 0.6 : UNKNOWN) : 0.6
  }
  private onlyNoun(word: string): boolean {
    const senses = (UI_LANGS as string[]).flatMap((to) => (to === 'de' ? [] : this.dictionary?.senses(word, 'de', to) ?? []))
    return senses.length > 0 && senses.every((s) => /^(?:substantiv|eigenname|toponym|vorname|nachname)/i.test(s.pos))
  }
  private entry(text: string, lang: string): boolean { return UI_LANGS.some((to) => to !== lang && !!this.dictionary?.senses(text, lang, to).length) }

  /** How well a whole text fits a language: 0 not at all, 1 perfectly. */
  of(text: string, lang: string): number {
    const { script } = getLanguage(lang)
    // Kana is never Chinese.
    if (script === 'han' && /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return 0
    const share = shareOf(text, script)
    if (share < 0.5) return 0
    if (spaceless(lang)) return share * (this.entry(normalize(text, lang), lang) ? 0.8 : 0.6)
    const words = this.words(text, lang)
    return words.length ? share * words.reduce((sum, w) => sum + this.word(w, lang), 0) / words.length : 0
  }

  /**
   * The text is in the learner's own language, although a word of the other one was expected. The
   * alphabet decides where it can, the word lists where both languages share one.
   */
  own(text: string, lang: string, base: string): boolean {
    const a = getLanguage(lang).script
    const b = getLanguage(base).script
    if (a !== b) {
      const [there, here] = [shareOf(text, b) > 0.5, shareOf(text, a) > 0.5]
      // Japanese is written with Chinese characters as well: "朋友" is Chinese only, "学生" is both.
      return there && (here ? this.entry(normalize(text, base), base) && !this.entry(normalize(text, lang), lang) && !this.dictionary?.read(text, lang) : shareOf(text, a) < 0.5)
    }
    const there = this.of(text, base)
    const more = there - this.of(text, lang)
    // A dictionary of German has "House" as well, for the music: an entry speaks for a word, but not against everything.
    return there >= 0.3 && more > (this.dictionary?.senses(text, lang, base).length ? 2 * TIE : TIE)
  }

  /** "Москва" and "London", judged by the capital of their translations. */
  name(word: string, lang: string): boolean {
    return (this.dictionary?.senses(word, lang, lang === 'en' ? 'ru' : 'en') ?? []).some((s) => s.list.some((t) => t !== t.toLowerCase()))
  }
  /** One word, with or without its article: "der Hund", "to give", "well-known". */
  single(text: string, lang: string): boolean { return this.words(this.bare(text, lang), lang).length <= 1 }
  /** Something a dictionary has an entry for: "give up", "ice cream", "look forward to sth". */
  expression(text: string, lang: string): boolean {
    const bare = this.bare(text, lang)
    return [text, bare, withoutPlaceholder(bare, lang) ?? bare].some((x) => this.entry(normalize(x, lang), lang) || conceptRow(lang).some((c) => normalize(c, lang) === normalize(x, lang)))
  }
  private bare(text: string, lang: string): string {
    const { articles = [] } = getLanguage(lang)
    const t = withoutPlaceholder(text.trim(), lang) ?? text.trim()
    const m = /^(\p{L}+)(?:\s+|(?<=\p{L})['’])(?=\S)/u.exec(t)
    return m && (articles.includes(m[1]!.toLowerCase()) || (lang === 'de' && /^sich$/i.test(m[1]!))) ? t.slice(m[0].length) : t
  }
}
