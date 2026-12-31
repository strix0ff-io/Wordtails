// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { ComponentChildren } from 'preact'
import type { Mood, Outfit } from '../../../shared/types.ts'

export interface Art { mood: Mood; outfit?: Outfit; talking?: boolean }
export type Pt = readonly [number, number]

// ---------------------------------------------------------------- limbs

/** Where a hand goes, relative to the shoulder; x grows away from the body. */
export type ArmPose = { hand: Pt; elbow: Pt }
const ARMS: Record<string, ArmPose> = {
  down: { hand: [10, 58], elbow: [20, 26] },
  hip: { hand: [2, 44], elbow: [34, 24] },
  up: { hand: [50, -64], elbow: [54, 0] },
  wave: { hand: [52, -44], elbow: [50, 14] },
  high: { hand: [20, -74], elbow: [46, -14] },
  fist: { hand: [26, -20], elbow: [36, 30] },
  front: { hand: [-22, 34], elbow: [18, 36] },
  limp: { hand: [4, 62], elbow: [8, 30] },
}
/** [viewer's left arm, viewer's right arm] */
export const POSES: Record<Mood, [string, string]> = {
  idle: ['down', 'down'], happy: ['wave', 'down'], celebrate: ['up', 'up'], sad: ['limp', 'limp'],
  think: ['front', 'chin'], cheer: ['hip', 'fist'], worry: ['front', 'front'],
}

const isOpen = (pose: string) => pose === 'up' || pose === 'wave' || pose === 'high'
/** The arm hangs beside the body, and nothing of it comes in front of what is worn around the neck. */
const isBeside = (pose: string) => pose === 'down' || pose === 'hip' || pose === 'limp'

export interface ArmProps { at: Pt; side: 1 | -1; pose: string; sleeve: string; cuff?: string; paw: string; width: number; scale?: number; chin?: Pt; pads?: string; /** Only the half with the paw. */ fore?: boolean }
/** A sleeve drawn as one thick stroke with a mitten paw, so that every pose shares the same arm. */
function Arm({ at: [x, y], side, pose, sleeve, cuff, paw, width, scale = 1, chin, pads, fore }: ArmProps) {
  let hx: number, hy: number, ex: number, ey: number
  if (pose === 'chin' && chin) {
    [hx, hy] = chin
    ex = x + side * 34 * scale
    ey = y + 40 * scale
  } else {
    const p = ARMS[pose] ?? ARMS.down!
    hx = x + side * p.hand[0] * scale
    hy = y + p.hand[1] * scale
    ex = x + side * p.elbow[0] * scale
    ey = y + p.elbow[1] * scale
  }
  const a = Math.atan2(hy - ey, hx - ex)
  const r = width * 0.62
  // The sleeve ends a little before the paw.
  const cx = hx - Math.cos(a) * r * 0.7
  const cy = hy - Math.sin(a) * r * 0.7
  const deg = (a * 180) / Math.PI
  const open = isOpen(pose)
  const half = `M${(x + 2 * ex + cx) / 4} ${(y + 2 * ey + cy) / 4}Q${(ex + cx) / 2} ${(ey + cy) / 2} ${cx} ${cy}`
  return (
    <g class={`c-arm c-arm-${side < 0 ? 'l' : 'r'} p-${pose}`} style={{ transformOrigin: `${x}px ${y}px` }}>
      <path d={fore ? half : `M${x} ${y}Q${ex} ${ey} ${cx} ${cy}`} fill="none" stroke={sleeve} stroke-width={width} stroke-linecap="round" />
      <g transform={`translate(${hx} ${hy}) rotate(${deg})`}>
        {open && <>
          <ellipse cx={r * 0.72} cy={-r * 0.72} rx={r * 0.46} ry={r * 0.4} transform={`rotate(-38 ${r * 0.72} ${-r * 0.72})`} fill={paw} />
          <ellipse cx={r * 1.02} cy={0} rx={r * 0.46} ry={r * 0.42} fill={paw} />
          <ellipse cx={r * 0.72} cy={r * 0.72} rx={r * 0.46} ry={r * 0.4} transform={`rotate(38 ${r * 0.72} ${r * 0.72})`} fill={paw} />
        </>}
        <circle r={r} fill={paw} />
        {!open && <path d={`M${r * 0.9} ${-r * 0.32}L${r * 0.35} ${-r * 0.26}M${r * 0.9} ${r * 0.32}L${r * 0.35} ${r * 0.26}`} stroke={pads ?? 'rgba(0,0,0,.22)'} stroke-width={2.6} stroke-linecap="round" />}
        {open && pads && <ellipse cx={r * 0.02} rx={r * 0.42} ry={r * 0.5} fill={pads} />}
      </g>
      {cuff && <path d={`M${cx - Math.cos(a) * 2 - Math.sin(a) * width * 0.52} ${cy - Math.sin(a) * 2 + Math.cos(a) * width * 0.52}L${cx - Math.cos(a) * 2 + Math.sin(a) * width * 0.52} ${cy - Math.sin(a) * 2 - Math.cos(a) * width * 0.52}`} stroke={cuff} stroke-width={7} stroke-linecap="round" />}
    </g>
  )
}

/**
 * Arms, head and what is worn around the neck, in the order that makes it go around the neck: over
 * the shoulders and under the chin. Raised paws come in front of it, so their half is drawn again.
 */
export function Upper({ left, right, neck, children }: { left: ArmProps; right: ArmProps; neck?: ComponentChildren; children: ComponentChildren }) {
  if (!neck) return <>{!isOpen(left.pose) && <Arm {...left} />}{children}{isOpen(left.pose) && <Arm {...left} />}<Arm {...right} /></>
  return <><Arm {...left} /><Arm {...right} />{neck}{children}{[left, right].map((arm) => !isBeside(arm.pose) && <Arm key={arm.side} {...arm} fore />)}</>
}

// ---------------------------------------------------------------- faces

interface EyeProps {
  at: Pt; side: 1 | -1; rx: number; ry: number; mood: Mood
  lid: string; line: string
  /** Coloured ring around the pupil. */
  iris?: string; slit?: boolean
  /** How far the upper lid hangs in a relaxed face, 0…1. */
  sleepy?: number
  lash?: boolean; white?: string
}
let clip = 0
export function Eye({ at: [x, y], side, rx, ry, mood, lid, line, iris, slit, sleepy = 0, lash, white = '#fff' }: EyeProps) {
  const id = `eye${(clip = (clip + 1) % 100000)}`
  const closed = mood === 'celebrate' || (mood === 'cheer' && side > 0)
  if (closed) {
    return (
      <g class="c-eye">
        <path d={`M${x - rx} ${y + ry * 0.28}Q${x} ${y - ry * 1.05} ${x + rx} ${y + ry * 0.28}`} fill="none" stroke={line} stroke-width={6.5} stroke-linecap="round" />
        {lash && <path d={`M${x + side * rx} ${y + ry * 0.2}l${side * 7} -5`} stroke={line} stroke-width={4.5} stroke-linecap="round" />}
      </g>
    )
  }
  const look: Pt = mood === 'think' ? [rx * 0.3, -ry * 0.34] : mood === 'sad' ? [side * -rx * 0.12, ry * 0.1] : mood === 'worry' ? [0, 0] : [-side * rx * 0.1, 0]
  const small = mood === 'worry' ? 0.66 : mood === 'sad' ? 1.2 : mood === 'happy' || mood === 'cheer' ? 1.08 : 1
  const pr = Math.min(rx, ry) * 0.62 * small
  const top = mood === 'sad' ? 0.2 : mood === 'worry' ? 0 : mood === 'happy' || mood === 'cheer' ? Math.max(0, sleepy - 0.22) : mood === 'think' ? sleepy * 0.8 : sleepy
  const slope = mood === 'sad' ? side * ry * 0.42 : 0
  const ly = y - ry + top * ry * 2
  return (
    <g class="c-eye">
      <clipPath id={id}><ellipse cx={x} cy={y} rx={rx} ry={ry} /></clipPath>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={white} />
      <g clip-path={`url(#${id})`}>
        <g class="c-pupil">
          {iris && <ellipse cx={x + look[0]} cy={y + look[1]} rx={pr * 1.32} ry={pr * 1.36} fill={iris} />}
          <ellipse cx={x + look[0]} cy={y + look[1]} rx={slit ? pr * 0.56 : pr} ry={slit ? pr * 1.12 : pr * 1.08} fill={line} />
          <circle cx={x + look[0] - pr * 0.34} cy={y + look[1] - pr * 0.42} r={pr * 0.34} fill="#fff" />
          {mood === 'sad' && <circle cx={x + look[0] + pr * 0.36} cy={y + look[1] + pr * 0.4} r={pr * 0.2} fill="#fff" />}
        </g>
        {top > 0 && <path d={`M${x - rx - 4} ${y - ry - 6}H${x + rx + 4}V${ly + slope}L${x - rx - 4} ${ly - slope}Z`} fill={lid} />}
        <rect class="c-lid" x={x - rx - 3} y={y - ry - 3} width={rx * 2 + 6} height={ry * 2 + 6} fill={lid} style={{ transformOrigin: `${x}px ${y - ry - 3}px` }} />
      </g>
      {top > 0 && mood !== 'sad' && <path d={`M${x - rx * 0.98} ${ly}L${x + rx * 0.98} ${ly}`} stroke={line} stroke-width={4} stroke-linecap="round" />}
      {lash && <path d={`M${x + side * rx * 0.86} ${y - ry * 0.55}l${side * 8} -6`} stroke={line} stroke-width={4.5} stroke-linecap="round" />}
    </g>
  )
}

export function Brow({ at: [x, y], side, w, mood, color, width = 7 }: { at: Pt; side: 1 | -1; w: number; mood: Mood; color: string; width?: number }) {
  // Positive tilt raises the inner end: that is what makes a face look worried.
  const tilt = mood === 'sad' || mood === 'worry' ? 7 : mood === 'cheer' ? -4 : mood === 'think' && side > 0 ? -2 : 0
  const lift = mood === 'happy' || mood === 'celebrate' ? -5 : mood === 'think' ? (side > 0 ? -8 : 3) : mood === 'worry' ? -5 : mood === 'sad' ? -1 : 0
  const inner: Pt = [x - side * w, y + lift - tilt]
  const outer: Pt = [x + side * w, y + lift + tilt]
  return <path class="c-brow" d={`M${inner[0]} ${inner[1]}Q${x} ${y + lift - 7} ${outer[0]} ${outer[1]}`} fill="none" stroke={color} stroke-width={width} stroke-linecap="round" />
}

interface MouthProps { at: Pt; w: number; mood: Mood; line: string; inside?: string; tongue?: string; smirk?: boolean; teeth?: boolean }
export function Mouth({ at: [x, y], w, mood, line, inside = '#7A1F2E', tongue = '#FF7B8B', smirk, teeth }: MouthProps) {
  const s = { fill: 'none', stroke: line, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const
  const id = `mouth${(clip = (clip + 1) % 100000)}`
  if (mood === 'happy' || mood === 'celebrate' || mood === 'cheer') {
    const h = mood === 'celebrate' ? w * 1.25 : mood === 'happy' ? w * 1 : w * 0.8
    const d = `M${x - w} ${y}Q${x} ${y + 6} ${x + w} ${y}C${x + w} ${y + h * 0.8} ${x + w * 0.5} ${y + h} ${x} ${y + h}C${x - w * 0.5} ${y + h} ${x - w} ${y + h * 0.8} ${x - w} ${y}Z`
    return (
      <g class="c-mouth">
        <clipPath id={id}><path d={d} /></clipPath>
        <path d={d} fill={inside} stroke={line} stroke-width={4} stroke-linejoin="round" />
        <g clip-path={`url(#${id})`}>
          <ellipse cx={x + w * 0.1} cy={y + h * 1.02} rx={w * 0.66} ry={h * 0.42} fill={tongue} />
          {teeth && <path d={`M${x - w * 0.62} ${y}l${w * 0.16} ${h * 0.3}l${w * 0.18} ${-h * 0.26}z`} fill="#fff" />}
        </g>
      </g>
    )
  }
  if (mood === 'sad') return <path class="c-mouth" d={`M${x - w * 0.7} ${y + 9}C${x - w * 0.4} ${y + 1} ${x + w * 0.4} ${y + 1} ${x + w * 0.7} ${y + 9}`} {...s} />
  if (mood === 'worry') { const v = Math.max(13, w * 0.8); return <path class="c-mouth" d={`M${x - v} ${y + 8}q${v / 3} -7 ${v * 2 / 3} 0t${v * 2 / 3} 0t${v * 2 / 3} 0`} {...s} stroke-width={4.5} /> }
  if (mood === 'think') return <path class="c-mouth" d={`M${x - w * 0.1} ${y + 7}Q${x + w * 0.3} ${y + 8} ${x + w * 0.62} ${y + 2}`} {...s} />
  if (smirk) return <path class="c-mouth" d={`M${x - w * 0.6} ${y + 5}Q${x + w * 0.2} ${y + 13} ${x + w * 0.8} ${y - 2}`} {...s} />
  return <path class="c-mouth" d={`M${x - w * 0.75} ${y + 1}Q${x} ${y + w * 0.72} ${x + w * 0.75} ${y + 1}`} {...s} />
}

// ---------------------------------------------------------------- things around a character

export function Effects({ mood, at: [x, y], width }: { mood: Mood; at: Pt; width: number }) {
  const l = x - width
  const r = x + width
  if (mood === 'celebrate') {
    return (
      <g class="c-fx c-sparks">
        <Star x={l + 2} y={y + 12} r={10} fill="#FFC800" /><Star x={r - 2} y={y + 2} r={12} fill="#FFC800" />
        <circle cx={l + 22} cy={y - 18} r={5} fill="#FF5C8D" /><circle cx={r - 26} cy={y - 24} r={5} fill="#22C3F3" />
      </g>
    )
  }
  if (mood === 'worry') return <path class="c-fx c-sweat" d={`M${r - 22} ${y + 8}c8 11 11 16 11 21a11 11 0 0 1-22 0c0-5 3-10 11-21z`} fill="#6FD3FF" />
  if (mood === 'think') return (
    <g class="c-fx c-think" fill="var(--think, #C9D3DE)">
      <circle cx={r - 24} cy={y + 20} r={5} /><circle cx={r - 10} cy={y + 4} r={7.5} /><circle cx={r + 6} cy={y - 18} r={11} />
    </g>
  )
  return null
}
export function Star({ x, y, r, fill, inner = 0.5 }: { x: number; y: number; r: number; fill: string; inner?: number }) {
  const p = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const q = i % 2 ? r * inner : r
    return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`
  })
  return <path d={`M${p.join('L')}Z`} fill={fill} stroke={fill} stroke-width={r * 0.35} stroke-linejoin="round" />
}

/** Things from the shop. Anchors are given by each character, so everything fits everyone. */
export interface Anchors {
  head: Pt; headScale: number; headTilt?: number
  /** Where a flower is tucked in, and its size. */
  flower: readonly [x: number, y: number, scale: number]
  /** Earmuffs: the cups, their radius, and the top of the head the band lies on. */
  cups: [Pt, Pt]; cupR: number; top: number
  eyes: [Pt, Pt]; eyeR: number
  /** Smaller hearts for a face with little room between the eyes and the nose. */
  hearts?: number
  /** Where the band of an eye patch leaves the face, beside the patch and above the other eye; where the chain of a monocle does. */
  band: [Pt, Pt]; chain: Pt
  /** The lowest point of the chin; `neckW` to each side and `neckUp` above it a string disappears behind the head. */
  neck: Pt; neckW: number; neckUp: number; neckScale: number
  /** From the middle to the outside of a sleeve. */
  shoulders: number
  /** A line around things that have the colour of the clothes beneath them. */
  edge?: string
}
export function HeadGear({ id, a }: { id: string; a: Anchors }) {
  const t = `translate(${a.head[0]} ${a.head[1]}) rotate(${a.headTilt ?? 0}) scale(${a.headScale})`
  if (id === 'party') return (
    <g transform={t}>
      <path d="M-27 4L-2 -60Q0 -64 2 -60L27 4Q0 14 -27 4Z" fill="#FF5C8D" />
      <path d="M-20 -13L12 -34L7 -46L-15 -28ZM-9 8L25 -3L19 -18L-25 -1Z" fill="#FFC800" />
      <circle cy={-62} r={10} fill="#22C3F3" />
    </g>
  )
  if (id === 'crown') return (
    <g transform={t}>
      <path d="M-34 6L-38 -34Q-38 -39 -34 -36L-18 -20L-3 -46Q0 -50 3 -46L18 -20L34 -36Q38 -39 38 -34L34 6Q0 16 -34 6Z" fill="#FFC800" />
      <path d="M-34 6L-35 -6Q0 5 35 -6L34 6Q0 16 -34 6Z" fill="#E5A100" />
      <circle cx={0} cy={-13} r={6} fill="#FF4B5C" /><circle cx={-21} cy={-9} r={4} fill="#22C3F3" /><circle cx={21} cy={-9} r={4} fill="#22C3F3" />
    </g>
  )
  if (id === 'flower') return (
    <g transform={`translate(${a.flower[0]} ${a.flower[1]}) rotate(${a.headTilt ?? 0}) scale(${a.flower[2]})`}>
      {[0, 60, 120, 180, 240, 300].map((d) => <ellipse key={d} cx={0} cy={-14} rx={8.5} ry={12} fill="#fff" stroke="#D9E1EA" stroke-width={2} transform={`rotate(${d})`} />)}
      <circle r={9} fill="#FFC800" />
    </g>
  )
  if (id === 'beanie') return (
    <g transform={t}>
      <path d="M-42 4C-44 -32 -22 -46 0 -46S44 -32 42 4Z" fill="#22B8E6" />
      <path d="M-16 -44C-24 -30 -26 -14 -25 2M16 -44C24 -30 26 -14 25 2M0 -46V2" stroke="#1897C0" stroke-width={4} fill="none" />
      <rect x={-47} y={-8} width={94} height={19} rx={9.5} fill="#fff" stroke="#D9E1EA" stroke-width={2} />
      <circle cy={-52} r={13} fill="#fff" stroke="#D9E1EA" stroke-width={2} />
    </g>
  )
  // ---- sets
  if (id === 'deerstalker') return (
    <g transform={`${t} translate(0 -3)`}>
      <path d="M-40 2C-42 -32 -22 -46 0 -46S42 -32 40 2Z" fill="#B98B5E" />
      <path d="M-13 -45C-21 -30 -23 -14 -22 1M13 -45C21 -30 23 -14 22 1M-38 -18H38" stroke="#8E6540" stroke-width={4} fill="none" />
      <path d="M-34 -4C-50 -2 -62 6 -60 13Q-58 18 -50 15C-36 10 -20 8 0 8S36 10 50 15Q58 18 60 13C62 6 50 -2 34 -4Q0 6 -34 -4Z" fill="#A0744A" />
      <path d="M-15 -45Q0 -62 0 -47Q0 -62 15 -45Q6 -38 0 -44Q-6 -38 -15 -45Z" fill="#8E6540" stroke="#8E6540" stroke-width={4} stroke-linejoin="round" />
    </g>
  )
  if (id === 'tricorn') return (
    <g transform={t}>
      <path d="M-30 0C-30 -30 -18 -42 0 -42S30 -30 30 0Z" fill="#2B3346" />
      <path d="M-62 -14Q-64 -24 -54 -22C-34 -16 -20 -26 0 -36C20 -26 34 -16 54 -22Q64 -24 62 -14C54 6 30 14 0 14S-54 6 -62 -14Z" fill="#3A4560" />
      <path d="M-56 -13C-34 -8 -20 -16 0 -25C20 -16 34 -8 56 -13" stroke="#FFC800" stroke-width={5} stroke-linecap="round" fill="none" />
      <g fill="#fff"><circle cy={-6} r={8} /><rect x={-5} y={-2} width={10} height={8} rx={3} /><path d="M-14 8L14 -1M14 8L-14 -1" stroke="#fff" stroke-width={4} stroke-linecap="round" /></g>
      <g fill="#3A4560"><circle cx={-3} cy={-6} r={2.2} /><circle cx={3} cy={-6} r={2.2} /></g>
    </g>
  )
  if (id === 'wizard') return (
    <g transform={`${t} translate(0 -4) scale(.9 .82)`}>
      <path d="M-31 2C-24 -24 -14 -46 -2 -66Q6 -78 18 -70Q26 -64 14 -60C12 -38 22 -18 31 2Q0 12 -31 2Z" fill="#3D5BD9" />
      <path d="M-58 8Q-56 -2 -32 -3Q0 8 32 -3Q56 -2 58 8Q36 20 0 20T-58 8Z" fill="#2E47B5" />
      <path d="M-31 -2Q0 8 31 -2L34 5Q0 16 -34 5Z" fill="#FFC800" />
      <Star x={-5} y={-26} r={8} fill="#FFD95A" /><Star x={10} y={-44} r={5} fill="#FFD95A" /><Star x={13} y={-15} r={5} fill="#FFD95A" />
    </g>
  )
  // ---- seasons
  if (id === 'earmuffs') {
    const [[lx, ly], [rx, ry]] = a.cups
    const r = a.cupR
    // The middle of the curve lies on the top of the head.
    const over = (a.top * 8 - ly - ry) / 6
    const band = `M${lx} ${ly}C${lx} ${over} ${rx} ${over} ${rx} ${ry}`
    return (
      <g>
        <path d={band} fill="none" stroke="#fff" stroke-width={r * 0.62} stroke-linecap="round" /><path d={band} fill="none" stroke="#E2554F" stroke-width={r * 0.4} stroke-linecap="round" />
        {a.cups.map(([x, y]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#FFB9B3" /><circle cx={x} cy={y} r={r * 0.63} fill="#FF8C84" /><circle cx={x - r * 0.21} cy={y - r * 0.26} r={r * 0.21} fill="#FFD9D5" /></g>)}
      </g>
    )
  }
  if (id === 'wreath') return (
    <g transform={t}>
      <path d="M-46 4Q0 -24 46 4" stroke="#4CAF3A" stroke-width={10} stroke-linecap="round" fill="none" />
      {[[-44, 3, '#FF5C8D'], [-22, -8, '#FFC800'], [0, -12, '#fff'], [22, -8, '#9B7BFF'], [44, 3, '#FF5C8D']].map(([x, y, c]) => (
        <g key={String(x)} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((d) => <circle key={d} cx={0} cy={-7} r={6} fill={c as string} transform={`rotate(${d})`} />)}<circle r={4.5} fill={c === '#FFC800' ? '#E98A00' : '#FFC800'} /></g>
      ))}
      <path d="M-34 -4l-7 -9M34 -4l7 -9M-11 -12l-3 -10M12 -12l4 -10" stroke="#2F8A1A" stroke-width={5} stroke-linecap="round" />
    </g>
  )
  if (id === 'straw') return (
    <g transform={`${t} translate(0 -7)`}>
      <path d="M-32 2C-32 -28 -20 -38 0 -38S32 -28 32 2Z" fill="#F6CF76" /><path d="M-33 -10Q0 2 33 -10L33 2Q0 12 -33 2Z" fill="#E2554F" />
      <path d="M-64 8Q-62 -2 -32 -2Q0 10 32 -2Q62 -2 64 8Q40 20 0 20T-64 8Z" fill="#EFBE58" />
      <path d="M-48 8Q0 20 48 8M-14 -36Q-20 -24 -20 -12M14 -36Q20 -24 20 -12" stroke="#D39D35" stroke-width={3.5} fill="none" stroke-linecap="round" />
    </g>
  )
  if (id === 'leaves') return (
    <g transform={t}>
      {[[-42, 2, -50, '#E86A1C'], [-24, -8, -26, '#F2B21B'], [0, -14, 0, '#D6402B'], [24, -8, 26, '#F2B21B'], [42, 2, 50, '#E86A1C']].map(([x, y, a1, c]) => (
        <g key={String(x)} transform={`translate(${x} ${y}) rotate(${a1})`}><path d="M0 8C-16 2 -15 -18 0 -30C15 -18 16 2 0 8Z" fill={c as string} stroke={c as string} stroke-width={3} stroke-linejoin="round" /><path d="M0 8V-18M0 -4L-6 -10M0 -4L6 -10" stroke="rgba(90,30,0,.35)" stroke-width={2.6} stroke-linecap="round" fill="none" /></g>
      ))}
      <path d="M-44 8Q0 -10 44 8" stroke="#8E5226" stroke-width={6} stroke-linecap="round" fill="none" />
    </g>
  )
  return null
}
export function EyeGear({ id, a }: { id: string; a: Anchors }) {
  const [[lx, ly], [rx, ry]] = a.eyes
  const r = a.eyeR * 1.28 * (id === 'hearts' ? a.hearts ?? 1 : 1)
  if (id === 'shades') {
    const lens = (x: number, y: number) => `M${x - r} ${y - r * 0.72}H${x + r}Q${x + r * 1.02} ${y + r * 0.9} ${x} ${y + r * 0.92}Q${x - r * 1.02} ${y + r * 0.9} ${x - r} ${y - r * 0.72}Z`
    return (
      <g>
        <path d={`M${lx - r * 1.35} ${ly - r * 0.55}H${rx + r * 1.35}`} stroke="#1D2433" stroke-width={7} stroke-linecap="round" />
        <path d={lens(lx, ly) + lens(rx, ry)} fill="#1D2433" stroke="#1D2433" stroke-width={4} stroke-linejoin="round" />
        <path d={`M${lx - r * 0.55} ${ly - r * 0.3}l${r * 0.5} 0l${-r * 0.35} ${r * 0.6}zM${rx - r * 0.55} ${ry - r * 0.3}l${r * 0.5} 0l${-r * 0.35} ${r * 0.6}z`} fill="#5B6B85" />
      </g>
    )
  }
  if (id === 'monocle') return (
    <g fill="none" stroke-linecap="round">
      <path d={`M${rx + r * 0.56} ${ry + r}Q${(rx + r * 0.56 + a.chain[0]) / 2} ${a.chain[1] + r} ${a.chain[0]} ${a.chain[1]}`} stroke="#D39D35" stroke-width={3} />
      <circle cx={rx} cy={ry} r={r * 1.12} fill="#BFE9FF" fill-opacity={0.22} stroke="#FFC800" stroke-width={5} />
      <path d={`M${rx - r * 0.55} ${ry - r * 0.4}Q${rx - r * 0.3} ${ry - r * 0.75} ${rx + r * 0.1} ${ry - r * 0.8}`} stroke="#fff" stroke-width={3.5} />
    </g>
  )
  if (id === 'patch') return (
    <g>
      <path d={`M${a.band[0].join(' ')}L${lx - r * 0.7} ${ly - r * 0.9}M${lx + r * 0.7} ${ly - r * 0.8}L${a.band[1].join(' ')}`} stroke="#1D2433" stroke-width={4.5} stroke-linecap="round" fill="none" />
      <g transform={`translate(${lx * 0.1} ${ly * 0.1}) scale(.9)`}>
        <path d={`M${lx - r * 1.1} ${ly - r * 1.05}Q${lx} ${ly - r * 1.5} ${lx + r * 1.1} ${ly - r * 0.95}Q${lx + r * 1.15} ${ly + r * 0.9} ${lx} ${ly + r * 1.15}Q${lx - r * 1.15} ${ly + r * 0.9} ${lx - r * 1.1} ${ly - r * 1.05}Z`} fill="#1D2433" stroke="#1D2433" stroke-width={3} stroke-linejoin="round" />
        <path d={`M${lx - r * 0.5} ${ly - r * 0.45}Q${lx} ${ly - r * 0.8} ${lx + r * 0.5} ${ly - r * 0.45}`} stroke="#4A566E" stroke-width={3.5} stroke-linecap="round" fill="none" />
      </g>
    </g>
  )
  if (id === 'stars' || id === 'hearts') {
    const c = id === 'stars' ? '#FFC800' : '#FF4B6E'
    const d = id === 'stars' ? '#7A5200' : '#8E1430'
    const shape = (x: number, y: number) => id === 'stars'
      ? <><Star x={x} y={y + 1} r={r * 1.1} fill={c} inner={0.66} /><circle cx={x} cy={y + 1} r={r * 0.66} fill={d} /></>
      : <><path d={`M${x} ${y + r * 1.25}C${x - r * 2} ${y + r * 0.1} ${x - r * 1.25} ${y - r * 1.35} ${x} ${y - r * 0.72}C${x + r * 1.25} ${y - r * 1.35} ${x + r * 2} ${y + r * 0.1} ${x} ${y + r * 1.25}Z`} fill={d} stroke={c} stroke-width={6} stroke-linejoin="round" /></>
    return (
      <g>
        <path d={`M${lx + r} ${ly}H${rx - r}`} stroke={c} stroke-width={6} stroke-linecap="round" />
        {shape(lx, ly)}{shape(rx, ry)}
        <path d={`M${lx - r * 0.35} ${ly - r * 0.25}l${r * 0.35} ${-r * 0.15}M${rx - r * 0.35} ${ry - r * 0.25}l${r * 0.35} ${-r * 0.15}`} stroke="#fff" stroke-width={3.5} stroke-linecap="round" />
      </g>
    )
  }
  return null
}
export function NeckGear({ id, a }: { id: string; a: Anchors }) {
  const k = a.neckScale
  const w = a.neckW / k
  const up = -a.neckUp / k
  const s = a.shoulders / k
  /** Around the neck: the half behind it, and the one in front that hangs down to `y`. */
  const back = `M${-w} ${up}Q0 ${up - 22} ${w} ${up}`
  const hang = (y: number) => `M${-w} ${up}Q${-w * 0.85} ${y * 0.45} 0 ${y}Q${w * 0.85} ${y * 0.45} ${w} ${up}`
  const wrap = (y: number) => `M${-w} ${up}Q0 ${y * 2 - up} ${w} ${up}`
  const line = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const
  /** The same outline, a little larger, where the clothes have the colour of the thing. */
  const edge = (d: string) => a.edge && <path d={d} fill={a.edge} stroke={a.edge} stroke-width={6} stroke-linejoin="round" />
  const red = a.edge ? '#D9304A' : '#FF4B5C'
  const all = (children: ComponentChildren) => <g transform={`translate(${a.neck[0]} ${a.neck[1]}) scale(${k})`}>{children}</g>
  if (id === 'bow') {
    const wings = 'M0 10L-26 -4Q-32 -6 -32 1V23Q-32 30 -26 28ZM0 10L26 -4Q32 -6 32 1V23Q32 30 26 28Z'
    return all(<>
      <path d={back + wrap(9)} {...line} stroke="#B3202F" stroke-width={7} />
      {edge(wings)}<path d={wings} fill={red} />
      <path d="M-10 9L-23 4M-10 14L-23 19M10 9L23 4M10 14L23 19" stroke={a.edge ? '#B3202F' : '#D12F42'} stroke-width={3} stroke-linecap="round" />
      <rect x={-8} y={1} width={16} height={21} rx={6} fill="#B3202F" />
    </>)
  }
  if (id === 'scarf') {
    const end = `M${w * 0.2} 8L${w * 0.2 + 5} 50Q${w * 0.2 + 6} 55 ${w * 0.2 + 11} 54L${w * 0.2 + 25} 52Q${w * 0.2 + 30} 51 ${w * 0.2 + 29} 46L${w * 0.2 + 20} 6Z`
    return all(<>
      <path d={back} {...line} stroke="#0C8F82" stroke-width={16} />
      {edge(end)}<path d={end} fill="#0FA394" /><path d={`M${w * 0.2 + 4.5} 41L${w * 0.2 + 27} 38`} stroke="#FFE08A" stroke-width={6} />
      {a.edge && <path d={wrap(8)} {...line} stroke={a.edge} stroke-width={25} />}<path d={wrap(8)} {...line} stroke="#14B8A6" stroke-width={20} />
      <path d={`M${-w * 0.42} -5l-5 18M${w * 0.12} -1l1 19`} stroke="#FFE08A" stroke-width={6} />
    </>)
  }
  if (id === 'medal') return all(<>
    <path d={back} {...line} stroke="#D12F42" stroke-width={9} /><path d={hang(32)} {...line} stroke={a.edge ?? '#D12F42'} stroke-width={12} /><path d={hang(32)} {...line} stroke={red} stroke-width={9} />
    <circle cy={42} r={19} fill="#B87400" /><circle cy={42} r={16.5} fill="#FFC800" /><circle cy={42} r={12.5} fill="none" stroke="#E5A100" stroke-width={2.5} />
    <Star x={0} y={42} r={8} fill="#fff" />
  </>)
  if (id === 'tie') return all(<>
    <path d={back} {...line} stroke="#D9E1EA" stroke-width={10} />
    {['#C4CEDA', '#fff'].map((c, i) => <path key={c} d={wrap(6)} {...line} stroke={c} stroke-width={i ? 10 : 14} />)}
    <path d="M-9 4H9L5 17L13 48L0 60L-13 48L-5 17Z" fill="#7C4A2A" stroke="#5B3219" stroke-width={3} stroke-linejoin="round" />
    <path d="M-9 32L7 24M-11 46L10 36M-4 56L11 49" stroke="#E9B65A" stroke-width={4} />
  </>)
  if (id === 'compass') return all(<>
    <path d={back + hang(24)} {...line} stroke="#8A5A10" stroke-width={5.5} /><path d={hang(24)} {...line} stroke="#FFD76A" stroke-width={3} stroke-dasharray="1 6" />
    <circle cy={40} r={20} fill="#8A5A10" /><circle cy={40} r={17.5} fill="#FFC800" /><circle cy={40} r={12.5} fill="#FFF6DF" />
    <path d="M0 29L4.500 40H-4.500Z" fill="#E2403F" /><path d="M0 51L4.500 40H-4.500Z" fill="#3A4560" />
  </>)
  if (id === 'cloak') {
    const cape = `M${-w} ${up}Q${-s * 0.95} ${up + 6} ${-s} 22Q${-s * 0.5} 40 0 40T${s} 22Q${s * 0.95} ${up + 6} ${w} ${up}Q0 ${16 - up} ${-w} ${up}Z`
    return all(<>
      <path d={back} {...line} stroke="#26379A" stroke-width={12} />
      <path d={cape} fill="#3D5BD9" stroke="#26379A" stroke-width={5} stroke-linejoin="round" />
      <path d={`M${-s} 22Q${-s * 0.5} 40 0 40T${s} 22`} {...line} stroke="#FFC800" stroke-width={5} />
      <Star x={0} y={23} r={9.5} fill="#FFD95A" />
    </>)
  }
  if (id === 'lights') return all(<>
    <path d={back + wrap(24)} {...line} stroke="#2F6B3A" stroke-width={5} />
    {['#FF4B5C', '#FFC800', '#22C3F3', '#FF8CAF', '#7EDB66'].map((c, i) => {
      const q = 0.18 + i * 0.16
      const px = -w + w * 2 * q
      const py = up + (24 - up) * 4 * q * (1 - q)
      return <g key={c} transform={`translate(${px} ${py}) rotate(${(0.5 - q) * 50})`}><rect x={-3} y={-1} width={6} height={7} fill="#2F6B3A" /><ellipse cy={12} rx={6} ry={8} fill={c} stroke="#fff" stroke-width={1.6} /><circle cx={-2} cy={9} r={1.8} fill="#fff" /></g>
    })}
  </>)
  if (id === 'ladybird') return all(<>
    <path d={back + hang(20)} {...line} stroke="#3C9A2B" stroke-width={5} />
    {a.edge && <><circle cy={36} r={19} fill={a.edge} /><circle cy={22} r={11} fill={a.edge} /></>}
    <circle cy={22} r={8} fill="#1D2433" /><path d="M-4 16l-5 -7M4 16l5 -7" stroke="#1D2433" stroke-width={2.6} stroke-linecap="round" />
    <circle cy={36} r={16} fill="#EE3A3A" /><path d="M0 20V52" stroke="#1D2433" stroke-width={3} /><g fill="#1D2433"><circle cx={-7} cy={31} r={3.4} /><circle cx={7} cy={31} r={3.4} /><circle cx={-6} cy={42} r={3} /><circle cx={6} cy={42} r={3} /></g>
  </>)
  if (id === 'acorn') return all(<>
    <path d={back + hang(20)} {...line} stroke="#7A3A1C" stroke-width={6} />
    <path d="M-13 32Q-13 50 0 58Q13 50 13 32Z" fill="#D98F3B" stroke="#7A3A1C" stroke-width={2.5} /><path d="M-17 34Q-17 20 0 20T17 34Q0 39 -17 34Z" fill="#8E5226" stroke="#6B3A18" stroke-width={2.5} /><path d="M-6 40Q-6 46 -3 50" stroke="#F3C27E" stroke-width={3.4} stroke-linecap="round" fill="none" />
  </>)
  return null
}
