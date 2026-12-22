// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { HealthLog, isBroken } from '../server/health.ts'
import { Speech, type LocalVoice } from '../server/tts.ts'
import { Piper, VOICES } from '../server/voice.ts'
import { getLanguage } from '../shared/languages.ts'

const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'))
const sound = new Uint8Array(900)
const works = (async () => new Response(sound, { headers: { 'content-type': 'audio/mpeg' } })) as typeof fetch
const blocked = (async () => new Response('<html>', { status: 429 })) as typeof fetch
const voice = (...langs: string[]): LocalVoice & { said: string[] } => { const said: string[] = []; return { said, has: (l) => langs.includes(l), say: async (_, text) => { said.push(text); return Buffer.from('RIFF-a-sound') } } }

test('the voice on this machine stands in when the service refuses', async () => {
  const own = voice('es', 'sl')
  const health = new HealthLog(null)
  const s = new Speech(dir(), blocked, own, health)
  assert.match((await s.get('es', 'sol'))!, /\.wav$/)
  assert.ok(s.ready('es', 'sol'))
  assert.equal(health.report.speech!.fail, 1)
  // After a refusal the service is left alone for a while.
  await s.get('es', 'luna')
  assert.equal(health.report.speech!.fail, 1)
  assert.deepEqual(own.said, ['sol', 'luna'])
  // No stand-in for this language: no sound, no error.
  assert.equal(await s.get('de', 'Haus'), null)
})

test('it is the only voice of languages the service does not speak, and the spare one elsewhere', async () => {
  const own = voice('sl', 'es')
  const s = new Speech(dir(), works, own)
  assert.equal(s.supports('sl'), true)
  assert.equal(s.supports('ka'), false)
  assert.match((await s.get('sl', 'hiša'))!, /\.wav$/)
  assert.match((await s.get('es', 'sol'))!, /\.mp3$/)
  assert.deepEqual(own.said, ['hiša'])
  assert.equal(new Speech(dir(), works).supports('sl'), false)
})

test('recordings are found again after a restart', async () => {
  const d = dir()
  await new Speech(d, works).get('es', 'sol')
  await new Speech(d, blocked, voice('sl')).get('sl', 'dan')
  const again = new Speech(d, blocked, voice('sl'))
  assert.ok(again.ready('es', 'sol') && again.ready('sl', 'dan') && !again.ready('es', 'mar'))
})

test('a service counts as broken after several failures in a row, not after one', async () => {
  const file = path.join(dir(), 'health.json')
  const h = new HealthLog(file, () => Date.UTC(2026, 0, 1))
  for (let i = 0; i < 10; i++) h.ok('google')
  h.fail('google', 'status 500')
  assert.equal(isBroken(h.report.google!), false)
  h.fail('google', 'status 500'); h.fail('google', 'status 429')
  assert.equal(isBroken(h.report.google!), true)
  h.ok('google')
  assert.equal(isBroken(h.report.google!), false)
  h.fail('speech', 'timeout')
  assert.equal(isBroken(h.report.speech!), true)
  assert.equal(h.report.google!.why, 'status 429')
})

test('without the files of a voice the language stays silent', async () => {
  const none = new Piper(dir())
  assert.equal(none.has('sl'), false)
  assert.equal(await none.say('sl', 'dan'), null)
  // Only languages the service does not speak, see the measurement in docs/DECISIONS.md.
  for (const lang of Object.keys(VOICES)) assert.equal(getLanguage(lang).tts, null)
})
