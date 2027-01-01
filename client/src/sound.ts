// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Short synthesised signals and playback of word recordings, all through Web Audio:
// an <audio> element could neither send the login header nor start reliably in a WebView.
import { signal } from '@preact/signals'
import { api } from './api.ts'

let ctx: AudioContext | null = null
export const muted = signal(false)
const audio = () => {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
// Sound may start only after a touch, so the context is opened by the first one.
window.addEventListener('pointerdown', () => { try { audio() } catch { /* no sound on this device */ } }, { passive: true })

type Wave = OscillatorType
function note(freq: number, at: number, len: number, vol = 0.16, wave: Wave = 'triangle', slideTo?: number) {
  const c = audio()
  const t = c.currentTime + at
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = wave
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0008, t + len)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + len + 0.02)
}
const fx = (play: () => void) => () => { if (!muted.value) try { play() } catch { /* no sound on this device */ } }

export const sfx = {
  tap: fx(() => note(520, 0, 0.05, 0.05, 'sine', 640)),
  // A plucked fifth with a little bark of a grace note in front.
  right: fx(() => { note(392, 0, 0.07, 0.1, 'triangle', 587); note(784, 0.07, 0.2); note(1175, 0.15, 0.32, 0.13); note(1568, 0.15, 0.22, 0.04, 'sine') }),
  wrong: fx(() => { note(247, 0, 0.16, 0.16, 'triangle', 220); note(185, 0.14, 0.34, 0.16, 'triangle', 155) }),
  pair: fx(() => { note(660, 0, 0.08, 0.1); note(990, 0.06, 0.16, 0.1) }),
  combo: fx(() => [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.055, 0.2, 0.11))),
  finish: fx(() => {
    [[392, 0], [523, 0.12], [659, 0.24], [784, 0.36], [659, 0.5], [784, 0.6], [1047, 0.72]].forEach(([f, t]) => { note(f!, t!, 0.3, 0.14); note(f! / 2, t!, 0.3, 0.06, 'sine') })
    note(1319, 0.86, 0.8, 0.12); note(1047, 0.86, 0.8, 0.1); note(784, 0.86, 0.8, 0.1); note(262, 0.86, 0.9, 0.12, 'sine')
  }),
  coin: fx(() => { note(1175, 0, 0.07, 0.09); note(1760, 0.06, 0.28, 0.09) }),
  tick: fx(() => note(880, 0, 0.03, 0.04, 'square')),
  bell: fx(() => { for (let i = 0; i < 5; i++) note(i % 2 ? 1480 : 1245, i * 0.07, 0.12, 0.08) }),
  flame: fx(() => { note(294, 0, 0.3, 0.1, 'triangle', 880); note(1175, 0.26, 0.4, 0.1) }),
}

let sampleCourse = 0
/** The trial lesson speaks words that are not on any list yet. */
export const speakSamplesOf = (course: number) => { if (course !== sampleCourse) { for (const id of [...cache.keys()]) if (id < 0) cache.delete(id) } sampleCourse = course }
const cache = new Map<number, Promise<AudioBuffer>>()
const load = (wordId: number) => {
  let p = cache.get(wordId)
  if (!p) {
    p = api.audio(wordId, sampleCourse).then((b) => audio().decodeAudioData(b))
    p.catch(() => cache.delete(wordId))
    cache.set(wordId, p)
  }
  return p
}
export const preload = (wordIds: number[]) => { for (const id of new Set(wordIds)) load(id).catch(() => undefined) }

let current: AudioBufferSourceNode | null = null
let wanted = new AbortController()
/** Stops the recording that plays and calls off the one that is still on its way. Its download goes on, for later. */
export function hush(): void {
  wanted.abort()
  try { current?.stop() } catch { /* already over */ }
  current = null
}
/** `failed`: there is nothing to hear. `cancelled`: nobody waits for it any more, because of `hush` or a newer request. */
export async function speak(wordId: number, rate = 1): Promise<'played' | 'failed' | 'cancelled'> {
  hush()
  const mine = wanted = new AbortController()
  // A button must not wait for a slow download that no longer concerns it.
  const calledOff = new Promise<null>((go) => mine.signal.addEventListener('abort', () => go(null)))
  try {
    const buf = await Promise.race([load(wordId), calledOff])
    if (!buf || mine.signal.aborted) return 'cancelled'
    const c = audio()
    const s = c.createBufferSource()
    s.buffer = buf
    s.playbackRate.value = rate
    s.connect(c.destination)
    s.start()
    current = s
    return 'played'
  } catch { return mine.signal.aborted ? 'cancelled' : 'failed' }
}
export const forgetAudio = (wordId: number) => cache.delete(wordId)
