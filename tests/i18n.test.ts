// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { defaultLang, dict, INTERFACE, isRtlLang, languageName, UI_LANGS, type Lang } from '../shared/i18n/index.ts'
import { guessPos, conceptRow, CONCEPT_POS } from '../shared/fallback.ts'
import { LANGUAGES } from '../shared/languages.ts'
import { parseWordList } from '../shared/list.ts'
import { LOCALES, TEACHING } from '../shared/locales/index.ts'
import { CHAPTERS, MILESTONES } from '../shared/story/index.ts'
import { splitTranslations, joinWords } from '../shared/text.ts'
import { reminderText } from '../server/bot.ts'
import { wordsTable } from '../server/export.ts'
import { FILTERED } from '../server/unsuitable.ts'
import { COUNTS, problems } from './locale-rules.ts'

for (const lang of UI_LANGS) test(`${lang}: complete, with its own voices, plurals and limits`, () => {
  assert.deepEqual(problems(lang, LOCALES[lang], TEACHING[lang]), [])
})

test('every folder of texts is on the list, and the other way round', () => {
  const folders = fs.readdirSync(path.join(import.meta.dirname, '../shared/locales'), { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name)
  assert.deepEqual(folders.sort(), [...UI_LANGS].sort())
  for (const lang of UI_LANGS) {
    assert.ok(LANGUAGES.some((l) => l.code === lang))
    assert.equal(INTERFACE[lang].name, dict(lang).langName)
    assert.equal(isRtlLang(lang), !!LANGUAGES.find((l) => l.code === lang)!.rtl)
    assert.ok(FILTERED.includes(lang), `${lang}: no list of unsuitable words in server/unsuitable.ts`)
  }
})

test('plurals', () => {
  const all = (lang: Lang, of: 'days' | 'words' | 'buttons') => COUNTS.map((n) => dict(lang)[of](n))
  assert.deepEqual(all('ru', 'days'), ['0 дней', '1 день', '2 дня', '3 дня', '5 дней', '11 дней', '21 день', '100 дней', '1\u00A0000 дней'])
  assert.deepEqual(all('en', 'words'), ['0 words', '1 word', '2 words', '3 words', '5 words', '11 words', '21 words', '100 words', '1,000 words'])
})

test('reminders do not repeat within a week', () => {
  for (const lang of UI_LANGS) {
    const seen = Array.from({ length: 10 }, (_, i) => reminderText(lang, 'remindStreak', 12, 0, `77:2026-05-${String(i + 1).padStart(2, '0')}`).text)
    assert.equal(new Set(seen).size, 10)
    assert.ok(seen.every((s) => !s.includes('{')))
  }
})

test('the story has its chapters and its round days', () => {
  for (const lang of UI_LANGS) assert.deepEqual(Object.keys(LOCALES[lang].story), [...CHAPTERS, ...MILESTONES.map((d) => `day${d}`)])
})

test('the language comes from Telegram, and the old second choices stay', () => {
  for (const [code, want] of [['ru', 'ru'], ['en', 'en'], ['en-GB', 'en'], ['uk', 'en'], ['be', 'ru'], ['kk', 'ru'], ['az', 'ru'], ['pt-br', 'en'], ['ko', 'en'], [undefined, 'en'], ['', 'en'], ['__proto__', 'en'], ['constructor', 'en']] as const) assert.equal(defaultLang(code), want, String(code))
  const now = new Set<string>(UI_LANGS)
  for (const [code, want] of [['es', 'es'], ['es-419', 'es'], ['ES_mx', 'es'], ['de-AT', 'de'], ['fr', 'fr'], ['it', 'it'], ['zh-hans', 'zh'], ['zh-hant', 'zh'], ['zh', 'zh'], ['ja', 'ja'], ['ar', 'ar'], ['ar-EG', 'ar']] as const) assert.equal(defaultLang(code), now.has(want) ? want : 'en', code)
})

test('a table can be pasted back whichever language wrote it', () => {
  const view = { id: 1, alts: [], exampleTr: '', exampleSrc: '', reading: '', nextUp: false, note: '', snoozedUntil: null, mistakes: [], strength: 2, due: Date.UTC(2026, 0, 2), isDue: false, reps: 1, lapses: 0, seen: 1, right: 1, createdAt: 0, audio: false }
  for (const writer of UI_LANGS) for (const base of UI_LANGS) {
    const lang = base === 'en' ? 'es' : 'en'
    const words = [2, 18, 22].map((i) => ({ ...view, term: conceptRow(lang)[i]!, translations: [conceptRow(base)[i]!, conceptRow(base)[i + 1]!], example: '' }))
    const rows = parseWordList(wordsTable(words, writer).replace(/^\uFEFF/, ''), { lang, base })
    assert.deepEqual(rows.map((r) => [r.term, r.translations]), words.map((w) => [w.term, w.translations]), `${writer} ${base}`)
    assert.deepEqual([dict(writer).export.word, dict(writer).export.translation], INTERFACE[writer].table)
  }
})

test('several words in a row are written the way of their language and read again', () => {
  for (const base of UI_LANGS) { const row = conceptRow(base).slice(0, 3); assert.deepEqual(splitTranslations(joinWords(row, base)), row) }
})

test('verbs, nouns and adjectives are told apart well enough for wrong options', () => {
  for (const lang of UI_LANGS) {
    const { options } = TEACHING[lang]
    const list = [...(['n', 'a', 'v'] as const).flatMap((p) => options[p].map((w) => [w, p] as const)), ...conceptRow(lang).map((w, i) => [w, CONCEPT_POS[i]!] as const)]
    const wrong = list.filter(([w, p]) => guessPos(w, lang) !== p)
    // Chinese has no endings, and Arabic adjectives look like nouns: there only verbs count.
    const known = ({ zh: 0.4, ar: 0.65 } as Record<string, number>)[lang] ?? 0.8
    assert.ok(1 - wrong.length / list.length >= known, `${lang}: ${wrong.map(([w]) => w).join(', ')}`)
  }
})

test('course languages have a name in every interface language', () => {
  for (const lang of UI_LANGS) for (const l of LANGUAGES) assert.notEqual(languageName(l.code, lang), l.code)
})
