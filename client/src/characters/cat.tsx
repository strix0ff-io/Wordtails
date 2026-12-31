// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { Brow, Effects, Eye, EyeGear, HeadGear, Mouth, NeckGear, POSES, Upper, type Anchors, type ArmProps, type Art } from './parts.tsx'

// Klyaksa: a tall thin proofreader. Sharp ears, heavy eyelids, a tail shaped like a question mark.
const FUR = '#4B557E', DARK = '#363E61', PALE = '#8C97C4', LINE = '#171B2E', WHITE = '#F4F6FF'
const KNIT = '#FFC21F', KNITDARK = '#E29F00', RED = '#FF4F64'
const A: Anchors = {
  head: [120, 32], headScale: 0.74, flower: [73, 30, 0.66], cups: [[55, 84], [185, 84]], cupR: 14, top: 31,
  eyes: [[95, 78], [145, 78]], eyeR: 15, band: [[60, 72], [130, 33]], chain: [179, 106],
  neck: [120, 134], neckW: 22, neckUp: 12, neckScale: 0.84, shoulders: 34,
}

export function Cat({ mood, outfit = {} }: Art) {
  const [l, r] = POSES[mood]
  const low = mood === 'sad'
  const left: ArmProps = { at: [97, 154], side: -1, pose: l, sleeve: KNIT, cuff: KNITDARK, paw: FUR, width: 18, pads: PALE }
  const right: ArmProps = { at: [143, 154], side: 1, pose: r, sleeve: KNIT, cuff: KNITDARK, paw: FUR, width: 18, chin: [138, 128], pads: PALE }
  // The turtleneck sits under the chin and moves with the head, but whatever is worn there lies over it.
  const collar = <><rect x={98} y={120} width={44} height={26} rx={12} fill={KNIT} /><path d="M100 140Q120 148 140 140" stroke={KNITDARK} stroke-width={5} stroke-linecap="round" fill="none" /></>
  return (
    <>
      <g class="c-tail" style={{ transformOrigin: '92px 226px' }}>
        <path d={low ? 'M96 224C66 232 44 238 34 256' : 'M96 226C50 232 30 196 44 166C54 144 40 128 24 138'} fill="none" stroke={DARK} stroke-width={14} stroke-linecap="round" />
        <path d={low ? 'M36 252L34 256' : 'M29 135L24 138'} stroke={WHITE} stroke-width={14} stroke-linecap="round" />
      </g>
      {/* long legs */}
      <path d="M106 206V254M134 206V254" stroke={DARK} stroke-width={19} stroke-linecap="round" />
      <path d="M86 264C86 254 96 250 106 250S118 256 118 264Q118 268 113 268H91Q86 268 86 264ZM122 264C122 256 124 250 134 250S154 254 154 264Q154 268 149 268H127Q122 268 122 264Z" fill={WHITE} />
      {/* sweater */}
      <g class="c-torso">
        <path d="M98 136C86 152 82 184 84 214Q85 222 93 222H147Q155 222 156 214C158 184 154 152 142 136Z" fill={KNIT} />
        <path d="M84 206L84.500 214Q85 222 93 222H147Q155 222 155.500 214L156 206Q120 216 84 206Z" fill={KNITDARK} />
        <path d="M106 160V200M120 162V203M134 160V200" stroke={KNITDARK} stroke-width={4} stroke-linecap="round" />
      </g>
      <Upper left={left} right={right} neck={outfit.neck && <><g class="c-head" style={{ transformOrigin: '120px 134px' }}>{collar}</g><NeckGear id={outfit.neck} a={A} /></>}>
        <g class="c-head" style={{ transformOrigin: '120px 134px' }}>
          {!outfit.neck && collar}
          <g class="c-ear c-ear-l" style={{ transformOrigin: '84px 46px' }}>
            <path d="M62 66L60 8Q60 0 67 5L108 36Z" fill={FUR} stroke={FUR} stroke-width={6} stroke-linejoin="round" /><path d="M71 48L70 22L90 38Z" fill={PALE} stroke={PALE} stroke-width={4} stroke-linejoin="round" />
          </g>
          <g class="c-ear c-ear-r" style={{ transformOrigin: '156px 46px' }}>
            <path d="M178 66L180 8Q180 0 173 5L132 36Z" fill={FUR} stroke={FUR} stroke-width={6} stroke-linejoin="round" /><path d="M169 48L170 22L150 38Z" fill={PALE} stroke={PALE} stroke-width={4} stroke-linejoin="round" />
          </g>
          <path d="M120 30C154 30 178 48 182 78C184 92 192 98 190 102C186 108 178 106 174 110C162 124 142 130 120 130S78 124 66 110C62 106 54 108 50 102C48 98 56 92 58 78C62 48 86 30 120 30Z" fill={FUR} />
          {/* the white blot that gave her the name */}
          <path d="M141 50C150 44 168 48 173 60C180 66 180 78 175 84C177 96 166 103 156 100C146 106 130 102 126 92C118 86 119 74 125 68C124 56 132 50 141 50Z" fill={WHITE} />
          <path d="M120 96C136 94 150 102 148 113C146 124 132 128 120 128S94 124 92 113C90 102 104 94 120 96Z" fill={WHITE} />
          <Eye at={A.eyes[0]} side={-1} rx={15} ry={15} mood={mood} lid={DARK} line={LINE} iris="#7ED957" slit sleepy={0.34} />
          <Eye at={A.eyes[1]} side={1} rx={15} ry={15} mood={mood} lid="#C9D0EC" line={LINE} iris="#7ED957" slit sleepy={0.34} />
          <Brow at={[92, 53]} side={-1} w={9} mood={mood} color={LINE} width={5} />
          <Brow at={[149, 53]} side={1} w={9} mood={mood} color={LINE} width={5} />
          {outfit.eyes ? <EyeGear id={outfit.eyes} a={A} /> : (
            <g fill="none" stroke={RED} stroke-width={5.500} class="c-glasses">
              <circle cx={95} cy={79} r={22} /><circle cx={145} cy={79} r={22} /><path d="M117 76Q120 72 123 76M73 76L60 70M167 76L180 70" stroke-linecap="round" />
            </g>
          )}
          <path d="M112 99H128Q131 99 129 102L122 108Q120 110 118 108L111 102Q109 99 112 99Z" fill="#FF8FA3" />
          <Mouth at={[120, 111]} w={11} mood={mood} line={LINE} />
          <path d="M52 92L34 88M54 103L36 108M188 92L206 88M186 103L204 108" stroke={PALE} stroke-width={3.500} stroke-linecap="round" />
          {/* red pencil behind the ear */}
          <g transform="rotate(24 176 40)" class="c-pencil"><path d="M171 14H181V54L176 64L171 54Z" fill={RED} /><path d="M171 54H181L176 64Z" fill="#FFE3BD" /><path d="M174 60H178L176 64Z" fill={LINE} /><rect x={171} y={10} width={10} height={8} rx={2} fill="#FFB9C3" /></g>
          {outfit.head && <HeadGear id={outfit.head} a={A} />}
        </g>
      </Upper>
      <Effects mood={mood} at={[120, 26]} width={96} />
    </>
  )
}
