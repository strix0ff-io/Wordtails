// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// The real lesson with the real sound code, without a browser: the page below holds just enough of
// a document for Preact. A test decides when a recording arrives, and the clock stands still.
import './offline.ts'
import assert from 'node:assert/strict'
import path from 'node:path'
import { after, afterEach, before, beforeEach, mock, test } from 'node:test'
import { createServer, type ViteDevServer } from 'vite'
import { locale } from '../shared/locales/en/index.ts'
import type { Exercise, Lesson } from '../shared/types.ts'

class Node {
  nodeType: number
  localName: string
  namespaceURI = 'http://www.w3.org/1999/xhtml'
  data = ''
  childNodes: Node[] = []
  parentNode: Node | null = null
  attributes: { name: string; value: string }[] = []
  style: Record<string, unknown> = { setProperty: () => undefined }
  dataset: Record<string, string> = {}
  listeners = new Map<string, (e: object) => void>()
  constructor(type: number, name: string) { this.nodeType = type; this.localName = name }
  get ownerDocument() { return page }
  get firstChild() { return this.childNodes[0] ?? null }
  get nextSibling(): Node | null { const all = this.parentNode?.childNodes ?? []; return all[all.indexOf(this) + 1] ?? null }
  insertBefore(n: Node, at: Node | null) { n.remove(); const i = at ? this.childNodes.indexOf(at) : -1; this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, n); n.parentNode = this; return n }
  appendChild(n: Node) { return this.insertBefore(n, null) }
  removeChild(n: Node) { this.childNodes = this.childNodes.filter((x) => x !== n); n.parentNode = null; return n }
  remove() { this.parentNode?.removeChild(this) }
  contains(n: Node | null): boolean { for (; n; n = n.parentNode) if (n === this) return true; return false }
  setAttribute(name: string, value: unknown) { this.removeAttribute(name); this.attributes.push({ name, value: String(value) }) }
  removeAttribute(name: string) { this.attributes = this.attributes.filter((a) => a.name !== name) }
  get(name: string) { return this.attributes.find((a) => a.name === name)?.value ?? (this as unknown as Record<string, string | undefined>)[name] }
  addEventListener(name: string, f: (e: object) => void) { this.listeners.set(name, f) }
  removeEventListener(name: string) { this.listeners.delete(name) }
  focus() { /* there is no keyboard */ }
  blur() { /* there is no keyboard */ }
  get all(): Node[] { return [this, ...this.childNodes.flatMap((n) => n.all)] }
}
const element = (name: string) => new Node(1, name)
const page = { createElement: element, createElementNS: (_: string, name: string) => element(name), createTextNode: (s: string) => Object.assign(new Node(3, '#text'), { data: s }), documentElement: element('html'), activeElement: null, getElementById: () => root }
let root = element('div')

/** What the speaker of the phone does. */
const heard: { word: number; rate: number; stopped: boolean }[] = []
const sounding = () => heard.filter((x) => !x.stopped).map((x) => x.word)
class Audio {
  state = 'running'
  currentTime = 0
  destination = {}
  decodeAudioData(b: { word: number }) { return Promise.resolve(b) }
  createBufferSource() {
    const s = { buffer: { word: 0 }, playbackRate: { value: 1 }, connect: () => undefined, entry: null as (typeof heard)[number] | null, start() { heard.push(s.entry = { word: s.buffer.word, rate: s.playbackRate.value, stopped: false }) }, stop() { s.entry!.stopped = true } }
    return s
  }
  // Effects are played with these. Here they only must not get in the way.
  createOscillator() { const o = { frequency: this.ramp, connect: (x: unknown) => x, start: () => undefined, stop: () => { effects++ } }; return o }
  createGain() { return { gain: this.ramp, connect: (x: unknown) => x } }
  private ramp = { setValueAtTime: () => undefined, linearRampToValueAtTime: () => undefined, exponentialRampToValueAtTime: () => undefined }
}
let effects = 0

const ignore = () => undefined
Object.assign(globalThis, {
  document: page, window: globalThis, location: { search: '', hostname: 'test' }, AudioContext: Audio, innerHeight: 800,
  addEventListener: ignore, removeEventListener: ignore, matchMedia: () => ({ matches: false, addEventListener: ignore }),
})

const modules = async (s: ViteDevServer) => ({
  api: (await s.ssrLoadModule('/src/api.ts') as typeof import('../client/src/api.ts')).api,
  sound: await s.ssrLoadModule('/src/sound.ts') as typeof import('../client/src/sound.ts'),
  store: await s.ssrLoadModule('/src/store.ts') as typeof import('../client/src/store.ts'),
  i18n: await s.ssrLoadModule('/../shared/i18n/index.ts') as typeof import('../shared/i18n/index.ts'),
  LessonScreen: (await s.ssrLoadModule('/src/lesson/Lesson.tsx') as typeof import('../client/src/lesson/Lesson.tsx')).LessonScreen,
  ui: await s.ssrLoadModule('/src/ui.tsx') as typeof import('../client/src/ui.tsx'),
  preact: await import('preact'),
})
let vite: ViteDevServer
let app: Awaited<ReturnType<typeof modules>>
before(async () => {
  vite = await createServer({ root: path.join(import.meta.dirname, '../client'), configFile: path.join(import.meta.dirname, '../vite.config.ts'), logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } })
  app = await modules(vite)
  // Its own way of waiting for a frame confuses the clock of the tests.
  app.preact.options.requestAnimationFrame = (f) => { setTimeout(f, 16) }
  app.i18n.register('en', locale)
  app.store.lang.value = 'en'
})
after(() => vite.close())

/** Recordings that were asked for and have not arrived yet. */
const downloads = new Map<number, { arrive: () => void; fail: () => void }>()
beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  mock.method(app.api, 'audio', (word: number) => new Promise((go, no) => downloads.set(word, { arrive: () => go({ word }), fail: () => no(new Error('no-audio')) })))
  for (const id of [1, 2, 3, 4]) app.sound.forgetAudio(id)
  downloads.clear()
  heard.length = effects = 0
  root = element('div')
})
// Preact tidies up a moment later. Cut short, it would never run an effect again.
afterEach(async () => { app.preact.render(null, root as never); await pass(50); mock.timers.reset(); mock.restoreAll() })

/** Lets everything happen that waits for nothing but its turn. */
const settle = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); await new Promise((r) => setImmediate(r)) }
/** In small steps, because one timer often sets the next. */
const pass = async (ms: number) => { for (let at = 0; at <= ms; at += 10) { await settle(); mock.timers.tick(10) } await settle() }
/** Longer than a button waits before it plays by itself. */
const MOMENT = 700
const arrive = async (word: number) => { downloads.get(word)!.arrive(); await settle() }
const has = (c: string) => root.all.filter((n) => String(n.get('class') ?? '').split(' ').includes(c))
const press = async (n: Node | undefined) => { assert.ok(n, 'nothing to press'); n.listeners.get('click')?.call(n, { type: 'click', stopPropagation: ignore }); await settle() }
const tap = (id: string) => press(root.all.find((n) => n.get('id') === id))
const speaker = (i = 0) => press(has('speak')[i])
const screen = () => root.all.find((n) => n.get('data-ex'))?.get('data-ex')

const term = (wordId: number) => ({ wordIds: [wordId], who: 'dog' as const, term: `word${wordId}`, audio: true })
const question = (wordId: number): Exercise & { type: 'typeTerm' } => ({ ...term(wordId), id: `q${wordId}k`, type: 'typeTerm', translation: 'x', accept: [`word${wordId}`], others: [], keys: [] })
const intro = (wordId: number): Exercise => ({ ...term(wordId), id: `i${wordId}`, type: 'intro', translations: ['x'], example: '', check: question(wordId) })
const truth = (wordId: number): Exercise => ({ ...term(wordId), id: `t${wordId}`, type: 'trueFalse', shown: 'x', translation: 'x', truth: true })
const listen = (wordId: number): Exercise => ({ id: `l${wordId}`, wordIds: [wordId], who: 'dog', type: 'listenChoose', term: 'a', translation: 'x', options: ['a', 'b'], correct: 0 })
const match: Exercise = { id: 'm', wordIds: [1, 2], who: 'dog', type: 'match', pairs: [1, 2].map((wordId) => ({ wordId, term: `word${wordId}`, translation: `x${wordId}`, audio: true })) }

/** Opens a lesson at its first exercise. */
async function open(...exercises: Exercise[]): Promise<void> {
  const lesson: Lesson = { id: 'L', courseId: 1, lang: 'es', base: 'en', kind: 'trial', node: null, exercises }
  app.store.state.value = { user: { listening: true, sound: true, lang: 'en' }, today: { endsAt: Date.now() + 1000 }, streak: { doneToday: true }, outfits: {} } as never
  app.preact.render(app.preact.h(app.LessonScreen, { lesson }), root as never)
  await pass(0)
  await press(has('lesson-intro')[0])
  await pass(0)
  assert.equal(screen(), exercises[0]!.type)
}

test('a recording that arrives after the learner has moved on stays silent, and is ready for later', async () => {
  await open(intro(1), truth(2), truth(1))
  await pass(MOMENT)
  assert.equal(has('playing').length, 1)
  await tap('got-it')
  await arrive(1)
  assert.deepEqual(heard, [])
  await pass(MOMENT)
  await arrive(2)
  assert.deepEqual(sounding(), [2])
  await tap('yes'); await tap('next')
  await pass(MOMENT)
  // Not downloaded a second time.
  assert.deepEqual(sounding(), [1])
  assert.equal(downloads.size, 2)
})

test('a slow recording still plays while its exercise is open, also after the answer', async () => {
  await open(truth(1), truth(2))
  await pass(MOMENT)
  assert.equal(has('playing').length, 1)
  await pass(8000)
  await tap('yes')
  assert.equal(has('feedback').length, 1)
  await arrive(1)
  assert.deepEqual(sounding(), [1])
  await pass(700)
  assert.equal(has('playing').length, 0)
  await tap('next')
  assert.deepEqual(sounding(), [])
})

test('moving on at the very moment a sound is about to begin', async () => {
  for (let ms = 300; ms <= 400; ms += 10) {
    await open(intro(1), truth(2))
    if (ms === 300) await arrive(1)
    await pass(ms)
    await tap('got-it')
    await pass(50)
    assert.deepEqual(sounding(), [], `after ${ms} ms`)
    app.preact.render(null, root as never)
    await pass(50)
  }
  assert.ok(heard.length > 0 && heard.length < 11, 'some of them had begun')
})

test('"I know this" turns the introduction into a question, and nothing gives the answer away', async () => {
  await open(intro(1), truth(2))
  await pass(MOMENT)
  assert.equal(has('playing').length, 1)
  await tap('know-it')
  assert.equal(screen(), 'typeTerm')
  await arrive(1)
  await pass(5000)
  assert.deepEqual(heard, [])
})

test('"I know this" also stops a recording that is playing', async () => {
  await open(intro(1))
  await pass(MOMENT)
  await arrive(1)
  assert.deepEqual(sounding(), [1])
  await tap('know-it')
  assert.deepEqual(sounding(), [])
})

test('the sound of the feedback belongs to the exercise and ends with it', async () => {
  for (const late of [false, true]) {
    await open(question(1), truth(2))
    const box = root.all.find((n) => n.get('id') === 'answer')!
    Object.assign(box, { value: 'word1' })
    box.listeners.get('input')!.call(box, { type: 'input', currentTarget: box })
    await settle()
    await tap('check')
    await pass(MOMENT)
    assert.equal(has('playing').length, 1)
    if (!late) { await arrive(1); assert.deepEqual(sounding(), [1]) }
    await tap('next')
    if (late) await arrive(1)
    assert.deepEqual(sounding(), [])
    app.preact.render(null, root as never)
    app.sound.forgetAudio(1)
    heard.length = 0
  }
})

test('leaving the lesson silences it', async () => {
  for (const late of [false, true]) {
    await open(truth(1))
    await pass(MOMENT)
    assert.equal(has('playing').length, 1)
    if (!late) { await arrive(1); assert.deepEqual(sounding(), [1]) }
    app.preact.render(null, root as never)
    await settle()
    if (late) await arrive(1)
    assert.deepEqual(sounding(), [])
    app.sound.forgetAudio(1)
    heard.length = 0
  }
})

test('pairs: the word tapped last is heard, whichever recording arrives first', async () => {
  await open(match, truth(3))
  const word = (id: string) => press(root.all.find((n) => n.get('data-side') === '0' && n.get('data-pair') === id))
  await word('1'); await word('2')
  await arrive(2)
  await arrive(1)
  assert.deepEqual(heard.map((x) => x.word), [2])
  assert.deepEqual(sounding(), [2])
})

test('a cancelled sound is no failure and leaves no button playing', async () => {
  await open(listen(1), truth(2))
  await pass(MOMENT)
  // The slow button takes over from the one that started by itself.
  await speaker(1)
  assert.deepEqual(has('speak').map((n) => String(n.get('class')).includes('playing')), [false, true])
  await arrive(1)
  assert.deepEqual(heard, [{ word: 1, rate: 0.68, stopped: false }])
  await pass(700)
  assert.equal(has('playing').length + has('error').length, 0)
})

test('a second tap on the same button keeps it playing until its own sound is there', async () => {
  await open(listen(1))
  await pass(MOMENT)
  await speaker()
  assert.equal(has('playing').length, 1)
  await arrive(1)
  assert.deepEqual(heard.length, 1)
  await pass(700)
  assert.equal(has('playing').length, 0)
})

test('a recording that cannot be had is still reported, unless nobody waits for it', async () => {
  await open(listen(1))
  await pass(MOMENT)
  downloads.get(1)!.fail()
  await settle()
  assert.equal(has('error').length, 1)

  const late = app.sound.speak(3)
  app.sound.hush()
  assert.equal(await late, 'cancelled')
  const other = app.sound.speak(4)
  const newer = app.sound.speak(3)
  downloads.get(4)!.fail()
  await arrive(3)
  assert.deepEqual(await Promise.all([other, newer]), ['cancelled', 'played'])
})

test('outside of a lesson a button plays, and effects do not touch a recording', async () => {
  app.preact.render(app.preact.h(app.ui.SpeakBtn, { wordId: 1 }), root as never)
  await settle()
  await speaker()
  await arrive(1)
  app.sound.sfx.right()
  assert.ok(effects > 0)
  assert.deepEqual(sounding(), [1])
})
