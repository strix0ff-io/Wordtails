// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// What every interface language has to fulfil. Used by tests/i18n.test.ts and, while a language is
// being written, by "node scripts/check-locale.ts <code>".
import type { Dict, Locale, Teaching } from '../shared/i18n/types.ts'
import { LANGUAGES } from '../shared/languages.ts'
import { fill } from '../shared/lines/index.ts'
import type { Who } from '../shared/types.ts'
import { locale as en } from '../shared/locales/en/index.ts'
import { teaching as teachEn } from '../shared/locales/en/words.ts'
import { locale as ru } from '../shared/locales/ru/index.ts'

const CAST: Who[] = ['dog', 'cat', 'fox', 'hedgehog']
export const COUNTS = [0, 1, 2, 3, 5, 11, 21, 100, 1000]

/** Arguments for functions that do not take numbers alone. */
const SAMPLES: Record<string, unknown[][]> = {
  'pair': [['word', 'translation'], ['word?', 'translation']], 'course.removeTitle': [['LANG']], 'list.term': [['LANG']], 'lesson.typeIn': [['LANG']],
  'list.ownWord': [['word', 'LANG']], 'list.ownNone': [['word']], 'list.listPlaceholder': [['a', 'b']], 'list.known': [['word', 'translation']], 'list.phraseBy': [[''], ['somebody']],
  'list.soon': [['word']], 'list.deleteText': [['word']], 'list.shareMessage': COUNTS.slice(1).map((n) => [n, 'LANG']), 'list.addedOn': [['1.1.2026']], 'list.asked': COUNTS.map((n) => [n, Math.floor(n / 2)]),
  'result.stubborn.title': [['word']], 'quests.sub': [['5 h']], 'quests.hm': [[0, 1], [1, 1], [2, 2], [5, 11], [11, 59]], 'me.friendDone': [['Sam']], 'me.friendWaits': [['Sam']], 'settings.tz': [['Europe/Berlin']],
  'streak.repairText': [[1, true], [2, false], [3, true]], 'streak.stillKnow': COUNTS.slice(1).flatMap((n) => [[n, n], [1, n], [0, n]]), 'streak.waiting': COUNTS.map((n) => [n]), 'streak.goal': [[5, 20]],
  'lesson.speedInfo': COUNTS.slice(1).map((n) => [n, n]), 'bot.start': [[''], ['Sam']], 'bot.remindOn': [['19:00']], 'bot.exported': [['LANG']],
  'bot.week': [...COUNTS.slice(1).flatMap((n) => [[n, n, null], [n, 0, { term: 'word', translation: 'translation' }]])],
  'bot.words.added': [['word', 'translation']], 'bot.words.known': [['word', 'translation']], 'bot.words.knownMore': [['word', 'translation']], 'bot.words.corrected': [['word', 'world']],
  'bot.words.list': COUNTS.slice(1).map((n) => [n, 'LANG']), 'bot.words.noTranslation': [['word, world']], 'bot.words.pick': [['LANG']], 'bot.words.pickOwn': [['LANG']], 'bot.words.keep': [['word']], 'bot.words.noAnswer': [['word']],
  'bot.words.sentences': [['- line']], 'bot.words.picked': [['word', 'translation']], 'bot.words.unknown': [['word']], 'bot.words.chooseCourse': [['word']], 'bot.words.changed': [['word', 'translation']],
  'bot.words.moved': [['word', 'LANG', 'TEXT']], 'bot.words.removed': [['word']],
  ...Object.fromEntries(CAST.flatMap((who) => [[`bot.words.quiz.${who}`, [['word']]], [`bot.words.quizRight.${who}`, [['word', 'translation']]], [`bot.words.quizWrong.${who}`, [['word', 'translation']]]])),
  'bot.words.friendAsk': [[''], ['Sam']], 'bot.words.friendYes': [[''], ['Sam']], 'bot.words.sharedAsk': COUNTS.slice(1).flatMap((n) => [['', n, 'LANG', 'SAMPLE'], ['Sam', n, 'LANG', 'SAMPLE']]), 'bot.words.alreadyLearning': [['word']],
}
const TWO_NUMBERS = new Set(['path.resume', 'path.resumeText', 'lesson.house', 'lesson.speedResult', 'achLevel', 'shop.have'])

export interface Said { path: string; args: unknown[]; text: string }
/** Every text of a dictionary, functions called with all kinds of numbers. */
export function everyText(ui: Dict, language = 'Language'): Said[] {
  const out: Said[] = []
  const walk = (x: unknown, path: string) => {
    if (typeof x === 'string') out.push({ path, args: [], text: x })
    else if (typeof x === 'function') {
      const key = path.replace(/\.\d+$/, '')
      const calls = SAMPLES[key] ?? (TWO_NUMBERS.has(key) ? [[1, 2], [2, 3], [5, 11], [21, 100]] : COUNTS.map((n) => [n]))
      for (const args of calls) out.push({ path, args, text: String((x as (...a: unknown[]) => unknown)(...args.map((a) => (a === 'LANG' ? language : a)))) })
    } else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) walk(v, path ? `${path}.${k}` : k)
  }
  walk(ui, '')
  return out
}

const shape = (x: unknown, path = ''): string[] => (x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k)) : [`${path}: ${typeof x}`])
const letters = (s: string) => [...s].length

/** The most letters a text may have, where the place or Telegram sets a limit. */
const LIMITS: [RegExp, number][] = [
  [/^tabs\./, 10], [/^me\.weekdays/, 7], [/^bot\.name$/, 64], [/^bot\.short$/, 120], [/^bot\.description$/, 512], [/^bot\.(start|help|exported)$/, 1000], [/^bot\.commands\./, 60], [/^bot\.menu$/, 12],
  [/^bot\.words\.(slow|old|failed|full)$/, 200], [/^bot\.words\.(other|course|remove|undoList|back|more|whole|yes|no|sharedYes|keep)$/, 40], [/^bot\.(go|open)$/, 40], [/^path\.(start|open)$/, 14],
]

/** What is wrong with a language, in words. Empty when everything is fine. */
export function problems(code: string, l: Locale, teaching: Teaching): string[] {
  const out: string[] = []
  const bad = (where: string, what: string, text = '') => out.push(`${where}: ${what}${text ? ` | ${text.replace(/\n/g, ' ⏎ ')}` : ''}`)
  const texts = everyText(l.ui, l.languages.es ?? 'Language')

  // ---- the same things are there
  const loose = (list: string[]) => new Set(list.filter((x) => !/^lesson\.rightShort/.test(x)))
  const want = loose(shape(ru.ui))
  const have = loose(shape(l.ui))
  for (const x of want) if (!have.has(x)) bad('ui', `missing ${x}`)
  for (const x of have) if (!want.has(x)) bad('ui', `not expected ${x}`)
  if (l.ui.lesson.rightShort.length < 4) bad('ui', 'lesson.rightShort needs four')

  // ---- nothing is empty, unfinished or left in another language
  const english = new Map(everyText(en.ui).filter((x) => !x.args.length).map((x) => [x.path, x.text]))
  const SAME = /^(appName|names\.|langName|bot\.name|settings\.themes|tabs\.|shop\.(?:items|sets)|streak\.|quests\.|result\.(time|xp|home|perfect)|common\.(ok|stop)|lesson\.(stay|space|no)|list\.(sort|example|count)|path\.(nodes|renameIdeas|sprint)|export\.|me\.(title|team|weekdays)|onboarding\.(themes|goalNames)|course\.|ach\.)/
  const foreign = ['zh', 'ja', 'ar'].includes(code) ? /[A-Za-z]{3,}/g : null
  for (const { path, args, text } of texts) {
    const where = `ui.${path}(${args.join(', ')})`
    if (!text.trim() && path !== 'bot.words.gone') bad(where, 'empty')
    if (/undefined|NaN|\[object|\bnull\b/.test(text)) bad(where, 'holds a broken value', text)
    if (code !== 'ru' && /[а-яё]/i.test(text)) bad(where, 'Russian letters', text)
    if (code !== 'en' && !args.length && text.length > 3 && english.get(path) === text && !SAME.test(path)) bad(where, 'the same as in English', text)
    if (foreign && path !== 'langName') for (const w of text.match(foreign) ?? []) if (!/^(Wordtails|Telegram|Tatoeba|remind|ABC|awkward|word|world|translation|somebody|Sam|Europe|Berlin|TEXT|SAMPLE|line)$/.test(w)) bad(where, `foreign word ${w}`, text)
    if (/ {2}|\s$|^\s/.test(text.replace(/\n/g, '¶'))) bad(where, 'stray space', text)
    for (const [re, max] of LIMITS) if (re.test(path) && letters(text) > max) bad(where, `longer than ${max}: ${letters(text)}`, text)
    // A value that is handed over has to appear.
    for (const a of args) if (typeof a === 'string' && a && a !== 'LANG' && !(path === 'bot.words.moved' && a === 'word') && !text.includes(a.replace(/:00$/, ''))) bad(where, `the value ${a} is lost`, text)
    if (args.includes('LANG') && !text.toLowerCase().includes((l.languages.es ?? '').toLowerCase())) bad(where, 'the name of the language is lost or changed', text)
  }
  // Numbers are shown to the user, except where words stand for them.
  for (const { path, args, text } of texts) if (args.length === 1 && typeof args[0] === 'number' && args[0] > 2 && !/^(onboarding\.goalHint|result\.(streakLabel|returns)|me\.(streakDays|learned|friendDays)|quests\.names\.accuracy|streak\.waiting)/.test(path) && !text.replace(/[.,\s\u00A0\u202F’٬]/g, '').includes(String(args[0]))) bad(`ui.${path}(${args[0]})`, 'the number is lost', text)

  // ---- lines
  const moments = (who: Who) => Object.keys(ru.lines[who]).sort()
  for (const who of CAST) {
    for (const m of moments(who)) if (!(m in l.lines[who])) bad(`lines.${who}`, `missing ${m}`)
    for (const [m, list] of Object.entries(l.lines[who])) {
      if (!moments(who).includes(m)) bad(`lines.${who}`, `not expected ${m}`)
      const least = m === 'correct' || m === 'wrong' ? 20 : m === 'home' ? 12 : Math.min(...[ru, en].map((x) => x.lines[who][m as 'start']?.length ?? 0))
      if (list.length < least) bad(`lines.${who}.${m}`, `only ${list.length} of ${least}`)
      if (new Set(list).size !== list.length) bad(`lines.${who}.${m}`, 'a line twice')
      for (const s of list) {
        const where = `lines.${who}.${m}`
        if (letters(s) < 2 || letters(s) > 150) bad(where, `${letters(s)} letters`, s)
        if (code !== 'ru' && /[а-яё]/i.test(s)) bad(where, 'Russian letters', s)
        if (foreign) for (const w of s.match(foreign) ?? []) if (!/^(days|Wordtails|XP)$/.test(w)) bad(where, `foreign word ${w}`, s)
        if (code !== 'en' && Object.values(en.lines[who]).flat().includes(s)) bad(where, 'the same as in English', s)
        if (/\{days\}/.test(s) !== (m === 'remindStreak')) bad(where, '{days} belongs to remindStreak, in every line', s)
        if (/\{n\}/.test(s) !== (m === 'remindGoal')) bad(where, '{n} belongs to remindGoal, in every line', s)
        if (/\{/.test(fill(s, { days: '', n: 1 }))) bad(where, 'unknown placeholder', s)
        voice(who, s, where)
      }
    }
  }
  function voice(who: Who, s: string, where: string) {
    const own = !new RegExp(`^["«»“„¿¡「『]*(${CAST.map((w) => l.ui.names[w]).join('|')})`).test(s)
    if (who === 'cat' && /[!！¡]/.test(s)) bad(where, 'the cat never exclaims', s)
    if (who === 'hedgehog' && /[!！¡]/.test(s)) bad(where, 'the hedgehog never exclaims', s)
    if (who === 'hedgehog' && own && s.replace(/^[^\p{L}]+/u, '').charAt(0) !== s.replace(/^[^\p{L}]+/u, '').charAt(0).toLowerCase()) bad(where, 'the hedgehog starts in lower case', s)
  }
  // "Who do we know that uses three dots?" is a clue of the story, so the answer has to be easy to see.
  const dots = (who: Who) => { const all = Object.values(l.lines[who]).flat(); return all.filter((s) => /…|\.\.\./.test(s)).length / all.length }
  const most = Math.max(...CAST.filter((who) => who !== 'hedgehog').map(dots))
  if (dots('hedgehog') < 0.4 || dots('hedgehog') < most * 3) bad('lines.hedgehog', `has three dots in ${Math.round(dots('hedgehog') * 100)}% of the lines, somebody else in ${Math.round(most * 100)}%`)
  for (const { path, args, text } of texts) {
    const who = /^bot\.words\.quiz(?:Right|Wrong)?\.(\w+)$/.exec(path)?.[1]
    if (who) voice(who as Who, text, `ui.${path}(${args.join(', ')})`)
  }
  for (const q of ['quiz', 'quizRight', 'quizWrong']) {
    const said = texts.filter((x) => x.path.startsWith(`bot.words.${q}.`)).map((x) => x.text)
    if (new Set(said).size !== said.length) bad(`ui.bot.words.${q}`, 'the same text for two characters')
  }

  // ---- story
  if (Object.keys(l.story).join() !== Object.keys(ru.story).join()) bad('story', 'other scenes, or in another order')
  for (const [id, scene] of Object.entries(l.story)) {
    const original = ru.story[id]
    if (!original) continue
    if (!scene.title.trim() || letters(scene.title) > 32) bad(`story.${id}`, `title of ${letters(scene.title)} letters`, scene.title)
    if (scene.lines.map(([who]) => who).join() !== original.lines.map(([who]) => who).join()) bad(`story.${id}`, 'other speakers')
    if (scene.lines.map(([, mood]) => mood).join() !== original.lines.map(([, mood]) => mood).join()) bad(`story.${id}`, 'other moods')
    if (scene.lines.some(([, , s]) => s.includes('{word}')) !== original.lines.some(([, , s]) => s.includes('{word}'))) bad(`story.${id}`, '{word} is lost')
    for (const [who, , s] of scene.lines) {
      if (!s.trim() || letters(s) >= 170) bad(`story.${id}`, `${letters(s)} letters`, s)
      if (code !== 'ru' && /[а-яё]/i.test(s)) bad(`story.${id}`, 'Russian letters', s)
      if (who === 'cat' || who === 'hedgehog') voice(who, s, `story.${id}`)
    }
  }

  // ---- names of languages, words to teach with
  for (const { code: c } of LANGUAGES) if (!l.languages[c]?.trim()) bad('languages', `missing ${c}`)
  const names = Object.values(l.languages)
  if (new Set(names.map((x) => x.toLowerCase())).size !== names.length) bad('languages', 'a name twice')
  for (const [theme, list] of Object.entries(teachEn.themes)) if (teaching.themes[theme as 'film']?.length !== list.length) bad(`words.themes.${theme}`, `needs ${list.length} words`)
  for (const [pos, list] of Object.entries(teachEn.options)) {
    const own = teaching.options[pos as 'n'] ?? []
    if (own.length < list.length) bad(`words.options.${pos}`, `needs ${list.length} words`)
    if (new Set(own).size !== own.length) bad(`words.options.${pos}`, 'a word twice')
  }
  return out
}
