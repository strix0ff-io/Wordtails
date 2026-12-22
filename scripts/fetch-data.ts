// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Downloads openly licensed language data into ~/.cache/wordtails: npm run data [codes…]
// The app works without it, only with fewer features: no check for "a different real word", no
// offline dictionary, no readings. Sources and licences are listed in THIRD_PARTY.md.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Worker } from 'node:worker_threads'
import { gunzipSync } from 'node:zlib'
import { LANG_DATA } from '../server/config.ts'
import { UI_LANGS } from '../shared/i18n/index.ts'
import { LANGUAGES } from '../shared/languages.ts'
import { normalize } from '../shared/text.ts'
import { arabicDictionary, arabicForms, tidy } from './fetch-arabic.ts'
import { replaceFile } from '../server/files.ts'

const FREQ = 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018'
const LEMMA = 'https://raw.githubusercontent.com/michmech/lemmatization-lists/master'
const SPELL = 'https://raw.githubusercontent.com/wooorm/dictionaries/main/dictionaries'
const CEDICT = 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz'
const WIKDICT = 'https://download.wikdict.com/dictionaries/sqlite/2'

/** Languages with a list that links inflected forms to their dictionary form. */
const WITH_LEMMAS = new Set(['bg', 'ca', 'cs', 'cy', 'de', 'en', 'es', 'et', 'fa', 'fr', 'ga', 'gl', 'hu', 'it', 'pl', 'pt', 'ro', 'ru', 'sk', 'sl', 'sv', 'uk'])
/** Spelling dictionaries that fill the gaps of the lemma lists or stand in for them. */
const WITH_SPELLING: Record<string, string[]> = {
  bg: ['bg'], ca: ['ca'], cs: ['cs'], da: ['da'], de: ['de'], el: ['el'], en: ['en', 'en-GB'], es: ['es'], et: ['et'], fr: ['fr'], gl: ['gl'], hr: ['hr'], is: ['is'],
  it: ['it'], lt: ['lt'], lv: ['lv'], mk: ['mk'], nl: ['nl'], no: ['nb'], pt: ['pt', 'pt-PT'], ro: ['ro'], ru: ['ru'], sk: ['sk'], sl: ['sl'], sr: ['sr'], sv: ['sv'], uk: ['uk'],
}
const FREQ_EXTRA: Record<string, string[]> = { pt: ['pt', 'pt_br'] }
/** Longer tails add only noise and memory. */
const MAX_WORDS = 250_000

/**
 * Asks a Hunspell dictionary which of the words it knows. Some dictionaries describe so many
 * endings that expanding them never ends, hence a separate thread with a limit on time and memory.
 */
function spelled(aff: Buffer, dic: Buffer, words: string[]): Promise<Set<string>> {
  return new Promise((resolve) => {
    const w = new Worker(new URL('./spell-worker.ts', import.meta.url), { workerData: { aff, dic, words }, resourceLimits: { maxOldGenerationSizeMb: 1800 } })
    const end = (r: Set<string>) => { clearTimeout(timer); void w.terminate(); resolve(r) }
    const timer = setTimeout(() => { console.log('  spelling dictionary takes too long, left out'); end(new Set()) }, 60_000)
    w.on('message', (list: string[]) => end(new Set(list)))
    w.on('error', (e: Error) => { console.log(`  spelling dictionary left out: ${e.message}`); end(new Set()) })
  })
}

async function get(url: string): Promise<Buffer | null> {
  for (let tries = 0; ; tries++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(300_000) })
      if (res.status === 404) return null
      if (!res.ok) throw new Error(`status ${res.status}`)
      return Buffer.from(await res.arrayBuffer())
    } catch (e) {
      if (tries >= 3) { console.log(`  failed: ${url} (${e instanceof Error ? e.message : String(e)})`); return null }
      await new Promise((r) => setTimeout(r, 2000 * (tries + 1)))
    }
  }
}
const save = (file: string, data: string) => { fs.writeFileSync(file + '.tmp', data); replaceFile(file + '.tmp', file) }

/** Each line: a real word, then its dictionary forms, "=" standing for the word itself. Most frequent first. */
async function lexicon(lang: string, db: DatabaseSync): Promise<void> {
  const file = path.join(LANG_DATA, 'lexicon', `${lang}.txt`)
  if (fs.existsSync(file)) return
  if (!WITH_LEMMAS.has(lang) && !WITH_SPELLING[lang] && lang !== 'ar') return
  const lemmas = lang === 'ar' ? await arabicForms(LANG_DATA) : new Map<string, Set<string>>()
  if (WITH_LEMMAS.has(lang)) {
    const raw = await get(`${LEMMA}/lemmatization-${lang}.txt`)
    for (const line of raw?.toString('utf8').replace(/^\uFEFF/, '').split(/\r?\n/) ?? []) {
      const [l, f] = line.split('\t').map((x) => normalize(x ?? '', lang))
      if (!l || !f || l.includes(' ') || f.includes(' ')) continue
      if (!lemmas.has(l)) lemmas.set(l, new Set())
      lemmas.get(l)!.add('=')
      if (f !== l) { if (!lemmas.has(f)) lemmas.set(f, new Set()); lemmas.get(f)!.add(l) }
    }
  }
  const heads = new Set((db.prepare('SELECT DISTINCT word FROM entry WHERE pair IN (?, ?)').all(`${lang}|ru`, `${lang}|en`) as { word: string }[]).map((r) => r.word))
  const seen = new Map<string, { n: number; raw: string }>()
  for (const code of FREQ_EXTRA[lang] ?? [lang]) {
    const raw = (await get(`${FREQ}/${code}/${code}_full.txt`)) ?? (await get(`${FREQ}/${code}/${code}_50k.txt`))
    for (const line of raw?.toString('utf8').split('\n') ?? []) {
      const i = line.lastIndexOf(' ')
      const word = normalize(line.slice(0, i), lang)
      const n = Number(line.slice(i + 1))
      if (!word || word.includes(' ') || !(n >= 2) || !/^[\p{L}\p{M}]+$/u.test(word)) continue
      const old = seen.get(word)
      if (old) old.n += n; else seen.set(word, { n, raw: line.slice(0, i) })
    }
  }
  // Frequency lists are full of misspellings, so a word counts only when a dictionary knows it too.
  const known = new Set([...seen.keys()].filter((w) => lemmas.has(w) || heads.has(w)))
  for (const code of WITH_SPELLING[lang] ?? []) {
    const [aff, dic] = [await get(`${SPELL}/${code}/index.aff`), await get(`${SPELL}/${code}/index.dic`)]
    const ask = [...seen].filter(([w]) => !known.has(w)).map(([, x]) => x.raw)
    if (aff && dic) for (const w of await spelled(aff, dic, ask)) known.add(normalize(w, lang))
  }
  if (!lemmas.size && !known.size) return
  const count = new Map<string, number>()
  for (const w of known) count.set(w, seen.get(w)!.n)
  if (!count.size) for (const w of lemmas.keys()) count.set(w, 1)
  // Dictionary forms that are too rare for the frequency list are real words all the same.
  for (const [w, bases] of lemmas) if (count.size < MAX_WORDS && bases.has('=') && !count.has(w)) count.set(w, 0)
  const words = [...count].sort((a, b) => b[1] - a[1]).slice(0, MAX_WORDS)
  // A list this short would take most real words for mistakes.
  if (words.length < 20_000) { console.log(`  lexicon ${lang}: only ${words.length} words, left out`); return }
  const body = words.map(([w]) => [w, ...(lemmas.get(w) ?? [])].join(' ')).join('\n')
  save(file, `#${lemmas.size ? 'lemmas' : 'plain'}\n${body}\n`)
  console.log(`  lexicon ${lang}: ${words.length} words`)
}

const STRESS = /\u0301/g
const plain = (s: string) => s.normalize('NFD').replace(/([аеёиоуыэюяіїє])\u0301/giu, '$1').normalize('NFC').replace(STRESS, '').trim()

/** Translations grouped by meaning, so that "bank" offers the shore as well as the money. */
async function dictionary(from: string, to: string, db: DatabaseSync): Promise<void> {
  const pair = `${from}|${to}`
  if (db.prepare('SELECT 1 FROM entry WHERE pair = ? LIMIT 1').get(pair)) return
  const raw = await get(`${WIKDICT}/${from}-${to}.sqlite3`)
  if (!raw) return
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'wikdict-'))
  const tmp = path.join(folder, 'words.sqlite3')
  fs.writeFileSync(tmp, raw)
  const src = new DatabaseSync(tmp, { readOnly: true })
  const simple = to === 'zh' ? simplifier(db) : (x: string) => x
  const senses = new Map<string, { pos: string; sense: string; list: string[]; score: number }[]>()
  for (const r of src.prepare('SELECT lexentry, sense, written_rep, trans_list, score FROM translation WHERE is_good = 1 ORDER BY score DESC').iterate() as Iterable<{ lexentry: string | null; sense: string | null; written_rep: string; trans_list: string; score: number }>) {
    const key = normalize(r.written_rep, from)
    if (!key) continue
    const list = [...new Set(r.trans_list.split(' | ').map(plain).map(simple).filter((x) => x && x.length <= 60))].slice(0, 4)
    const all = senses.get(key) ?? []
    if (!list.length || all.length >= 12) continue
    all.push({ pos: /__([^_]+)__\d+$/.exec(r.lexentry ?? '')?.[1] ?? '', sense: (r.sense ?? '').slice(0, 80), list, score: Math.round(r.score) })
    senses.set(key, all)
  }
  src.close()
  fs.rmSync(folder, { recursive: true })
  const put = db.prepare('INSERT OR REPLACE INTO entry (pair, word, senses) VALUES (?, ?, ?)')
  db.exec('BEGIN')
  for (const [word, list] of senses) put.run(pair, word, JSON.stringify(list.map((s) => [s.pos, s.sense, s.list, s.score])))
  db.exec('COMMIT')
  console.log(`  dictionary ${pair}: ${senses.size} words`)
}

/** Chinese is taught in simplified characters, while the sources mix both kinds. */
export function simplifier(db: DatabaseSync): (text: string) => string {
  const table = new Map((db.prepare('SELECT old, new FROM simple').all() as { old: string; new: string }[]).map((r) => [r.old, r.new]))
  return (text) => [...text].map((c) => table.get(c) ?? c).join('')
}
/** Which simplified character stands for a traditional one, counted over all entries of CC-CEDICT. */
async function characters(db: DatabaseSync): Promise<void> {
  if (db.prepare('SELECT 1 FROM simple LIMIT 1').get()) return
  const raw = await get(CEDICT)
  if (!raw) return
  const votes = new Map<string, Map<string, number>>()
  for (const line of gunzipSync(raw).toString('utf8').split('\n')) {
    const m = /^(\S+) (\S+) \[/.exec(line)
    const [a, b] = [[...(m?.[1] ?? '')], [...(m?.[2] ?? '')]]
    if (a.length === b.length) a.forEach((c, i) => { const v = votes.get(c) ?? new Map<string, number>(); v.set(b[i]!, (v.get(b[i]!) ?? 0) + 1); votes.set(c, v) })
  }
  const put = db.prepare('INSERT INTO simple (old, new) VALUES (?, ?)')
  db.exec('BEGIN')
  let n = 0
  // 乾 and 著 stay in some words; the commoner way decides.
  for (const [c, v] of votes) { const best = [...v].sort((x, y) => y[1] - x[1])[0]![0]; if (best !== c) { put.run(c, best); n++ } }
  db.exec('COMMIT')
  console.log(`  simplified characters: ${n}`)
}

async function readings(db: DatabaseSync): Promise<void> {
  const have = (lang: string) => db.prepare('SELECT 1 FROM reading WHERE lang = ? LIMIT 1').get(lang)
  const put = db.prepare('INSERT OR IGNORE INTO reading (lang, word, text) VALUES (?, ?, ?)')
  if (!have('zh')) {
    const raw = await get(CEDICT)
    if (raw) {
      db.exec('BEGIN')
      let n = 0
      for (const line of gunzipSync(raw).toString('utf8').split('\n')) {
        const m = /^(\S+) (\S+) \[([^\]]+)\]/.exec(line)
        // Surnames are listed first and written with a capital letter.
        if (!m || /^[A-Z]/.test(m[3]!)) continue
        for (const w of new Set([m[1]!, m[2]!])) { put.run('zh', w, pinyin(m[3]!)); n++ }
      }
      db.exec('COMMIT')
      console.log(`  readings zh: ${n}`)
    }
  }
  if (!have('ja-all')) {
    db.prepare("DELETE FROM reading WHERE lang = 'ja'").run()
    const rel = await get('https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest')
    const url = /"browser_download_url":\s*"([^"]+jmdict-eng-common[^"]+\.json\.tgz)"/.exec(rel?.toString('utf8') ?? '')?.[1]
    const raw = url ? await get(url) : null
    if (raw) {
      // A tar archive with one file: a 512-byte header, then the contents.
      const tar = gunzipSync(raw)
      const size = Number.parseInt(tar.toString('latin1', 124, 136).replace(/\0.*$/, '').trim(), 8)
      const data = JSON.parse(tar.toString('utf8', 512, 512 + size)) as { words: { kanji: { text: string; common: boolean }[]; kana: { text: string; common: boolean; appliesToKanji: string[] }[]; sense?: { partOfSpeech?: string[] }[] }[] }
      // 人 is ひと, and じん only at the end of other words.
      const affix = (w: typeof data.words[0]) => Number((w.sense ?? []).every((s) => (s.partOfSpeech ?? []).every((p) => /suf|pref|ctr/.test(p))))
      data.words.sort((a, b) => affix(a) - affix(b))
      const every = new Map<string, Set<string>>()
      db.exec('BEGIN')
      let n = 0
      for (const w of data.words) for (const k of w.kanji) {
        const kana = w.kana.filter((x) => x.appliesToKanji.includes('*') || x.appliesToKanji.includes(k.text)).sort((a, b) => Number(b.common) - Number(a.common))[0]
        if (kana) { put.run('ja', k.text, kana.text); n++ }
        for (const x of w.kana) if (x.appliesToKanji.includes('*') || x.appliesToKanji.includes(k.text)) every.set(k.text, (every.get(k.text) ?? new Set()).add(x.text))
      }
      // 空 is そら and から: shown is one, right are all.
      for (const [w, list] of every) if (list.size > 1) put.run('ja-all', w, [...list].join(' '))
      db.exec('COMMIT')
      console.log(`  readings ja: ${n}`)
    }
  }
}

const TONES: Record<string, string> = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }
/** "ni3 hao3" becomes "nǐ hǎo". */
export function pinyin(s: string): string {
  return s.toLowerCase().split(' ').map((syl) => {
    const m = /^([a-zü:]+)([1-5])$/.exec(syl)
    if (!m) return syl
    const body = m[1]!.replace(/u:/g, 'ü').replace(/v/g, 'ü')
    const tone = Number(m[2])
    if (tone === 5) return body
    const at = /[ae]/.test(body) ? body.search(/[ae]/) : body.includes('ou') ? body.indexOf('o') : body.search(/[iouü](?=[^iouü]*$)/)
    return at < 0 ? body : body.slice(0, at) + TONES[body[at]!]![tone - 1] + body.slice(at + 1)
  }).join(' ')
}

// Every file is tried several times, which without a connection would go on for hours.
try { await fetch('https://raw.githubusercontent.com', { method: 'HEAD', signal: AbortSignal.timeout(30_000) }) } catch {
  console.error('raw.githubusercontent.com cannot be reached. Check the internet connection and whether a proxy, VPN or firewall is in the way, then run "npm run data" again: what has been downloaded is kept.')
  process.exit(1)
}
const only = process.argv.slice(2)
const codes = LANGUAGES.map((l) => l.code).filter((c) => !only.length || only.includes(c))
fs.mkdirSync(path.join(LANG_DATA, 'lexicon'), { recursive: true })
console.log(`Loading language data into ${LANG_DATA}`)
const db = new DatabaseSync(path.join(LANG_DATA, 'dict.db'))
db.exec(`PRAGMA journal_mode = MEMORY; PRAGMA synchronous = OFF;
  CREATE TABLE IF NOT EXISTS entry (pair TEXT NOT NULL, word TEXT NOT NULL, senses TEXT NOT NULL, PRIMARY KEY (pair, word)) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS reading (lang TEXT NOT NULL, word TEXT NOT NULL, text TEXT NOT NULL, PRIMARY KEY (lang, word)) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS simple (old TEXT PRIMARY KEY, new TEXT NOT NULL) WITHOUT ROWID;`)
await characters(db)
/** BASES=pl,ko loads what a language needs while its texts are still being written. */
const bases = process.env.BASES?.split(',') ?? UI_LANGS as string[]
// Which pairs exist is up to WikDict. It has none with Arabic, so these come from Wiktionary itself.
for (const to of bases) for (const c of codes) if (c !== to) await dictionary(c, to, db)
// Both directions are built together, whether Arabic is learned or words are translated into it.
if (codes.includes('ar') || bases.includes('ar')) await arabicDictionary(LANG_DATA, db, codes.includes('ar') ? bases : codes)
// The languages words are translated into come first: every course needs them.
for (const c of [...codes].sort((a, b) => Number(bases.includes(b)) - Number(bases.includes(a)))) await lexicon(c, db)
await readings(db)
db.exec('CREATE INDEX IF NOT EXISTS reading_text ON reading (lang, text)')
tidy(LANG_DATA)
db.close()
console.log('Done.')
// The phrases come last, with the same languages: they need the table of characters built above.
process.exitCode = spawnSync(process.execPath, [...process.execArgv, path.join(import.meta.dirname, 'fetch-phrases.ts'), ...only], { stdio: 'inherit' }).status ?? 1
