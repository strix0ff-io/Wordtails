// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { Brow, Effects, Eye, EyeGear, HeadGear, Mouth, NeckGear, POSES, Upper, type Anchors, type ArmProps, type Art } from './parts.tsx'

// Bublik: a big soft postman. Wide everywhere, drooping ears, a cap that is a size too small.
const FUR = '#C9803F', DARK = '#8E5226', CREAM = '#FFEBD0', LINE = '#3B2314'
const BLUE = '#2F76EE', NAVY = '#1E56BC', GOLD = '#FFC52B', BAG = '#E9953A', BAGDARK = '#C2711F'
const A: Anchors = {
  head: [116, 38], headScale: 1.08, headTilt: -5, flower: [162, 24, 0.95], cups: [[60, 80], [180, 80]], cupR: 18, top: 31,
  eyes: [[92, 84], [148, 84]], eyeR: 14, hearts: 0.93, band: [[74, 72], [142, 34]], chain: [173, 112],
  neck: [120, 154], neckW: 42, neckUp: 20, neckScale: 1, shoulders: 62,
}

export function Dog({ mood, outfit = {} }: Art) {
  const [l, r] = POSES[mood]
  const low = mood === 'sad'
  const left: ArmProps = { at: [74, 162], side: -1, pose: l, sleeve: BLUE, cuff: GOLD, paw: CREAM, width: 27, pads: '#E9B98C' }
  const right: ArmProps = { at: [167, 162], side: 1, pose: r, sleeve: BLUE, cuff: GOLD, paw: CREAM, width: 27, chin: [146, 148], pads: '#E9B98C' }
  return (
    <>
      <g class="c-tail" style={{ transformOrigin: '182px 226px' }}>
        <path d={low ? 'M180 222C206 226 216 238 214 254' : 'M180 224C210 222 226 200 218 176'} fill="none" stroke={DARK} stroke-width={20} stroke-linecap="round" />
        <path d={low ? 'M214 252L214 254' : 'M219 180L218 176'} stroke={CREAM} stroke-width={20} stroke-linecap="round" />
      </g>
      {/* legs */}
      <path d="M72 226H114V256H72ZM126 226H168V256H126Z" fill={NAVY} />
      <path d="M62 264C60 250 72 244 90 246S118 252 116 264Q116 268 110 268H68Q62 268 62 264ZM124 264C122 252 132 244 150 246S180 250 178 264Q178 268 172 268H130Q124 268 124 264Z" fill={CREAM} />
      <path d="M78 267v-7M92 267v-8M148 267v-8M162 267v-7" stroke="#E2B98A" stroke-width={4} stroke-linecap="round" />
      {/* jacket */}
      <g class="c-torso">
        <path d="M76 142C54 164 46 200 52 232Q53 240 62 240H178Q187 240 188 232C194 200 186 164 164 142Z" fill={BLUE} />
        <path d="M52 222C51 236 54 240 62 240H178C186 240 189 236 188 222Q120 236 52 222Z" fill={NAVY} />
        <path d="M90 140H150L154 150L122 188Q120 190 118 188L86 150Z" fill={CREAM} />
        <path d="M120 186V226" stroke={NAVY} stroke-width={4} stroke-linecap="round" />
        <circle cx={129} cy={196} r={5} fill={GOLD} /><circle cx={129} cy={214} r={5} fill={GOLD} />
      </g>
      {/* satchel with a bagel charm */}
      <path d="M78 148L178 208" stroke={BAGDARK} stroke-width={10} stroke-linecap="round" />
      <g class="c-bag">
        <path d="M150 192l30 -8l6 24l-32 8z" fill="#fff" stroke="#D9E1EA" stroke-width={3} stroke-linejoin="round" />
        <rect x={144} y={202} width={54} height={40} rx={9} fill={BAG} />
        <path d="M144 211Q144 202 153 202H189Q198 202 198 211V216Q171 234 144 216Z" fill={BAGDARK} />
        <circle cx={171} cy={224} r={5.5} fill={GOLD} />
      </g>
      <Upper left={left} right={right} neck={outfit.neck && <NeckGear id={outfit.neck} a={A} />}>
        {/* head */}
        <g class="c-head" style={{ transformOrigin: '120px 146px' }}>
          <path d="M120 30C158 30 180 54 182 88C185 124 160 152 120 152S55 124 58 88C60 54 82 30 120 30Z" fill={FUR} />
          <path d="M120 30C129 30 133 34 134 48C135 64 139 72 150 82C174 90 180 104 176 120C170 142 148 154 120 154S70 142 64 120C60 104 66 90 90 82C101 72 105 64 106 48C107 34 111 30 120 30Z" fill={CREAM} />
          <g class="c-ear c-ear-l" style={{ transformOrigin: '70px 54px' }}>
            <path d="M84 40C62 36 42 50 34 78C26 106 24 132 36 142C50 152 64 134 68 112C71 94 76 78 84 66Z" fill={DARK} />
          </g>
          <g class="c-ear c-ear-r" style={{ transformOrigin: '170px 54px' }}>
            <path d="M156 40C178 36 198 50 206 78C214 106 216 132 204 142C190 152 176 134 172 112C169 94 164 78 156 66Z" fill={DARK} />
          </g>
          <Eye at={A.eyes[0]} side={-1} rx={14} ry={16} mood={mood} lid={FUR} line={LINE} />
          <Eye at={A.eyes[1]} side={1} rx={14} ry={16} mood={mood} lid={FUR} line={LINE} />
          <Brow at={[90, 61]} side={-1} w={11} mood={mood} color={DARK} width={8} />
          <Brow at={[150, 61]} side={1} w={11} mood={mood} color={DARK} width={8} />
          <path d="M120 113V120" stroke={LINE} stroke-width={5} stroke-linecap="round" />
          <Mouth at={[120, 121]} w={19} mood={mood} line={LINE} />
          <path d="M102 100C102 91 110 89 120 89S138 91 138 100C138 109 128 115 120 115S102 109 102 100Z" fill={LINE} />
          <ellipse cx={114} cy={96} rx={6} ry={3.4} fill="#8A6650" />
          <ellipse cx={76} cy={112} rx={9} ry={6} fill="#FFB9A0" /><ellipse cx={164} cy={112} rx={9} ry={6} fill="#FFB9A0" />
          {outfit.eyes && <EyeGear id={outfit.eyes} a={A} />}
          {outfit.head && outfit.head !== 'flower' ? <HeadGear id={outfit.head} a={A} /> : (
            <g transform="rotate(-6 118 30)" class="c-hat">
              <path d="M80 36C76 14 92 4 118 4S162 14 158 36Q119 46 80 36Z" fill={BLUE} />
              <path d="M79 30Q119 41 159 30L158 42Q119 53 80 42Z" fill={GOLD} />
              <path d="M84 42Q119 54 154 42C158 52 144 60 119 60S80 52 84 42Z" fill={NAVY} />
              <circle cx={119} cy={22} r={9} fill={GOLD} /><circle cx={119} cy={22} r={3.6} fill={BLUE} />
            </g>
          )}
          {outfit.head === 'flower' && <HeadGear id="flower" a={A} />}
        </g>
      </Upper>
      <Effects mood={mood} at={[120, 34]} width={96} />
    </>
  )
}
