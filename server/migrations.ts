// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { DatabaseSync } from 'node:sqlite'
import { repairLetters } from '../shared/lookalikes.ts'
import { normalize } from '../shared/text.ts'

// Changes to the schema since the first release. `SCHEMA` in db.ts describes version 0 and stays
// as it was: a column added there would never reach a database that already exists. Every step
// runs once, in one transaction with its number, so it either completes or changes nothing.
// Only add to the end. New columns need a default, so that the previous release can still run.

type Step = string | ((db: DatabaseSync) => void)

interface Spelling { term: string; norm: string; translations: string; alts: string }
/**
 * Repairs look-alike letters of other alphabets in the words of one course and returns the words
 * that have changed. A word whose repaired form is on the list already stays as it is.
 */
function respell<T extends Spelling>(words: T[], lang: string, base: string): T[] {
  const taken = new Set(words.map((w) => w.norm))
  return words.flatMap((w) => {
    const term = repairLetters(w.term, lang)
    const norm = term === w.term ? w.norm : normalize(term, lang)
    if (norm !== w.norm && taken.has(norm)) return []
    /** Two spellings of one answer may have become the same, or an accepted one the word itself. */
    const list = (json: string, code: string, seen: string[]) => {
      const old = JSON.parse(json) as string[]
      const now = old.map((x) => repairLetters(x, code))
      if (norm === w.norm && now.every((x, i) => x === old[i])) return json
      return JSON.stringify(now.filter((x) => { const n = normalize(x, code); return !seen.includes(n) && seen.push(n) }))
    }
    const next = { ...w, term, norm, translations: list(w.translations, base, []), alts: list(w.alts, lang, [norm]) }
    if (next.term === w.term && next.translations === w.translations && next.alts === w.alts) return []
    taken.add(norm)
    return [next]
  })
}

export const MIGRATIONS: Step[] = [
  // 1: answers the user vouched for, lessons left half-way, courses that can be brought back
  `ALTER TABLE words ADD COLUMN alts TEXT NOT NULL DEFAULT '[]';
   ALTER TABLE lessons ADD COLUMN settled TEXT;
   CREATE TABLE deleted_courses (
     id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, lang TEXT NOT NULL, words INTEGER NOT NULL,
     deleted_at INTEGER NOT NULL, data TEXT NOT NULL
   ) STRICT;
   CREATE INDEX deleted_courses_user ON deleted_courses (user_id, deleted_at);`,
  // 2: richer words and the messages under which the bot offers to change a word
  `ALTER TABLE words ADD COLUMN example_tr TEXT NOT NULL DEFAULT '';
   ALTER TABLE words ADD COLUMN example_src TEXT NOT NULL DEFAULT '';
   ALTER TABLE words ADD COLUMN reading TEXT NOT NULL DEFAULT '';
   ALTER TABLE words ADD COLUMN enriched INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE words ADD COLUMN next_up INTEGER NOT NULL DEFAULT 0;
   CREATE TABLE bot_cards (
     chat_id INTEGER NOT NULL, message_id INTEGER NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (chat_id, message_id)
   ) STRICT;`,
  // 3: what helps with a stubborn word: an association, a pause, and what it was mixed up with
  `ALTER TABLE words ADD COLUMN note TEXT NOT NULL DEFAULT '';
   ALTER TABLE words ADD COLUMN snoozed_until INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE words ADD COLUMN mistakes TEXT NOT NULL DEFAULT '[]';`,
  // 4: a lost streak that can be won back, a path that remembers what it became, limits for easy earnings
  `ALTER TABLE users ADD COLUMN repair TEXT;
   ALTER TABLE users ADD COLUMN seen_day TEXT;
   ALTER TABLE users ADD COLUMN goal_asked INTEGER NOT NULL DEFAULT 0;
   UPDATE users SET goal_asked = 1 WHERE onboarded = 1;
   ALTER TABLE courses ADD COLUMN path_log TEXT NOT NULL DEFAULT '{}';
   ALTER TABLE days ADD COLUMN idle INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE days ADD COLUMN haggle INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE days ADD COLUMN chests INTEGER NOT NULL DEFAULT 0;`,
  // 5: the story, a streak kept together with a friend, lists to share, limits on new sound
  `ALTER TABLE users ADD COLUMN scenes TEXT NOT NULL DEFAULT '[]';
   ALTER TABLE days ADD COLUMN voiced INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE days ADD COLUMN grown INTEGER NOT NULL DEFAULT 0;
   CREATE TABLE friends (
     user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, friend_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, since TEXT NOT NULL, best INTEGER NOT NULL DEFAULT 0
   ) STRICT;
   CREATE TABLE shares (
     token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL
   ) STRICT;
   CREATE INDEX shares_user ON shares (user_id, kind, at);`,
  // 6: numbers of courses and words that are never given out twice, and messages to the bot that
  // survive a crash. The start leaves a gap, because nobody knows what has been deleted before.
  `CREATE TABLE ids (name TEXT PRIMARY KEY, last INTEGER NOT NULL) STRICT;
   INSERT INTO ids SELECT 'courses', 1000 + MAX(COALESCE((SELECT MAX(id) FROM courses), 0), COALESCE((SELECT MAX(id) FROM deleted_courses), 0));
   INSERT INTO ids SELECT 'words', 1000 + MAX(COALESCE((SELECT MAX(id) FROM words), 0), COALESCE((SELECT MAX(json_extract(w.value, '$.id')) FROM deleted_courses d, json_each(d.data, '$.words') w), 0));
   CREATE TABLE bot_updates (id INTEGER PRIMARY KEY, data TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0) STRICT;`,
  // 7: words with look-alike letters of another alphabet, such as a Cyrillic "c" in "completely"
  (db) => {
    const write = db.prepare('UPDATE words SET term = ?, norm = ?, translations = ?, alts = ? WHERE id = ?')
    for (const c of db.prepare('SELECT id, lang, base FROM courses').all() as { id: number; lang: string; base: string }[]) {
      const words = db.prepare('SELECT id, term, norm, translations, alts FROM words WHERE course_id = ? ORDER BY id').all(c.id) as unknown as (Spelling & { id: number })[]
      for (const w of respell(words, c.lang, c.base)) write.run(w.term, w.norm, w.translations, w.alts, w.id)
    }
    // A deleted course can still be brought back.
    for (const d of db.prepare("SELECT id, data FROM deleted_courses WHERE json_extract(data, '$.course.base') IS NOT NULL").all() as { id: number; data: string }[]) {
      const data = JSON.parse(d.data) as { course: { lang: string; base: string }; words: (Spelling & { id: number })[] }
      const better = new Map(respell(data.words, data.course.lang, data.course.base).map((w) => [w.id, w]))
      if (better.size) db.prepare('UPDATE deleted_courses SET data = ? WHERE id = ?').run(JSON.stringify({ ...data, words: data.words.map((w) => better.get(w.id) ?? w) }), d.id)
    }
  },
]

export const schemaVersion = (db: DatabaseSync): number => (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version

export function migrate(db: DatabaseSync, steps: Step[] = MIGRATIONS): void {
  for (let v = schemaVersion(db); v < steps.length; v++) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const step = steps[v]!
      if (typeof step === 'string') db.exec(step); else step(db)
      db.exec(`PRAGMA user_version = ${v + 1}`)
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
}
