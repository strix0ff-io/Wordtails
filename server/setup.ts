// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Puts the parts of the server together. Shared by the production entry and the development one.
import path from 'node:path'
import { LANG_DATA, VOICE_DATA } from './config.ts'
import { openDb } from './db.ts'
import { Dictionary } from './dictionary.ts'
import { HealthLog } from './health.ts'
import { Lexicon } from './lexicon.ts'
import { Finder } from './lookup.ts'
import { Phrases } from './phrases.ts'
import { Store } from './store.ts'
import { Speech } from './tts.ts'
import { Piper } from './voice.ts'

export function createStore(data: string, sounds: string, now: () => number = Date.now): Store {
  const db = openDb(path.join(data, 'app.db'))
  const lexicon = new Lexicon(LANG_DATA)
  const health = new HealthLog(path.join(data, 'health.json'))
  const finder = new Finder(db, { lexicon, health, dictionary: new Dictionary(LANG_DATA), phrases: new Phrases(LANG_DATA, db, fetch, health) })
  const store = new Store(db, new Speech(sounds, fetch, new Piper(VOICE_DATA), health), async (q, from, to) => {
    const r = await finder.translations(q, from, to)
    if (r.failed) throw new Error('no service answered')
    // Lists and messages are saved without anybody looking: there a guess is worse than no answer.
    return r.unsure ? [] : r.list
  }, now, lexicon, finder)
  store.health = health
  return store
}
