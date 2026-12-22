// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { openDb, SCHEMA } from '../server/db.ts'
import { migrate, MIGRATIONS, schemaVersion } from '../server/migrations.ts'
import { Store } from '../server/store.ts'
import { Speech } from '../server/tts.ts'

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))

/** A database as the first release left it: one person with progress. */
function old(): string {
  const file = path.join(tmp(), 'app.db')
  const db = new DatabaseSync(file)
  db.exec(SCHEMA)
  db.exec(`INSERT INTO users (id, name, lang, tz, created_at, onboarded, course_id, streak, best_streak, last_day, freezes, buttons, xp, stats, owned, outfits)
      VALUES (7, 'A', 'ru', 'UTC', 1000, 1, 3, 12, 15, '2026-05-03', 1, 340, 900, '{"learned":2,"typed":40}', '["bow"]', '{"dog":{"neck":"bow"}}');
    INSERT INTO courses (id, user_id, lang, base, created_at, path_pos, xp) VALUES (3, 7, 'es', 'ru', 1000, 9, 900);
    INSERT INTO words (id, course_id, term, norm, translations, example, created_at, stability, difficulty, reps, lapses, last_review, due, unit, seen, right_count, learned)
      VALUES (11, 3, 'el perro', 'el perro', '["собака","пёс"]', 'El perro duerme.', 1000, 12.5, 5, 4, 1, ${Date.UTC(2026, 4, 1)}, ${Date.UTC(2026, 4, 9)}, 0, 9, 8, 1);
    INSERT INTO achievements (user_id, key, tier, at) VALUES (7, 'bestStreak', 2, 1000);
    INSERT INTO days (user_id, day, xp, lessons) VALUES (7, '2026-05-03', 20, 2);`)
  db.close()
  return file
}

test('a database of the first release gets every change and keeps its contents', () => {
  const file = old()
  const db = openDb(file)
  assert.equal(schemaVersion(db), MIGRATIONS.length)
  const store = new Store(db, new Speech(tmp()), async () => [], () => Date.UTC(2026, 4, 4, 9))
  const s = store.state(7)
  assert.deepEqual([s.streak.count, s.streak.best, s.streak.freezes, s.buttons, s.xp, s.owned, s.outfits, s.achievements], [12, 15, 1, 340, 900, ['bow'], { dog: { neck: 'bow' } }, { bestStreak: 2 }])
  const [w] = store.words(7, 3)
  assert.deepEqual([w!.term, w!.translations, w!.example, w!.reps, w!.lapses, w!.strength, w!.alts], ['el perro', ['собака', 'пёс'], 'El perro duerme.', 4, 1, 3, []])
  assert.equal(s.course!.pathPos, 9)
  db.close()
  // Opening it again changes nothing.
  const again = openDb(file)
  assert.equal(schemaVersion(again), MIGRATIONS.length)
  assert.deepEqual(again.prepare('SELECT COUNT(*) AS n FROM words').get(), Object.assign(Object.create(null), { n: 1 }))
})

test('a step that fails half-way leaves no trace', () => {
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE a (x INTEGER)')
  const steps = ['ALTER TABLE a ADD COLUMN y INTEGER', 'ALTER TABLE a ADD COLUMN z INTEGER; INSERT INTO missing VALUES (1)']
  assert.throws(() => migrate(db, steps))
  assert.equal(schemaVersion(db), 1)
  assert.deepEqual((db.prepare('PRAGMA table_info(a)').all() as { name: string }[]).map((c) => c.name), ['x', 'y'])
  migrate(db, [steps[0]!, 'ALTER TABLE a ADD COLUMN z INTEGER'])
  assert.equal(schemaVersion(db), 2)
})

test('numbers given out after the migration are new to everything that remembers old ones', () => {
  const db = new DatabaseSync(old())
  migrate(db, MIGRATIONS.slice(0, 5))
  db.exec(`INSERT INTO deleted_courses (id, user_id, lang, words, deleted_at, data) VALUES (40, 7, 'de', 1, 1, '${JSON.stringify({ course: { id: 40 }, words: [{ id: 77 }, { id: 5000 }] })}')`)
  migrate(db)
  const last = Object.fromEntries((db.prepare('SELECT name, last FROM ids').all() as { name: string; last: number }[]).map((r) => [r.name, r.last]))
  assert.ok(last.courses! > 40 && last.words! > 5000)
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM words').get() as { n: number }).n, 1)
  db.close()
})
