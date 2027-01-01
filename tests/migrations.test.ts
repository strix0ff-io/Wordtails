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

test('words with look-alike letters are repaired and lose nothing', () => {
  const db = new DatabaseSync(old())
  migrate(db, MIGRATIONS.slice(0, 6))
  db.exec("INSERT INTO courses (id, user_id, lang, base, created_at) VALUES (4, 7, 'en', 'ru', 1000), (5, 7, 'uk', 'en', 1000)")
  const add = db.prepare(`INSERT INTO words (id, course_id, term, norm, translations, alts, example, created_at, stability, difficulty, reps, lapses, last_review, due, unit, seen, right_count, learned, note, mistakes)
    VALUES (?, ?, ?, ?, ?, ?, 'An example.', 1000, 12.5, 5, 4, 1, 2000, 3000, 2, 9, 8, 1, 'mine', '[{"given":"x","type":"typeTerm","n":1,"at":1}]')`)
  const put = (id: number, course: number, term: string, translations: string[], alts: string[] = []) => add.run(id, course, term, term.toLowerCase(), JSON.stringify(translations), JSON.stringify(alts))
  // \u0441 is the Cyrillic "c", \u043E the "o", \u0430 the "a", \u0456 the "i".
  // The last letter of 25 looks like no Latin one.
  put(21, 4, '\u0421ompletely', ['c\u043E\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u043E', 'совершенно', 'полностью'], ['t\u043Etally', 'completely'])
  put(22, 4, 'cat', ['кот'])
  put(23, 4, '\u0441at', ['\u043Ao\u0442'])
  put(24, 4, 'h\u043Et', ['горячий'])
  put(25, 4, 'ho\u0442', ['жаркий'])
  put(26, 4, 'IT-отдел', ['USB-кабель'])
  put(27, 4, 'dog', ['co\u0431\u0430\u043A\u0430'])
  put(28, 5, '\u043Ai\u0442', ['\u0441at'])
  put(31, 4, 'b\u0430n\u0430na', ['банан'])
  put(32, 4, 'ban\u0430na', ['бананы'])
  const kept = { course: { id: 40, lang: 'en', base: 'ru' }, words: [{ id: 77, term: '\u0441ar', norm: '\u0441ar', translations: '["машина"]', alts: '[]', reps: 3 }, { id: 78, term: 'bus', norm: 'bus', translations: '["автобус"]', alts: '[]', reps: 1 }] }
  db.prepare("INSERT INTO deleted_courses (id, user_id, lang, words, deleted_at, data) VALUES (40, 7, 'en', 2, 1, ?)").run(JSON.stringify(kept))
  const rows = () => db.prepare('SELECT * FROM words ORDER BY id').all() as { id: number; term: string; norm: string; translations: string; alts: string }[]
  const before = rows()
  migrate(db)
  assert.equal(schemaVersion(db), MIGRATIONS.length)
  const after = rows()
  const changed = after.filter((w, i) => JSON.stringify(w) !== JSON.stringify(before[i])).map((w) => [w.id, w.term, w.norm, JSON.parse(w.translations), JSON.parse(w.alts)])
  assert.deepEqual(changed, [
    [21, 'Completely', 'completely', ['совершенно', 'полностью'], ['totally']],
    [24, 'hot', 'hot', ['горячий'], []],
    [27, 'dog', 'dog', ['собака'], []],
    [28, '\u043A\u0456\u0442', '\u043A\u0456\u0442', ['cat'], []],
    // The second spelling of "banana" finds the first one repaired and stays as it is.
    [31, 'banana', 'banana', ['банан'], []],
  ])
  // Nothing but the spelling has changed: the same numbers, progress, notes and examples.
  const rest = (list: object[]) => list.map((w) => ({ ...w, term: '', norm: '', translations: '', alts: '' }))
  assert.deepEqual(rest(after), rest(before))
  const data = JSON.parse((db.prepare('SELECT data FROM deleted_courses').get() as { data: string }).data) as typeof kept
  assert.deepEqual(data, { ...kept, words: [{ ...kept.words[0], term: 'car', norm: 'car' }, kept.words[1]] })
  db.close()
})
