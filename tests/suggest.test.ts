// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import './offline.ts'
import assert from 'node:assert/strict'
import path from 'node:path'
import { test } from 'node:test'
import { openDb } from '../server/db.ts'
import type { Dictionary } from '../server/dictionary.ts'
import { Lexicon } from '../server/lexicon.ts'
import { Finder } from '../server/lookup.ts'

const json = (x: unknown) => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } })
const google = (main: string, dict: string[] = [], more: object = {}) => json({ sentences: [{ trans: main }], dict: dict.length ? [{ entry: dict.map((word, i) => ({ word, score: 0.5 / (i + 1) })) }] : undefined, spell: {}, ...more })
const memory = (list: [string, string, number][]) => json({ responseStatus: 200, matches: list.map(([segment, translation, quality]) => ({ segment, translation, quality, match: 1 })) })
const net = (g: () => Response, m: () => Response) => (async (u: string) => (String(u).includes('google') ? g() : m())) as unknown as typeof fetch
const down = () => new Response('no', { status: 500 })
const finder = (fetcher: typeof fetch, db = openDb(':memory:'), dictionary: Dictionary | null = null) => {
  const f = new Finder(db, { fetcher, dictionary, lexicon: new Lexicon(path.join(import.meta.dirname, 'fixtures', dictionary ? 'talk' : ''), 0) })
  f.pause = 1
  return f
}
/** An offline dictionary that knows these. */
const knows = (entries: Record<string, string[]>) => ({ senses: (w: string, from: string, to: string) => { const list = entries[`${w.toLowerCase()}|${from}|${to}`]; return list ? [{ pos: 'Substantiv', about: '', list, score: 100 }] : [] }, read: () => null }) as unknown as Dictionary
const list = async (f: Finder, q: string, from = 'es', to = 'ru') => (await f.translations(q, from, to)).list

test('a second translation needs a second source', async () => {
  const f = finder(net(() => google('котёнок', ['котёнок', 'котик', 'киска']), () => memory([['gatito', 'KOSHKA', 80], ['gatito', 'Хип Кот', 0], ['Gatito', 'Котик.', 74], ['gatitos', 'котята', 80]])))
  assert.deepEqual(await list(f, 'Gatito'), ['котёнок', 'котик'])
})
test('a form of a word that is suggested already is not another meaning', async () => {
  // "банка" is a jar, and also "of the bank".
  const f = finder(net(() => google('банк', ['банка', 'банк', 'берег']), () => memory([['bank', 'банка', 80], ['bank', 'берега', 80], ['bank', 'берег', 80], ['bank', 'банк', 90]])))
  assert.deepEqual(await list(f, 'bank', 'en'), ['банк', 'берег'])
})
test('notes of translators and oblique cases are dropped', async () => {
  const f = finder(net(() => google('ходил/а — ездил/а', ['счастья', 'счастье']), () => memory([['felicidad', 'счастья', 80], ['felicidad', 'счастье', 80]])))
  assert.deepEqual(await list(f, 'felicidad'), ['счастье'])
})
test('one service is enough, and partial answers are not cached', async () => {
  const db = openDb(':memory:')
  assert.deepEqual(await list(finder(net(down, () => memory([['gatito', 'котик', 0]])), db), 'gatito'), ['котик'])
  assert.deepEqual(await list(finder(net(() => google('котёнок'), () => memory([])), db), 'gatito'), ['котёнок'])
  // Now cached: works without any network.
  assert.deepEqual(await list(finder(net(down, down), db), 'gatito'), ['котёнок'])
})
test('with every service down there are no suggestions and no error', async () => {
  const fail = (async () => { throw new Error('offline') }) as unknown as typeof fetch
  assert.deepEqual(await list(finder(fail), 'zzz'), [])
  assert.deepEqual(await list(finder(fail), 'sol'), ['солнце'])
})
test('a misspelled word is questioned, a correct one is not', async () => {
  const f = finder(net(() => google('получать'), () => memory([])))
  assert.equal((await f.lookup('recieve', 'en', 'ru')).spelling, 'receive')
  assert.equal((await f.lookup('receive', 'en', 'ru')).spelling, null)
  assert.equal((await f.lookup('Recieve a letter', 'en', 'ru')).spelling, null) // capitalised words may be names
  assert.equal((await f.lookup('recieve a letter', 'en', 'ru')).spelling, 'receive a letter')
})
test('nouns get their article when the service agrees with the word', async () => {
  const f = finder((async (u: string) => {
    const q = new URL(u).searchParams.get('q')!
    return google(({ Schmetterling: 'butterfly', 'the butterfly': 'der Schmetterling', laufen: 'to run', Tor: 'gate', 'the gate': 'das Gatter' } as Record<string, string>)[q] ?? '?')
  }) as unknown as typeof fetch)
  assert.equal(await f.article('Schmetterling', 'de'), 'der Schmetterling')
  assert.equal(await f.article('laufen', 'de'), null)
  assert.equal(await f.article('Tor', 'de'), null)
  assert.equal(await f.article('der Hund', 'de'), null)
  assert.equal(await f.article('cat', 'en'), null)
})
test('readings: rules for Georgian and Armenian, the service for others', async () => {
  const f = finder(net(() => google('книга', [], { sentences: [{ trans: 'книга' }, { src_translit: 'Kitab' }] }), () => memory([])))
  assert.equal((await f.lookup('წიგნი', 'ka', 'ru')).reading, "ts'igni")
  assert.equal((await f.lookup('տուն', 'hy', 'ru')).reading, 'tun')
  assert.equal((await f.lookup('كتاب', 'ar', 'ru')).reading, 'kitab')
  assert.equal((await f.lookup('libro', 'es', 'ru')).reading, null)
})

test('a translation spelled like the word is accepted from a dictionary and not from an echo', async () => {
  const german = knows({ 'hand|de|en': ['hand'], 'warm|de|en': ['warm', 'hot'] })
  assert.equal((await list(finder(net(() => google('hand', ['public']), () => memory([['Hand', 'public', 90]])), undefined, german), 'Hand', 'de', 'en'))[0], 'hand')
  assert.equal((await list(finder(net(() => google('warm', ['hot', 'warm']), () => memory([['warm', 'hot', 90]])), undefined, german), 'warm', 'de', 'en'))[0], 'warm')
  // The dictionary of the service counts as well, its sentence engine does not.
  assert.deepEqual(await list(finder(net(() => google('computer', ['computer']), () => memory([]))), 'Computer', 'de', 'en'), ['computer'])
  assert.deepEqual(await list(finder(net(() => google('Qqzz'), () => memory([['Qqzz', 'Qqzz', 90]]))), 'Qqzz', 'de', 'en'), [])
})
test('a lost request is repeated; only when nobody answers the search has failed', async () => {
  let n = 0
  const f = finder(net(() => (n++ ? google('котёнок') : down()), () => memory([])))
  const r = await f.translations('gatito', 'es', 'ru')
  assert.deepEqual([r.list, r.failed, n], [['котёнок'], false, 2])
  assert.equal((await finder(net(down, down)).lookup('gatito', 'es', 'ru')).failed, true)
  assert.equal((await finder(net(down, () => memory([]))).lookup('gatito', 'es', 'ru')).failed, true)
  // Both have answered, and there is nothing.
  assert.equal((await finder(net(() => google(''), () => memory([]))).lookup('gatito', 'es', 'ru')).failed, false)
  let asked = 0
  await finder(net(() => { asked++; return new Response('', { status: 429 }) }, () => memory([]))).translations('gatito', 'es', 'ru')
  assert.equal(asked, 1) // somebody who says "too many" is not asked again at once
})
test('a word of the own language gets words of the other one', async () => {
  const f = finder((async (u: string) => {
    const q = new URL(u).searchParams
    return u.includes('google') ? google(q.get('sl') === 'ru' ? 'hare' : q.get('q') === 'spoon' ? 'Löffel' : 'заяц') : memory([])
  }) as unknown as typeof fetch, undefined, knows({}))
  const r = await f.lookup('заяц', 'en', 'ru')
  assert.deepEqual([r.own, r.suggestions, r.failed], [['hare'], [], false])
  assert.equal((await f.lookup('hare', 'en', 'ru')).own, null)
  // Both languages share an alphabet, so the word lists decide.
  assert.deepEqual((await f.lookup('spoon', 'de', 'en')).own, ['Löffel'])
  assert.equal((await f.lookup('Löffel', 'de', 'en')).own, null)
  assert.equal((await f.lookup('Hand', 'de', 'en')).own, null)
})
test('the same word gets the same answer whoever asks first, and names keep their capital', async () => {
  const db = openDb(':memory:')
  const ask = net(() => google('Ручка', ['ручка']), () => memory([]))
  assert.deepEqual(await list(finder(ask, db), 'Pen', 'en'), ['ручка'])
  assert.deepEqual(await list(finder(net(() => google('Arm'), () => memory([])), db), 'arm', 'en', 'de'), [])
  assert.deepEqual(await list(finder(net(() => google('рука'), () => memory([])), db), 'arm', 'de'), ['рука'])
  assert.deepEqual(await list(finder(net(() => google('бедный'), () => memory([])), db), 'Arm', 'de'), ['бедный'])
  assert.deepEqual(await list(finder(net(() => google('лондон'), () => memory([])), undefined, knows({ 'london|de|ru': ['Лондон'] })), 'London', 'de'), ['Лондон'])
  assert.deepEqual(await list(finder(net(() => google('Луна'), () => memory([])), undefined, knows({ 'mond|de|ru': ['Луна', 'луна'] })), 'Mond', 'de'), ['луна'])
})
test('nonsense has no article', async () => {
  assert.equal(await finder((async (u: string) => google(new URL(u).searchParams.get('q')!.replace('the ', 'die '))) as unknown as typeof fetch).article('qqzzxv', 'de'), null)
})
