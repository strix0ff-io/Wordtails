// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync, type StatementSync } from 'node:sqlite'
import { migrate } from './migrations.ts'
import { removeFile, replaceFile } from './files.ts'

/** Version 0. Later changes belong into migrations.ts. */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL, tz TEXT NOT NULL DEFAULT 'UTC',
  created_at INTEGER NOT NULL, onboarded INTEGER NOT NULL DEFAULT 0, goal INTEGER NOT NULL DEFAULT 20,
  theme TEXT NOT NULL DEFAULT 'auto', sound INTEGER NOT NULL DEFAULT 1, listening INTEGER NOT NULL DEFAULT 1,
  reminder INTEGER NOT NULL DEFAULT 1, reminder_hour INTEGER NOT NULL DEFAULT 19, last_reminder TEXT,
  chat_ok INTEGER NOT NULL DEFAULT 0, course_id INTEGER,
  streak INTEGER NOT NULL DEFAULT 0, best_streak INTEGER NOT NULL DEFAULT 0, last_day TEXT, freezes INTEGER NOT NULL DEFAULT 0,
  buttons INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0,
  stats TEXT NOT NULL DEFAULT '{}', owned TEXT NOT NULL DEFAULT '[]', outfits TEXT NOT NULL DEFAULT '{}', notice TEXT
) STRICT;
CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, lang TEXT NOT NULL, base TEXT NOT NULL,
  created_at INTEGER NOT NULL, path_pos INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0, UNIQUE (user_id, lang)
) STRICT;
CREATE TABLE IF NOT EXISTS words (
  id INTEGER PRIMARY KEY, course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  term TEXT NOT NULL, norm TEXT NOT NULL, translations TEXT NOT NULL, example TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL,
  stability REAL NOT NULL DEFAULT 0, difficulty REAL NOT NULL DEFAULT 0, reps INTEGER NOT NULL DEFAULT 0, lapses INTEGER NOT NULL DEFAULT 0,
  last_review INTEGER, due INTEGER, unit INTEGER, seen INTEGER NOT NULL DEFAULT 0, right_count INTEGER NOT NULL DEFAULT 0,
  learned INTEGER NOT NULL DEFAULT 0, forgotten INTEGER NOT NULL DEFAULT 0, UNIQUE (course_id, norm)
) STRICT;
CREATE INDEX IF NOT EXISTS words_due ON words (course_id, due);
CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, payload TEXT NOT NULL, created_at INTEGER NOT NULL,
  finished_at INTEGER, result TEXT
) STRICT;
CREATE INDEX IF NOT EXISTS lessons_user ON lessons (user_id, created_at);
CREATE TABLE IF NOT EXISTS days (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, day TEXT NOT NULL, xp INTEGER NOT NULL DEFAULT 0,
  lessons INTEGER NOT NULL DEFAULT 0, frozen INTEGER NOT NULL DEFAULT 0, quests TEXT, goal_paid INTEGER NOT NULL DEFAULT 0,
  answers INTEGER NOT NULL DEFAULT 0, right_answers INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, day)
) STRICT;
CREATE TABLE IF NOT EXISTS achievements (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, key TEXT NOT NULL, tier INTEGER NOT NULL, at INTEGER NOT NULL,
  PRIMARY KEY (user_id, key)
) STRICT;
CREATE TABLE IF NOT EXISTS suggestions (key TEXT PRIMARY KEY, value TEXT NOT NULL, at INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS bot_messages (chat_id INTEGER NOT NULL, message_id INTEGER NOT NULL, at INTEGER NOT NULL, button TEXT NOT NULL, PRIMARY KEY (chat_id, message_id)) STRICT;
CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
`

export type Db = DatabaseSync

export function openDb(file: string): Db {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  // A single process owns the file. The exclusive lock also lets WAL work without shared memory,
  // which network-mounted folders do not support reliably.
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA locking_mode = EXCLUSIVE; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON')
  db.exec(SCHEMA)
  migrate(db)
  // Every query of the app asks for its statement anew. Thousands of forgotten ones pile up, and
  // when the garbage collector gets to them it stops the server for a fifth of a second.
  const prepare = db.prepare.bind(db)
  const ready = new Map<string, StatementSync>()
  db.prepare = (sql: string) => {
    let s = ready.get(sql)
    if (!s) {
      if (ready.size > 500) ready.clear()
      ready.set(sql, s = prepare(sql))
    }
    return s
  }
  return db
}

let depth = 0
/** Runs `fn` in a transaction; nested calls join the outer one. */
export function tx<T>(db: Db, fn: () => T): T {
  if (depth > 0) return fn()
  db.exec('BEGIN IMMEDIATE')
  depth++
  try {
    const r = fn()
    db.exec('COMMIT')
    return r
  } catch (e) {
    // A full disk ends the transaction by itself; the first error is the one that matters.
    try { db.exec('ROLLBACK') } catch { /* there is none any more */ }
    throw e
  } finally { depth-- }
}

/** One consistent copy per day, the last seven are kept. */
export function backup(db: Db, dir: string, day: string): void {
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `app-${day}.db`)
  if (fs.existsSync(file)) return
  // Under another name until it is complete: half a copy must not stand in for a whole one.
  const part = `${file}.tmp`
  removeFile(part)
  db.prepare('VACUUM INTO ?').run(part)
  replaceFile(part, file)
  for (const f of fs.readdirSync(dir).filter((x) => /^app-.*\.db$/.test(x)).sort().slice(0, -7)) removeFile(path.join(dir, f))
}
