// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Mood, Outfit, Who } from '../../../shared/types.ts'
import { Cat } from './cat.tsx'
import { Dog } from './dog.tsx'
import { Fox } from './fox.tsx'
import { Hedgehog } from './hedgehog.tsx'

const CAST = { dog: Dog, cat: Cat, fox: Fox, hedgehog: Hedgehog }
/** Visible part of the drawing: the hedgehog is short, and the others need room for raised arms. */
const BOX: Record<Who, string> = { dog: '0 -14 240 290', cat: '0 -14 240 290', fox: '-4 -14 256 290', hedgehog: '10 58 220 218' }
const GROUND: Record<Who, [number, number]> = { dog: [120, 74], cat: [120, 52], fox: [124, 66], hedgehog: [120, 56] }

export interface CharacterProps { who: Who; mood?: Mood; outfit?: Outfit; size?: number | string; still?: boolean; talking?: boolean; class?: string; bare?: boolean }
export function Character({ who, mood = 'idle', outfit, size, still, talking, class: cls = '', bare }: CharacterProps) {
  const Body = CAST[who]
  const [gx, gw] = GROUND[who]
  return (
    <svg class={`chr chr-${who} m-${mood} ${still ? 'still' : ''} ${talking ? 'talking' : ''} ${cls}`} viewBox={BOX[who]} style={size ? { height: typeof size === 'number' ? `${size}px` : size } : undefined} aria-hidden="true">
      {!bare && <ellipse class="c-ground" cx={gx} cy={267} rx={gw} ry={8} />}
      <g class="c-jump"><g class="c-breathe"><Body mood={mood} outfit={outfit} /></g></g>
    </svg>
  )
}

/** Head only, for small round portraits. */
const FACE_BOX: Record<Who, string> = { dog: '20 -2 200 160', cat: '24 -4 192 152', fox: '14 0 196 158', hedgehog: '28 80 184 140' }
/** With room for a hat, which would lose its top otherwise. */
const HAT_BOX: Record<Who, string> = { dog: '20 -36 200 194', cat: '24 -26 192 174', fox: '14 -16 196 174', hedgehog: '28 40 184 180' }
const FLAT = ['flower', 'wreath', 'earmuffs']
export function Portrait({ who, mood = 'idle', outfit, size = 48 }: { who: Who; mood?: Mood; outfit?: Outfit; size?: number }) {
  const Body = CAST[who]
  return (
    <span class={`portrait portrait-${who}`} style={{ width: `${size}px`, height: `${size}px` }}>
      <svg class="chr still" viewBox={(outfit?.head && !FLAT.includes(outfit.head) ? HAT_BOX : FACE_BOX)[who]} preserveAspectRatio="xMidYMin slice" aria-hidden="true"><Body mood={mood} outfit={outfit} /></svg>
    </span>
  )
}
