// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Where the four live. Flat scenes of 360 × 200 that the character stands in front of; the left
// third stays calm, because that is where they stand, and the right half may carry a speech bubble.
import type { JSX } from 'preact'
import type { Mood, Outfit, Who } from '../../../shared/types.ts'
import { Character } from './index.tsx'

const floor = (fill: string, line: string) => (
  <><path d="M0 152H360V200H0Z" fill={fill} /><path d="M0 152H360" stroke={line} stroke-width={5} /><path d="M60 155L34 200M140 155L126 200M220 155L222 200M300 155L320 200" stroke={line} stroke-width={3} opacity={0.6} /></>
)
const books = (x: number, y: number, list: [number, number, string][]) => {
  let at = x
  return list.map(([w, h, c], i) => { const r = <rect key={i} x={at} y={y - h} width={w} height={h} rx={2} fill={c} />; at += w + 1.5; return r })
}

/** Bublik: the sorting room behind the post office. */
const Depot = () => (
  <>
    <rect width={360} height={200} fill="#FFDF94" />
    <path d="M0 112H360V152H0Z" fill="#F6C766" />
    {floor('#C98A4B', '#A86D33')}
    {/* pigeonholes with letters */}
    <rect x={150} y={22} width={122} height={92} rx={8} fill="#A86D33" />
    {[0, 1, 2, 3].flatMap((c) => [0, 1, 2].map((r) => <rect key={`${c}${r}`} x={157 + c * 28} y={29 + r * 27} width={23} height={22} rx={3} fill="#7E4E22" />))}
    {[[0, 0, '#fff'], [1, 0, '#FFC9D6'], [3, 0, '#fff'], [0, 1, '#BFE9FF'], [2, 1, '#fff'], [3, 1, '#fff'], [1, 2, '#fff'], [2, 2, '#FFE9A8']].map(([c, r, f]) => (
      <g key={`${c}${r}`} transform={`rotate(${((c as number) * 7 + (r as number) * 5) % 9 - 4} ${168 + (c as number) * 28} ${43 + (r as number) * 27})`}><rect x={159 + (c as number) * 28} y={36 + (r as number) * 27} width={19} height={14} rx={2} fill={f as string} /><path d={`M${159 + (c as number) * 28} ${37 + (r as number) * 27}l9.500 7l9.500 -7`} stroke="#C9D3DE" stroke-width={2} fill="none" /></g>
    ))}
    {/* clock */}
    <circle cx={311} cy={46} r={23} fill="#1F5FD6" /><circle cx={311} cy={46} r={17} fill="#fff" /><path d="M311 35V46L319 51" stroke="#2B3346" stroke-width={4} stroke-linecap="round" stroke-linejoin="round" fill="none" />
    {/* parcels */}
    <rect x={262} y={106} width={60} height={50} rx={5} fill="#D98F3B" /><path d="M292 106V156M262 128H322" stroke="#F6DDB0" stroke-width={7} /><path d="M292 106C282 92 272 98 278 106M292 106C302 92 312 98 306 106" stroke="#E2403F" stroke-width={5} fill="none" stroke-linecap="round" />
    <rect x={314} y={126} width={42} height={34} rx={5} fill="#B9732B" /><path d="M335 126V160" stroke="#E9B878" stroke-width={6} />
    <rect x={222} y={132} width={46} height={26} rx={4} fill="#E9A85C" /><path d="M222 141H268" stroke="#C27E35" stroke-width={4} /><rect x={246} y={146} width={16} height={8} rx={2} fill="#fff" />
    {/* bicycle wheel behind the door frame */}
    <circle cx={22} cy={134} r={25} fill="none" stroke="#2B3346" stroke-width={6} /><path d="M22 110V158M-2 134H46M5 117L39 151M39 117L5 151" stroke="#8B98A8" stroke-width={2.500} /><circle cx={22} cy={134} r={5} fill="#E2403F" />
    <path d="M14 24h62a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6h-62a6 6 0 0 1-6-6v-30a6 6 0 0 1 6-6z" fill="#fff" /><path d="M20 38Q34 30 45 42T72 50" stroke="#E2403F" stroke-width={4} fill="none" stroke-dasharray="7 6" stroke-linecap="round" /><circle cx={20} cy={38} r={4.500} fill="#1F5FD6" /><path d="M66 44l10 10M76 44l-10 10" stroke="#E2403F" stroke-width={4} stroke-linecap="round" />
  </>
)

/** Klyaksa: a reading room with a green lamp. */
const Library = () => (
  <>
    <rect width={360} height={200} fill="#BFD9FA" />
    <path d="M0 112H360V152H0Z" fill="#A5C5EF" />
    {floor('#8C6BB0', '#735496')}
    <rect x={160} y={10} width={190} height={142} rx={6} fill="#9A5F33" /><path d="M168 18H342V56H168ZM168 64H342V100H168ZM168 108H342V146H168Z" fill="#6E3F1E" />
    {books(172, 56, [[9, 32, '#E2554F'], [7, 28, '#FFC800'], [11, 34, '#3D5BD9'], [8, 25, '#36A01E'], [9, 31, '#FF8CAF'], [12, 34, '#F2E3C6'], [7, 27, '#14B8A6'], [10, 33, '#E86A1C']])}
    {books(276, 56, [[10, 33, '#9B7BFF'], [8, 26, '#FFD95A'], [11, 31, '#E2554F'], [9, 34, '#1590D6'], [8, 28, '#F2E3C6']])}
    {books(172, 100, [[12, 33, '#1590D6'], [8, 27, '#F2E3C6'], [10, 31, '#E86A1C'], [7, 24, '#36A01E']])}
    <g transform="rotate(-16 222 100)">{books(219, 100, [[9, 31, '#E2554F']])}</g>
    <rect x={240} y={91} width={40} height={9} rx={2} fill="#3D5BD9" /><rect x={244} y={82} width={34} height={9} rx={2} fill="#FFC800" /><rect x={241} y={73} width={36} height={9} rx={2} fill="#FF8CAF" />
    {books(290, 100, [[9, 30, '#14B8A6'], [11, 34, '#9B7BFF'], [8, 27, '#E2554F'], [10, 32, '#F2E3C6']])}
    {books(172, 146, [[10, 31, '#36A01E'], [9, 34, '#E86A1C'], [12, 29, '#1590D6'], [8, 33, '#FFC800'], [10, 30, '#9B7BFF']])}
    {/* desk with lamp, papers and tea */}
    <rect x={232} y={128} width={120} height={12} rx={5} fill="#C98A4B" /><path d="M246 140V186M338 140V186" stroke="#A86D33" stroke-width={10} stroke-linecap="round" />
    <path d="M304 128V108" stroke="#D39D35" stroke-width={5} /><path d="M282 108Q284 90 304 90T326 108Z" fill="#2BB673" /><path d="M284 108H324" stroke="#FFF3B8" stroke-width={5} stroke-linecap="round" /><ellipse cx={304} cy={128} rx={14} ry={4} fill="#D39D35" />
    <path d="M240 126l34 -3l2 5h-34z" fill="#fff" /><path d="M247 124.500l20 -1.700" stroke="#EC3B50" stroke-width={2.600} stroke-linecap="round" />
    <rect x={332} y={115} width={14} height={13} rx={3} fill="#fff" /><path d="M346 118q6 0 5 4t-5 3" stroke="#fff" stroke-width={3} fill="none" /><path d="M336 109q-3 -4 0 -8M342 109q-3 -4 0 -8" stroke="#fff" stroke-width={2.500} stroke-linecap="round" fill="none" />
    {/* window with a moon */}
    <rect x={14} y={16} width={78} height={74} rx={10} fill="#fff" /><rect x={21} y={23} width={64} height={60} rx={5} fill="#34456F" /><path d="M60 35a15 15 0 1 0 12 24a18 18 0 0 1 -12 -24z" fill="#FFE9A8" /><g fill="#fff"><circle cx={34} cy={36} r={2} /><circle cx={42} cy={68} r={2} /><circle cx={76} cy={72} r={1.600} /></g><path d="M53 23V83M21 53H85" stroke="#fff" stroke-width={4} />
  </>
)

/** Fira: the best place on the market square. */
const Market = () => (
  <>
    <rect width={360} height={200} fill="#A9E6F5" />
    <circle cx={42} cy={36} r={19} fill="#FFD95A" /><g fill="#fff"><path d="M92 46q2 -14 16 -12q6 -10 18 -4q12 -2 12 10q8 2 6 10h-50q-6 0 -2 -4z" /></g>
    {/* houses on the other side of the square */}
    <path d="M0 152V96L22 78L44 96V104H70V88L92 70L114 88V152Z" fill="#8CCFE2" /><g fill="#CDEFF8"><rect x={12} y={104} width={11} height={14} rx={2} /><rect x={30} y={104} width={11} height={14} rx={2} /><rect x={80} y={98} width={11} height={14} rx={2} /><rect x={97} y={98} width={11} height={14} rx={2} /></g>
    <path d="M0 152H360V200H0Z" fill="#E3C79B" /><path d="M0 152H360" stroke="#C9A874" stroke-width={5} /><g fill="#D2B07D"><ellipse cx={40} cy={176} rx={16} ry={5} /><ellipse cx={120} cy={188} rx={18} ry={5} /><ellipse cx={200} cy={172} rx={14} ry={4} /><ellipse cx={330} cy={190} rx={18} ry={5} /></g>
    {/* stall */}
    <path d="M152 50V160M346 50V160" stroke="#A86D33" stroke-width={9} stroke-linecap="round" /><rect x={156} y={60} width={186} height={62} fill="#8E5226" />
    <path d="M166 66H332" stroke="#D39D35" stroke-width={3.500} />
    <path d="M184 66q-12 9 -14 22h28q-2 -13 -14 -22z" fill="#14B8A6" /><path d="M222 66v5M214 72h16l5 20h-26z" fill="#FF5C8D" stroke="#FF5C8D" stroke-width={3} stroke-linejoin="round" /><path d="M262 66l-12 12v18h24v-18z" fill="#FFC800" /><path d="M300 66q-4 8 -13 10q2 14 13 18q11 -4 13 -18q-9 -2 -13 -10z" fill="#9B7BFF" />
    <path d="M142 30H356L360 56A12.500 12.500 0 0 1 335 56A12.500 12.500 0 0 1 310 56A12.500 12.500 0 0 1 285 56A12.500 12.500 0 0 1 260 56A12.500 12.500 0 0 1 235 56A12.500 12.500 0 0 1 210 56A12.500 12.500 0 0 1 185 56A12.500 12.500 0 0 1 160 56A12.500 12.500 0 0 1 137 56Z" fill="#fff" />
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${144 + i * 44} 30h22l${-1 + i * 0.6} 26a12 12 0 0 1 -24 0z`} fill="#EE3B72" />)}
    <rect x={138} y={22} width={222} height={12} rx={6} fill="#BB2753" />
    <rect x={146} y={120} width={206} height={44} rx={6} fill="#C98A4B" /><path d="M146 134H352" stroke="#A86D33" stroke-width={4} /><path d="M196 138V160M248 138V160M300 138V160" stroke="#A86D33" stroke-width={4} stroke-linecap="round" />
    {/* bowls of buttons and scales */}
    <path d="M162 108h40q-2 16 -20 16t-20 -16z" fill="#1590D6" /><g><circle cx={172} cy={104} r={7} fill="#FF5C8D" /><circle cx={184} cy={101} r={7} fill="#FFC800" /><circle cx={194} cy={105} r={6} fill="#7EDB66" /></g>
    <path d="M300 108h40q-2 16 -20 16t-20 -16z" fill="#36A01E" /><g><circle cx={310} cy={104} r={7} fill="#FFC800" /><circle cx={322} cy={101} r={7} fill="#22C3F3" /><circle cx={333} cy={105} r={6} fill="#FF5C8D" /></g>
    <path d="M252 122V96M232 98H272" stroke="#D39D35" stroke-width={5} stroke-linecap="round" /><path d="M224 106h18q-1 8 -9 8t-9 -8zM262 106h18q-1 8 -9 8t-9 -8z" fill="#FFC800" /><circle cx={252} cy={94} r={5} fill="#FFC800" />
  </>
)

/** Tishka: a studio where even the walls keep quiet. */
const Studio = () => (
  <>
    <rect width={360} height={200} fill="#5B4B8A" />
    {[0, 1, 2, 3, 4, 5, 6, 7].flatMap((c) => [0, 1, 2].map((r) => <path key={`${c}${r}`} d={`M${4 + c * 46} ${6 + r * 46}h38v38h-38z`} fill={(c + r) % 2 ? '#6C5AA0' : '#524380'} stroke={(c + r) % 2 ? '#6C5AA0' : '#524380'} stroke-width={4} stroke-linejoin="round" />))}
    {floor('#E58F7B', '#C9705C')}
    {/* on air */}
    <rect x={14} y={18} width={78} height={30} rx={9} fill="#2B2147" /><rect x={19} y={23} width={68} height={20} rx={6} fill="#FF4B5C" /><g fill="#fff"><circle cx={32} cy={33} r={4.500} /></g><path d="M44 33h32" stroke="#fff" stroke-width={5} stroke-linecap="round" stroke-dasharray="9 6" />
    {/* window to the control room with a tape machine */}
    <rect x={158} y={18} width={126} height={78} rx={10} fill="#2B2147" /><rect x={165} y={25} width={112} height={64} rx={5} fill="#9ADCF0" />
    <circle cx={196} cy={54} r={21} fill="#fff" /><circle cx={246} cy={54} r={21} fill="#fff" /><circle cx={196} cy={54} r={15} fill="#8E5226" /><circle cx={246} cy={54} r={12} fill="#8E5226" />
    {[196, 246].map((x) => <g key={x} fill="#fff"><circle cx={x} cy={54} r={5} /><circle cx={x} cy={44} r={3} /><circle cx={x - 9} cy={59} r={3} /><circle cx={x + 9} cy={59} r={3} /></g>)}
    <path d="M184 74Q221 92 258 72" stroke="#8E5226" stroke-width={3} fill="none" />
    {/* speakers */}
    <rect x={300} y={62} width={50} height={92} rx={8} fill="#2B2147" /><circle cx={325} cy={84} r={11} fill="#524380" /><circle cx={325} cy={84} r={5} fill="#FFC800" /><circle cx={325} cy={123} r={19} fill="#524380" /><circle cx={325} cy={123} r={12} fill="#7C6AB5" /><circle cx={325} cy={123} r={5} fill="#2B2147" />
    {/* mixing desk */}
    <path d="M152 122H292L302 150H142Z" fill="#3A2F63" /><rect x={140} y={148} width={164} height={14} rx={5} fill="#2B2147" /><path d="M156 162V186M288 162V186" stroke="#2B2147" stroke-width={9} stroke-linecap="round" />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i}><path d={`M${166 + i * 18} 128V145`} stroke="#7C6AB5" stroke-width={3.500} stroke-linecap="round" /><rect x={161 + i * 18} y={130 + ((i * 5) % 9)} width={10} height={6} rx={2} fill={['#FF5C8D', '#FFC800', '#22C3F3', '#7EDB66'][i % 4]} /></g>)}
    {/* microphone and a plant that likes silence */}
    <path d="M108 152V96" stroke="#2B2147" stroke-width={5} /><path d="M94 154h28" stroke="#2B2147" stroke-width={7} stroke-linecap="round" /><rect x={99} y={68} width={18} height={32} rx={9} fill="#C9D3DE" /><path d="M100 80h16M100 87h16" stroke="#8B98A8" stroke-width={2.500} />
    <path d="M6 128h30l-4 28h-22z" fill="#FFC800" /><path d="M21 128C8 118 4 102 10 92C18 98 22 110 21 128ZM21 128C20 110 26 94 36 90C42 102 34 120 21 128Z" fill="#4CAF3A" /><path d="M21 128V112" stroke="#2F8A1A" stroke-width={3} />
  </>
)

const SCENES: Record<Who, () => JSX.Element> = { dog: Depot, cat: Library, fox: Market, hedgehog: Studio }

/** The scene alone or with its owner at home. `x` is the middle of the character. */
export function Room({ who, mood = 'idle', outfit, x = 84, empty, class: cls = '' }: { who: Who; mood?: Mood; outfit?: Outfit; x?: number; empty?: boolean; class?: string }) {
  const Scene = SCENES[who]
  const h = who === 'hedgehog' ? 124 : 158
  return (
    <div class={`room ${cls}`}>
      <svg viewBox="0 0 360 200" preserveAspectRatio="xMinYMax slice" aria-hidden="true"><Scene /></svg>
      {!empty && <div class="room-owner" style={{ left: `${(x / 360) * 100}%`, height: `${(h / 200) * 100}%` }}><Character who={who} mood={mood} outfit={outfit} size="100%" /></div>}
    </div>
  )
}
