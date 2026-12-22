// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Contact sheet for drawing the cast and for rendering the bot's pictures. Not part of the build.
import { render } from 'preact'
import type { Mood, Who } from '../../shared/types.ts'
import './styles.css'
import { Room } from './characters/rooms.tsx'
import { Character, Portrait } from './characters/index.tsx'

const q = new URLSearchParams(location.search)
const WHO: Who[] = ['dog', 'cat', 'fox', 'hedgehog']
const MOODS: Mood[] = ['idle', 'happy', 'celebrate', 'sad', 'think', 'cheer', 'worry']
const size = Number(q.get('size') ?? 220)
const who = q.get('who') ? (q.get('who')!.split(',') as Who[]) : WHO
const moods = q.get('mood') ? (q.get('mood')!.split(',') as Mood[]) : MOODS
const outfit = { head: q.get('head') ?? undefined, eyes: q.get('eyes') ?? undefined, neck: q.get('neck') ?? undefined }
if (q.get('dark')) document.body.style.background = '#131F24'
if (q.get('shadow')) document.head.insertAdjacentHTML('beforeend', '<style>.chr *{fill:#222 !important;stroke:#222 !important} .chr [fill=none]{fill:none !important} .c-fx,.c-ground,.c-glasses{display:none}</style>')
render(
  q.get('rooms') ? <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, ${size}px)`, gap: '12px', padding: '12px' }}>{who.map((w) => <Room key={w} who={w} />)}</div> : <>
    {q.get('row') ? <div class="row">{who.map((w) => <Character key={w} who={w} mood={moods[0]} size={w === 'hedgehog' ? size * 0.75 : size} outfit={outfit} still />)}</div> : who.map((w) => <div class="row" key={w}>{moods.map((m) => <Character key={m} who={w} mood={m} size={w === 'hedgehog' ? size * 0.7 : size} outfit={outfit} still />)}</div>)}
    {q.get('faces') && <div class="row">{WHO.flatMap((w) => [48, 72].map((s) => <Portrait key={w + s} who={w} size={s} />))}</div>}
  </>, document.getElementById('app')!)
