// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { Brow, Effects, Eye, EyeGear, HeadGear, Mouth, NeckGear, POSES, Upper, type Anchors, type ArmProps, type Art } from './parts.tsx'

// Tishka: half as tall as the others. A ball of spikes, enormous headphones, a hoodie to hide in.
const SPIKE = '#6E4636', SPIKEDARK = '#4E2F25', FACE = '#FFE2C0', LINE = '#2C1A14', COAT = '#FF5F57', COATDARK = '#D93F3B'
const SKY = '#4CC6F5', SKYDARK = '#1E9FD1'
const A: Anchors = {
  head: [120, 108], headScale: 0.96, flower: [146, 98, 0.85], cups: [[54, 166], [186, 166]], cupR: 19, top: 97,
  eyes: [[97, 164], [143, 164]], eyeR: 13, hearts: 0.86, band: [[66, 156], [152, 112]], chain: [174, 182],
  neck: [120, 210], neckW: 32, neckUp: 14, neckScale: 0.68, shoulders: 43, edge: '#fff',
}

/** A ring of soft spikes; irregular lengths keep it from looking like a cogwheel. */
function spikes(cx: number, cy: number, rx: number, ry: number, n: number, from: number, to: number, len: number): string {
  const at = (a: number, k: number) => `${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`
  let d = `M${at(from, 1)}`
  const step = (to - from) / n
  for (let i = 0; i < n; i++) {
    const a = from + step * i
    const k = 1 + len * (i % 2 ? 1 : 0.8)
    d += `L${at(a + step * 0.42, k)}L${at(a + step, 1)}`
  }
  return d + 'Z'
}
const BACK = spikes(120, 184, 78, 84, 19, Math.PI * 0.77, Math.PI * 2.23, 0.3)
const CROWN = spikes(120, 172, 62, 66, 11, Math.PI * 1.04, Math.PI * 1.96, 0.3)

export function Hedgehog({ mood, outfit = {} }: Art) {
  const [l, r] = POSES[mood]
  const droop = mood === 'sad' ? 6 : 0
  const left: ArmProps = { at: [87, 214], side: -1, pose: l, sleeve: COAT, cuff: COATDARK, paw: FACE, width: 17, scale: 0.62, pads: '#E8B48A' }
  const right: ArmProps = { at: [153, 214], side: 1, pose: r, sleeve: COAT, cuff: COATDARK, paw: FACE, width: 17, scale: 0.62, chin: [142, 206], pads: '#E8B48A' }
  return (
    <>
      <g class="c-spikes" style={{ transformOrigin: '120px 190px' }}>
        <path d={BACK} fill={SPIKEDARK} stroke={SPIKEDARK} stroke-width={9} stroke-linejoin="round" />
      </g>
      <path d="M92 264C90 254 98 250 106 250S120 256 119 264Q119 268 114 268H97Q92 268 92 264ZM121 264C120 256 126 250 134 250S150 254 148 264Q148 268 143 268H126Q121 268 121 264Z" fill={FACE} />
      <g class="c-torso">
        <path d="M84 202C76 218 74 234 78 246Q80 254 90 254H150Q160 254 162 246C166 234 164 218 156 202Z" fill={COAT} />
        <path d="M77 240Q77 254 90 254H150Q163 254 163 240Q120 250 77 240Z" fill={COATDARK} />
        <path d="M110 214V230M130 214V230" stroke="#fff" stroke-width={4} stroke-linecap="round" />
      </g>
      <Upper left={left} right={right} neck={outfit.neck && <NeckGear id={outfit.neck} a={A} />}>
        <g class="c-head" style={{ transformOrigin: '120px 206px' }}>
          <path d={CROWN} fill={SPIKE} stroke={SPIKE} stroke-width={8} stroke-linejoin="round" />
          <ellipse cx={78} cy={128} rx={13} ry={14} fill={SPIKE} /><ellipse cx={162} cy={128} rx={13} ry={14} fill={SPIKE} />
          <path d="M120 118C160 118 178 140 178 166C178 194 152 210 120 210S62 194 62 166C62 140 80 118 120 118Z" fill={FACE} />
          <path d="M60 166L70 146L80 154L89 133L101 143L108 128L120 148L132 128L139 143L151 133L160 154L170 146L180 166C186 128 152 108 120 108S54 128 60 166Z" fill={SPIKE} stroke={SPIKE} stroke-width={5} stroke-linejoin="round" />
          <Eye at={A.eyes[0]} side={-1} rx={11.500} ry={13} mood={mood} lid={FACE} line={LINE} white={LINE} />
          <Eye at={A.eyes[1]} side={1} rx={11.500} ry={13} mood={mood} lid={FACE} line={LINE} white={LINE} />
          {(mood === 'sad' || mood === 'worry' || mood === 'think') && <><Brow at={[96, 147]} side={-1} w={8} mood={mood} color={FACE} width={5} /><Brow at={[144, 147]} side={1} w={8} mood={mood} color={FACE} width={5} /></>}
          <ellipse cx={80} cy={183} rx={10} ry={7} fill="#FFB39A" /><ellipse cx={160} cy={183} rx={10} ry={7} fill="#FFB39A" />
          <path d="M96 184C96 170 108 163 120 163S144 170 144 184C144 198 134 204 120 204S96 198 96 184Z" fill="#FFF1DF" />
          <path d="M108 178C108 170 114 168 120 168S132 170 132 178S126 187 120 187S108 186 108 178Z" fill={LINE} /><ellipse cx={116} cy={174} rx={4} ry={2.600} fill="#9A7A6C" />
          <Mouth at={[120, 192]} w={10} mood={mood} line={LINE} />
          {outfit.eyes && <EyeGear id={outfit.eyes} a={A} />}
          {/* headphones; earmuffs take their place */}
          {outfit.head !== 'earmuffs' && <g class="c-phones" transform={`translate(0 ${droop / 2})`}>
            <path d="M55 162C49 102 90 96 120 96S191 102 185 162" fill="none" stroke={SKYDARK} stroke-width={10} stroke-linecap="round" />
            <path d="M78 110C90 99 104 97 120 97S150 99 162 110" fill="none" stroke={SKY} stroke-width={13} stroke-linecap="round" />
            <rect x={38} y={140} width={30} height={50} rx={15} fill={SKY} /><rect x={58} y={146} width={13} height={38} rx={6.500} fill={SKYDARK} />
            <rect x={172} y={140} width={30} height={50} rx={15} fill={SKY} /><rect x={169} y={146} width={13} height={38} rx={6.500} fill={SKYDARK} />
            <path d="M47 156v12M193 156v12" stroke="#D6F3FF" stroke-width={5} stroke-linecap="round" />
          </g>}
          {outfit.head && <HeadGear id={outfit.head} a={A} />}
        </g>
      </Upper>
      <Effects mood={mood} at={[120, 104]} width={88} />
    </>
  )
}
