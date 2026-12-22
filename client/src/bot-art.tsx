// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Backgrounds for the bot's pictures and the avatar. Rendered to JPG by scripts/render-art.ts.
import '@fontsource-variable/nunito'
import { render } from 'preact'
import type { Mood, Who } from '../../shared/types.ts'
import { Character } from './characters/index.tsx'

const q = new URLSearchParams(location.search)
const who = (q.get('who') ?? 'dog') as Who
const mood = (q.get('mood') ?? 'happy') as Mood
const BG: Record<Who, [string, string]> = { dog: ['#FFC933', '#F5B400'], cat: ['#8FD3FF', '#6CC0F5'], fox: ['#8DE3D6', '#6BD1C2'], hedgehog: ['#FFB3AB', '#FB978D'] }
const [bg, hill] = BG[who]

const Letter = ({ x, y, r, s = 1, ch }: { x: number; y: number; r: number; s?: number; ch: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-34} y={-30} width={68} height={68} rx={16} fill="#DCE3EA" /><rect x={-34} y={-36} width={68} height={68} rx={16} fill="#fff" />
    <text y={14} text-anchor="middle" font-family="Nunito Variable, Nunito" font-weight={900} font-size={46} fill="#3C4650">{ch}</text>
  </g>
)

const scene = q.get('avatar') ? (
  <svg width={640} height={640} viewBox="0 0 640 640">
    <rect width={640} height={640} fill="#FF7A1A" />
    <path d="M0 470C140 410 480 410 640 470V640H0Z" fill="#E8620A" />
    <g transform="translate(62 66)"><svg width={516} height={624} viewBox="0 -14 240 290" overflow="visible"><g><AvatarDog /></g></svg></g>
  </svg>
) : (
  <svg width={1000} height={600} viewBox="0 0 1000 600">
    <rect width={1000} height={600} fill={bg} />
    <path d="M0 440C260 380 740 380 1000 440V600H0Z" fill={hill} />
    <Letter x={150} y={170} r={-14} ch="ñ" /><Letter x={250} y={330} r={10} s={0.8} ch="あ" />
    <Letter x={850} y={160} r={12} ch="Я" /><Letter x={770} y={325} r={-9} s={0.8} ch="ü" /><Letter x={905} y={370} r={16} s={0.7} ch="ש" />
    <svg x={250} y={who === 'hedgehog' ? 90 : 34} width={500} height={who === 'hedgehog' ? 480 : 540} viewBox={who === 'hedgehog' ? '10 58 220 218' : '0 -14 240 290'} overflow="visible"><Character who={who} mood={mood} still /></svg>
  </svg>
)
function AvatarDog() { return <Character who="dog" mood="happy" still bare /> }
document.body.style.setProperty('--ground', 'rgba(0,0,0,.12)')
render(scene, document.getElementById('app')!)
