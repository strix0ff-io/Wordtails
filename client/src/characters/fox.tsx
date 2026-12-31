// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { Brow, Effects, Eye, EyeGear, HeadGear, Mouth, NeckGear, POSES, Upper, type Anchors, type ArmProps, type Art } from './parts.tsx'

// Fira: a market trader. Huge ears, a pointed face, and a tail that takes up as much room as she does.
const FUR = '#FF7A2B', DARK = '#D95A10', WHITE = '#FFF6EA', LINE = '#33160B', SOCK = '#4A2418'
const TEAL = '#14B8A6', TEALDARK = '#0C8F82', PINK = '#FF5C8D', SHIRT = '#FFE08A', SHIRTDARK = '#F2BE3A'
const A: Anchors = {
  head: [112, 47], headScale: 0.8, flower: [160, 46, 0.7], cups: [[45, 92], [179, 92]], cupR: 15, top: 45,
  eyes: [[88, 90], [136, 90]], eyeR: 13, band: [[51, 80], [134, 46]], chain: [186, 120],
  neck: [112, 154], neckW: 26, neckUp: 12, neckScale: 0.84, shoulders: 40, edge: WHITE,
}

export function Fox({ mood, outfit = {} }: Art) {
  const [l, r] = POSES[mood]
  const low = mood === 'sad'
  const left: ArmProps = { at: [84, 164], side: -1, pose: l, sleeve: SHIRT, cuff: SHIRTDARK, paw: SOCK, width: 20, pads: '#8A5240' }
  const right: ArmProps = { at: [140, 164], side: 1, pose: r, sleeve: SHIRT, cuff: SHIRTDARK, paw: SOCK, width: 20, chin: [134, 148], pads: '#8A5240' }
  return (
    <>
      <g class="c-tail" style={{ transformOrigin: '140px 236px' }}>
        {low ? <>
          <path d="M130 238C150 206 190 196 214 214C236 232 226 262 200 266C176 270 146 262 130 238Z" fill={FUR} />
          <path d="M214 214C236 232 226 262 200 266C196 254 200 250 194 242C206 238 202 226 214 214Z" fill={WHITE} />
        </> : <g transform="translate(15 22) scale(1 .93)">
          <path d="M132 242C150 232 158 212 158 188C158 156 166 124 198 112C206 109 210 114 209 120C208 126 212 128 216 134C238 168 226 216 196 238C176 252 148 256 132 242Z" fill={FUR} />
          <path d="M198 112C206 109 210 114 209 120C208 126 212 128 216 134C224 146 228 160 227 174C218 170 214 178 206 170C198 180 192 170 182 176C176 172 170 176 160 170C164 144 174 120 198 112Z" fill={WHITE} stroke={WHITE} stroke-width={1.5} />
          <path d="M150 246C178 244 206 222 214 190" stroke={DARK} stroke-width={7} stroke-linecap="round" fill="none" />
        </g>}
      </g>
      {/* legs in dark socks */}
      <path d="M98 214V254M126 214V254" stroke={SOCK} stroke-width={20} stroke-linecap="round" />
      <path d="M78 264C78 254 88 248 99 249S111 256 111 264Q111 268 106 268H83Q78 268 78 264ZM113 264C113 256 115 249 126 249S146 254 146 264Q146 268 141 268H118Q113 268 113 264Z" fill={SOCK} />
      <g class="c-torso">
        <path d="M90 146C76 164 70 196 72 222Q73 230 81 230H143Q151 230 152 222C154 196 148 164 134 146Z" fill={SHIRT} />
        {/* apron with a pocket full of buttons */}
        <path d="M92 168Q112 178 132 168L134 186C146 192 150 206 151 226Q151 236 142 236H82Q73 236 73 226C74 206 78 192 90 186Z" fill={TEAL} />
        <path d="M94 170L88 148M130 170L136 148" stroke={TEAL} stroke-width={7} stroke-linecap="round" />
        <path d="M90 204H134V214Q134 226 122 226H102Q90 226 90 214Z" fill={TEALDARK} />
        <g fill={PINK}><circle cx={101} cy={201} r={7} /><circle cx={124} cy={200} r={6} fill={SHIRT} /></g>
        <path d="M90 206H134" stroke={TEALDARK} stroke-width={6} stroke-linecap="round" />
        <g fill={TEALDARK}><circle cx={99} cy={200} r={1.400} /><circle cx={103} cy={200} r={1.400} /></g>
      </g>
      <Upper left={left} right={right} neck={outfit.neck && <NeckGear id={outfit.neck} a={A} />}>
        <g class="c-head" style={{ transformOrigin: '112px 146px' }}>
          <g class="c-ear c-ear-l" style={{ transformOrigin: '70px 62px' }}>
            <path d="M46 82C36 58 34 30 38 12Q40 4 47 9C66 22 84 38 94 56Z" fill={FUR} stroke={FUR} stroke-width={5} stroke-linejoin="round" />
            <path d="M38 12Q40 4 47 9C54 14 61 19 67 25C58 32 46 36 36 36C36 27 36 19 38 12Z" fill={SOCK} stroke={SOCK} stroke-width={5} stroke-linejoin="round" />
            <path d="M53 66C49 56 47 48 47 42C58 46 68 54 75 62Z" fill={WHITE} stroke={WHITE} stroke-width={4} stroke-linejoin="round" />
          </g>
          <g class="c-ear c-ear-r" style={{ transformOrigin: '154px 62px' }}>
            <path d="M178 82C188 58 190 30 186 12Q184 4 177 9C158 22 140 38 130 56Z" fill={FUR} stroke={FUR} stroke-width={5} stroke-linejoin="round" />
            <path d="M186 12Q184 4 177 9C170 14 163 19 157 25C166 32 178 36 188 36C188 27 188 19 186 12Z" fill={SOCK} stroke={SOCK} stroke-width={5} stroke-linejoin="round" />
            <path d="M171 66C175 56 177 48 177 42C166 46 156 54 149 62Z" fill={WHITE} stroke={WHITE} stroke-width={4} stroke-linejoin="round" />
          </g>
          {/* cheeks end in tufts, chin in a point */}
          <path d="M112 44C146 44 172 62 180 90C183 100 194 105 198 112C194 118 188 122 182 122C184 129 182 135 177 139C171 137 166 138 161 141C146 149 128 154 112 154S78 149 63 141C58 138 53 137 47 139C42 135 40 129 42 122C36 122 30 118 26 112C30 105 41 100 44 90C52 62 78 44 112 44Z" fill={FUR} />
          <path d="M112 100C124 96 134 108 150 108C166 108 182 106 198 112C194 118 188 122 182 122C184 129 182 135 177 139C171 137 166 138 161 141C146 149 128 154 112 154S78 149 63 141C58 138 53 137 47 139C42 135 40 129 42 122C36 122 30 118 26 112C42 106 58 108 74 108C90 108 100 96 112 100Z" fill={WHITE} stroke={WHITE} stroke-width={1.5} stroke-linejoin="round" />
          <Eye at={A.eyes[0]} side={-1} rx={12.500} ry={14.500} mood={mood} lid={DARK} line={LINE} iris="#2BB673" sleepy={0.14} lash />
          <Eye at={A.eyes[1]} side={1} rx={12.500} ry={14.500} mood={mood} lid={DARK} line={LINE} iris="#2BB673" sleepy={0.14} lash />
          <Brow at={[86, 69]} side={-1} w={10} mood={mood} color={SOCK} width={6} />
          <Brow at={[138, 69]} side={1} w={10} mood={mood} color={SOCK} width={6} />
          <path d="M100 110Q112 104 124 110Q127 112 124 116L116 124Q112 127 108 124L100 116Q97 112 100 110Z" fill={LINE} />
          <Mouth at={[112, 129]} w={14} mood={mood} line={LINE} smirk teeth />
          {outfit.eyes && <EyeGear id={outfit.eyes} a={A} />}
          {/* headscarf */}
          {outfit.head && outfit.head !== 'flower' ? <HeadGear id={outfit.head} a={A} /> : <g class="c-hat">
            <path d="M62 66C72 46 92 38 112 38S152 46 162 66C146 56 130 53 112 53S78 56 62 66Z" fill={PINK} stroke={PINK} stroke-width={6} stroke-linejoin="round" />
            <g fill="#fff"><circle cx={88} cy={50} r={3.500} /><circle cx={112} cy={45} r={3.500} /><circle cx={136} cy={50} r={3.500} /><circle cx={154} cy={60} r={3} /></g>
            <path d="M64 64C52 56 42 60 36 70C46 72 50 74 52 82C60 80 66 74 66 66Z" fill={PINK} stroke={PINK} stroke-width={5} stroke-linejoin="round" /><circle cx={64} cy={65} r={6.500} fill="#DB3A6C" />
          </g>}
          {outfit.head === 'flower' && <HeadGear id="flower" a={A} />}
        </g>
      </Upper>
      <Effects mood={mood} at={[112, 34]} width={102} />
    </>
  )
}
