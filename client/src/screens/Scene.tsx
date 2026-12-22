// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useEffect, useState } from 'preact/hooks'
import type { SeenScene } from '../../../shared/api.ts'
import { fill } from '../../../shared/lines/index.ts'
import { CHAPTERS, sceneOf } from '../../../shared/story/index.ts'
import { joinSentences } from '../../../shared/text.ts'
import type { Mood, Who } from '../../../shared/types.ts'
import { Room } from '../characters/rooms.tsx'
import { Flame } from '../icons.tsx'
import { sfx } from '../sound.ts'
import { lang, state, t } from '../store.ts'
import { haptic, pushBack } from '../tg.ts'
import { Actor, Btn, Confetti, SheetBox } from '../ui.tsx'

const CAST: Who[] = ['dog', 'cat', 'fox', 'hedgehog']

/** A few lines among friends, one tap each. Everybody who speaks in the scene is there from the start. */
export function SceneView({ scene, onDone, last, seen }: { scene: SeenScene; onDone: () => void; last: string; seen?: boolean }) {
  const s = sceneOf(lang.value, scene.id)
  const [n, setN] = useState(0)
  const milestone = scene.id.startsWith('day')
  useEffect(() => { if (milestone) { sfx.finish(); haptic.big() } else sfx.pair() }, [])
  const next = () => { if (s && n + 1 < s.lines.length) { haptic.select(); sfx.tap(); setN(n + 1) } else onDone() }
  useEffect(() => pushBack(onDone), [])
  if (!s) return <main class="center-screen"><Btn onClick={onDone}>{last}</Btn></main>
  const [who, mood, text] = s.lines[n]!
  const cast = milestone ? CAST : [...new Set(s.lines.map(([w]) => w))]
  // At somebody's home when only one place comes into question: the first speaker's.
  const host = s.lines[0]![0]
  const moodOf = (w: Who): Mood => (w === who ? mood : milestone ? 'celebrate' : 'idle')
  return (
    <main class={`scene ${milestone ? 'party' : ''}`} data-scene={scene.id} onClick={next}>
      {milestone && <Confetti n={90} />}
      <header>{!seen && <small>{t.value.me.sceneNew}</small>}<h1>{s.title}</h1></header>
      <div class={`stage n${cast.length}`}>
        {!milestone && <Room who={host} empty />}
        {milestone && <div class="scene-flame"><Flame size={92} /><b>{scene.id.slice(3)}</b></div>}
        <div class="troupe">{cast.map((w, i) => <div key={w} class={`player ${w === who ? 'speaks' : ''}`} style={{ animationDelay: `${i * 0.14}s` }}><Actor who={w} mood={moodOf(w)} talking={w === who} size={w === 'hedgehog' ? 'calc(var(--player) * .76)' : 'var(--player)'} /></div>)}</div>
      </div>
      <div class="scene-talk" key={n} aria-live="polite"><b class={`by by-${who}`}>{t.value.names[who]}</b><p>{fill(text, { word: scene.word || '…' })}</p></div>
      <footer class="lesson-foot"><div class="dots" aria-hidden="true">{s.lines.map((_, i) => <i key={i} class={i <= n ? 'good' : ''} />)}</div><Btn id="scene-next" quiet onClick={() => undefined}>{n + 1 < s.lines.length ? t.value.common.next : last}</Btn></footer>
    </main>
  )
}

/** Scenes that were seen can be read again; the number of those ahead is no secret. */
export function Album() {
  const s = state.value!
  const m = t.value.me
  const [open, setOpen] = useState<SeenScene | null>(null)
  const ahead = CHAPTERS.filter((id) => !s.scenes.some((x) => x.id === id)).length
  return (
    <>
      <h2>{m.album}</h2>
      <div class="card album">
        {s.scenes.map((x, i) => {
          const scene = sceneOf(lang.value, x.id)
          return scene && <button key={x.id} id={`scene-${x.id}`} class="album-row" onClick={() => { haptic.tap(); setOpen(x) }}><span class="album-n">{x.id.startsWith('day') ? <Flame size={24} /> : i + 1}</span><b>{scene.title}</b></button>
        })}
        <p class="muted small">{joinSentences([s.scenes.length ? '' : m.albumText, ahead > 0 ? m.albumNext(ahead) : ''], lang.value)}</p>
      </div>
      {open && <SheetBox title="" onClose={() => setOpen(null)} full><SceneView seen scene={open} last={t.value.common.close} onDone={() => setOpen(null)} /></SheetBox>}
    </>
  )
}
