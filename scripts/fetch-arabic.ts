// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Arabic for scripts/fetch-data.ts. WikDict has no Arabic, so the translations, the dictionary forms
// and the inflected ones come straight from eight editions of Wiktionary, as extracted by kaikki.org.
// The files are read as they arrive, and only the few lines about Arabic are kept.
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { Readable } from 'node:stream'
import { createGunzip } from 'node:zlib'
import type { DatabaseSync } from 'node:sqlite'
import { ARABIC_MARKS, normalize } from '../shared/text.ts'
import { replaceFile } from '../server/files.ts'

const KAIKKI = 'https://kaikki.org'
const EDITIONS = ['en', 'de', 'fr', 'es', 'it', 'ru', 'ja', 'zh']
/** Reading of the table `reading` that leads from "كتب" to "يكتب", the form words are taught in. */
const PRESENT = 'ar-present'

interface Raw { word?: string; pos?: string; lang_code?: string; translations?: RawTr[]; senses?: RawSense[]; forms?: { form: string; tags?: string[] }[] }
interface RawTr { lang_code?: string; code?: string; word?: string; sense?: string | number; tags?: string[] }
interface RawSense { glosses?: string[]; tags?: string[]; form_of?: unknown; alt_of?: unknown; translations?: RawTr[] }
/** A word of another language with its Arabic translations: meaning, word, marks. */
interface Line { w: string; p: string; t: [string, string, string[]][] }
/** An Arabic word: meanings in English, inflected forms, the present of a verb. */
interface Entry { w: string; p: string; en: string[][]; forms: string[]; now: string | null }

const bare = (s: string) => s.replace(ARABIC_MARKS, '').replace(/ٱ/g, 'ا').replace(/\s+/g, ' ').trim()
const ARABIC = /^[\p{Script=Arabic}\s]+$/u

async function* lines(url: string): AsyncGenerator<string> {
  const res = await fetch(url)
  if (!res.ok || !res.body) throw new Error(`status ${res.status}: ${url}`)
  yield* readline.createInterface({ input: Readable.fromWeb(res.body as never).pipe(createGunzip()), crlfDelay: Infinity })
}
/** Runs `pick` over a download once and keeps its answers in a small file next to the dictionary. */
async function gather<T>(file: string, url: string, pick: (line: string) => T | null): Promise<T[]> {
  if (!fs.existsSync(file)) {
    const out: string[] = []
    for await (const line of lines(url)) { const x = pick(line); if (x) out.push(JSON.stringify(x)) }
    fs.writeFileSync(`${file}.tmp`, out.join('\n'))
    replaceFile(`${file}.tmp`, file)
  }
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as T)
}

const translated = (code: string) => (line: string): Line | null => {
  if (!line.includes('"ar"') || !line.includes('"translations"')) return null
  const e = JSON.parse(line) as Raw
  if (e.lang_code !== code || !e.word) return null
  const all = [...(e.translations ?? []), ...(e.senses ?? []).flatMap((s) => (s.translations ?? []).map((t) => ({ sense: s.glosses?.[0], ...t })))]
  const t = all.filter((x) => (x.lang_code ?? x.code) === 'ar' && x.word).map((x): [string, string, string[]] => [String(x.sense ?? ''), x.word!, x.tags ?? []])
  return t.length ? { w: e.word, p: e.pos ?? '', t } : null
}

/** "to write, to compose (a letter); to draft" gives "write", "compose", "draft". */
export const glossWords = (gloss: string): string[] =>
  gloss.replace(/\([^)]*\)/g, '').replace(/^[^:]{0,30}:/, '').split(/[,;]/).map((x) => x.replace(/^\s*(?:to|an?|the)\s+/i, '').replace(/[.\s]+$/, '').trim()).filter((x) => x && x.split(' ').length <= 3 && /^[\p{L}\p{M}' -]+$/u.test(x)).slice(0, 4)

const SKIP = new Set(['form-of', 'alt-of', 'no-gloss', 'obsolete', 'archaic', 'misspelling'])
/** Words of their own, although the table of a verb lists them. */
const OTHER_WORD = new Set(['romanization', 'table-tags', 'inflection-template', 'participle', 'noun-from-verb', 'class'])
function arabic(line: string): Entry | null {
  const e = JSON.parse(line) as Raw
  const w = bare(e.word ?? '')
  if (!w || !ARABIC.test(w)) return null
  const senses = (e.senses ?? []).filter((s) => s.glosses?.length && !s.form_of && !s.alt_of && !(s.tags ?? []).some((t) => SKIP.has(t)))
  if (!senses.length) return null
  const en = senses.map((s) => glossWords(s.glosses!.at(-1)!)).filter((x) => x.length).slice(0, 8)
  const forms = [...new Set((e.forms ?? []).filter((f) => !(f.tags ?? []).some((t) => OTHER_WORD.has(t))).map((f) => bare(f.form)).filter((f) => f !== w && /^\p{Script=Arabic}{2,}$/u.test(f)))]
  const now = e.pos === 'verb' ? bare((e.forms ?? []).find((f) => f.tags?.join() === 'non-past')?.form ?? '') || null : null
  return { w, p: e.pos ?? '', en, forms, now: now && /^\p{Script=Arabic}{3,}$/u.test(now) ? now : null }
}

const words = (dir: string) => gather<Entry>(path.join(dir, 'arabic-ar.jsonl'), `${KAIKKI}/dictionary/Arabic/kaikki.org-dictionary-Arabic.jsonl.gz`, arabic)

type Sense = [pos: string, about: string, list: string[], score: number]

export async function arabicDictionary(dir: string, db: DatabaseSync, only: string[]): Promise<void> {
  const codes = EDITIONS.filter((c) => only.includes(c))
  if (!codes.length || codes.every((c) => db.prepare('SELECT 1 FROM entry WHERE pair = ? LIMIT 1').get(`${c}|ar`))) return
  const own = await words(dir)
  // Schoolbooks and the services teach verbs as "يكتب", Wiktionary lists them as "كتب".
  const now = new Map<string, string>()
  for (const e of own) if (e.now && !now.has(e.w)) now.set(e.w, e.now)
  const present = (w: string, pos: string) => (pos === 'verb' ? now.get(w) ?? w : w)
  const put = db.prepare('INSERT OR REPLACE INTO entry (pair, word, senses) VALUES (?, ?, ?)')
  const save = (pair: string, all: Map<string, Sense[]>) => {
    db.exec('BEGIN')
    for (const [w, list] of all) put.run(pair, w, JSON.stringify(list.slice(0, 12)))
    db.exec('COMMIT')
    console.log(`  dictionary ${pair}: ${all.size} words`)
  }
  db.exec('BEGIN')
  const read = db.prepare('INSERT OR REPLACE INTO reading (lang, word, text) VALUES (?, ?, ?)')
  for (const [w, n] of now) read.run(PRESENT, w, n)
  db.exec('COMMIT')

  for (const code of codes) {
    const there = new Map<string, Sense[]>()
    const back = new Map<string, Sense[]>()
    const add = (all: Map<string, Sense[]>, key: string, s: Sense) => { const list = all.get(key) ?? []; if (!list.some((x) => x[2].join() === s[2].join())) list.push(s); all.set(key, list) }
    if (code === 'en') for (const e of own) for (const g of e.en) for (const key of new Set([e.w, present(e.w, e.p)])) add(back, normalize(key, 'ar'), [e.p, '', g, 120])
    const url = code === 'en' ? `${KAIKKI}/dictionary/English/kaikki.org-dictionary-English.jsonl.gz` : `${KAIKKI}/${code}wiktionary/raw-wiktextract-data.jsonl.gz`
    for (const l of await gather<Line>(path.join(dir, `arabic-${code}.jsonl`), url, translated(code))) {
      const key = normalize(l.w, code)
      const about = new Map<string, string[]>()
      for (const [meaning, raw, tags] of l.t) {
        const sense = String(meaning)
        const w = present(bare(raw), l.p)
        // Dialects, plurals and "a Japanese woman" next to "a Japanese man" are not what a dictionary would teach first.
        if (!w || w.length > 40 || !ARABIC.test(w) || tags.some((t) => /-Arabic$|^plural$|^dual$/.test(t))) continue
        const list = about.get(sense) ?? []
        if (!list.includes(w) && !list.includes(w.replace(/ة$/, ''))) list.push(w)
        about.set(sense, list)
      }
      for (const [sense, list] of about) if (list.length && key) {
        add(there, key, [l.p, sense.slice(0, 80), list.slice(0, 4), 110])
        if (l.w.length <= 40) for (const w of list) add(back, normalize(w, 'ar'), [l.p, sense.slice(0, 80), [l.w], 100])
      }
    }
    save(`${code}|ar`, there)
    save(`ar|${code}`, back)
  }
}

/**
 * Dictionary forms for every inflected one, "=" standing for the word itself. A verb is found under
 * its past and its present; both count as dictionary forms.
 */
export async function arabicForms(dir: string): Promise<Map<string, Set<string>>> {
  const out = new Map<string, Set<string>>()
  const add = (w: string, base: string) => { const s = out.get(w) ?? new Set<string>(); s.add(base); out.set(w, s) }
  for (const e of await words(dir)) {
    const w = normalize(e.w, 'ar')
    if (w.includes(' ')) continue
    const base = e.now ? normalize(e.now, 'ar') : w
    add(w, '=')
    add(base, '=')
    if (w !== base) add(w, base)
    for (const f of e.forms) { const n = normalize(f, 'ar'); if (n !== base && n !== w && !n.includes(' ')) add(n, base) }
  }
  return out
}
/** The small files are needed only until everything has been built. */
export function tidy(dir: string): void { for (const c of ['ar', ...EDITIONS]) fs.rmSync(path.join(dir, `arabic-${c}.jsonl`), { force: true }) }
