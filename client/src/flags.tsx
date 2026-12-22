// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Simplified flags, drawn because flag emoji do not exist on Windows. 30 × 22 units.
import type { JSX } from 'preact'

const h = (...c: string[]) => <>{c.map((x, i) => <rect key={i} y={(22 / c.length) * i} width={30} height={22 / c.length + 0.1} fill={x} />)}</>
const v = (...c: string[]) => <>{c.map((x, i) => <rect key={i} x={(30 / c.length) * i} width={30 / c.length + 0.1} height={22} fill={x} />)}</>
const bg = (c: string) => <rect width={30} height={22} fill={c} />
const cross = (b: string, c: string, inner?: string) => <>{bg(b)}<path d="M0 11H30M10.500 0V22" stroke={c} stroke-width={inner ? 6 : 4.600} />{inner && <path d="M0 11H30M10.500 0V22" stroke={inner} stroke-width={2.800} />}</>
const star = (x: number, y: number, r: number, fill: string, rot = 0) => {
  const p = Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i - Math.PI / 2 + rot; const q = i % 2 ? r * 0.4 : r; return `${x + Math.cos(a) * q} ${y + Math.sin(a) * q}` })
  return <path d={`M${p.join('L')}Z`} fill={fill} />
}
const crescent = (x: number, y: number, r: number, c: string, b: string, dx = 0.35) => <><circle cx={x} cy={y} r={r} fill={c} /><circle cx={x + r * dx} cy={y} r={r * 0.8} fill={b} /></>

const FLAGS: Record<string, JSX.Element> = {
  en: <>{bg('#1F3C88')}<path d="M0 0L30 22M30 0L0 22" stroke="#fff" stroke-width={4.600} /><path d="M0 0L30 22M30 0L0 22" stroke="#E8384F" stroke-width={1.600} /><path d="M15 0V22M0 11H30" stroke="#fff" stroke-width={7.400} /><path d="M15 0V22M0 11H30" stroke="#E8384F" stroke-width={4.200} /></>,
  es: <>{bg('#E8384F')}<rect y={5.500} width={30} height={11} fill="#FFC800" /><rect x={7} y={8} width={4.500} height={6} rx={1.500} fill="#C2332E" /></>,
  de: h('#2B2F36', '#E8384F', '#FFC800'), fr: v('#2B57C4', '#fff', '#E8384F'), it: v('#1FA055', '#fff', '#E8384F'),
  pt: <>{v('#1C8C4A', '#E8384F', '#E8384F')}<circle cx={11} cy={11} r={4.600} fill="#FFC800" /><rect x={9} y={8.500} width={4} height={5} rx={1.500} fill="#fff" /></>,
  ja: <>{bg('#fff')}<circle cx={15} cy={11} r={6} fill="#E8384F" /></>,
  ko: <>{bg('#fff')}<g transform="rotate(-33 15 11)"><path d="M9.500 11A5.500 5.500 0 0 1 20.500 11Z" fill="#E8384F" /><path d="M9.500 11A5.500 5.500 0 0 0 20.500 11Z" fill="#2B57C4" /><circle cx={12.250} cy={11} r={2.750} fill="#E8384F" /><circle cx={17.750} cy={11} r={2.750} fill="#2B57C4" /></g><path d="M4 5.500L7.500 3M5 7L8.500 4.500M22.500 3L26 5.500M21.500 4.500L25 7M4 16.500L7.500 19M5 15L8.500 17.500M22.500 19L26 16.500M21.500 17.500L25 15" stroke="#2B2F36" stroke-width={1} /></>,
  zh: <>{bg('#E8384F')}{star(7, 7.500, 4.500, '#FFDE3D')}{star(13.500, 3.500, 1.600, '#FFDE3D')}{star(15.500, 6.500, 1.600, '#FFDE3D')}{star(15.500, 10, 1.600, '#FFDE3D')}{star(13.500, 13, 1.600, '#FFDE3D')}</>,
  tr: <>{bg('#E8384F')}{crescent(12, 11, 5.200, '#fff', '#E8384F')}{star(18.500, 11, 2.800, '#fff', -0.3)}</>,
  pl: h('#fff', '#E8384F'),
  ar: <>{bg('#1C8C4A')}<path d="M7 8.500Q9 5.500 11 8.500T15 8.500T19 8.500T23 8" stroke="#fff" stroke-width={2} fill="none" stroke-linecap="round" /><path d="M8 15.500H22M8 14V17" stroke="#fff" stroke-width={1.800} stroke-linecap="round" /></>,
  he: <>{bg('#fff')}<path d="M0 3.800H30M0 18.200H30" stroke="#2B6BE0" stroke-width={2.800} /><path d="M15 6.700L18.700 13.100H11.300ZM15 15.300L11.300 8.900H18.700Z" fill="none" stroke="#2B6BE0" stroke-width={1.200} /></>,
  ru: h('#fff', '#2B57C4', '#E8384F'), uk: h('#2B7FE0', '#FFD53D'),
  ka: <>{bg('#fff')}<path d="M0 11H30M15 0V22" stroke="#E8384F" stroke-width={4} /><path d="M5 5H9M7 3V7M21 5H25M23 3V7M5 17H9M7 15V19M21 17H25M23 15V19" stroke="#E8384F" stroke-width={1.500} /></>,
  hy: h('#E8384F', '#2B57C4', '#FF9F1C'),
  kk: <>{bg('#17B5CE')}<circle cx={15} cy={9} r={4} fill="#FFDE3D" /><path d="M7 13Q15 20 23 13Q19 15.500 15 14.500Q11 15.500 7 13Z" fill="#FFDE3D" /><path d="M2 2V20" stroke="#FFDE3D" stroke-width={1.600} stroke-dasharray="2 1" /></>,
  sr: <>{h('#E8384F', '#2B57C4', '#fff')}<path d="M8 6H14V12Q14 15 11 16Q8 15 8 12Z" fill="#E8384F" stroke="#fff" stroke-width={1} /><path d="M11 8V14M9 11H13" stroke="#fff" stroke-width={1.200} /></>,
  nl: h('#D8353F', '#fff', '#2B57C4'), sv: cross('#1F76C9', '#FFCF2E'), no: cross('#E8384F', '#fff', '#22418F'), da: cross('#E8384F', '#fff'), fi: cross('#fff', '#22418F'), is: cross('#1F5FBF', '#fff', '#E8384F'),
  cs: <>{h('#fff', '#E8384F')}<path d="M0 0L14 11L0 22Z" fill="#2B57C4" /></>,
  sk: <>{h('#fff', '#2B57C4', '#E8384F')}<path d="M5 6H13V12Q13 16 9 17.500Q5 16 5 12Z" fill="#E8384F" stroke="#fff" stroke-width={1} /><path d="M9 8V14.500M7 10H11M6.500 12H11.500" stroke="#fff" stroke-width={1.200} /></>,
  bg: h('#fff', '#1FA055', '#E8384F'),
  hr: <>{h('#E8384F', '#fff', '#2B57C4')}<rect x={11} y={6} width={8} height={9} rx={1.500} fill="#fff" /><path d="M11 6h2.700v3H11zM16.300 6H19v3h-2.700zM13.700 9h2.600v3h-2.600zM11 12h2.700v3H11zM16.300 12H19v3h-2.700z" fill="#E8384F" /></>,
  sl: <>{h('#fff', '#2B57C4', '#E8384F')}<path d="M5 4H11V9Q11 12 8 13Q5 12 5 9Z" fill="#2B57C4" stroke="#E8384F" stroke-width={0.800} /><path d="M5.500 10L7 8L8 9L9 7L10.500 10" stroke="#fff" stroke-width={1.200} fill="none" /></>,
  mk: <>{bg('#E8384F')}<path d="M0 0H5L15 11ZM30 0H25L15 11ZM0 22H5L15 11ZM30 22H25L15 11ZM13 0H17L15 11ZM13 22H17L15 11ZM0 9V13L15 11ZM30 9V13L15 11Z" fill="#FFDE3D" /><circle cx={15} cy={11} r={4.200} fill="#FFDE3D" stroke="#E8384F" stroke-width={1} /></>,
  be: <><rect width={30} height={15} fill="#D8353F" /><rect y={15} width={30} height={7} fill="#1FA055" /><rect width={4.500} height={22} fill="#fff" /><path d="M2.200 2L4 5L2.200 8L.500 5ZM2.200 8L4 11L2.200 14L.500 11ZM2.200 14L4 17L2.200 20L.500 17Z" fill="#D8353F" /></>,
  ro: v('#2B57C4', '#FFD53D', '#E8384F'), hu: h('#D8353F', '#fff', '#1FA055'),
  el: <>{h('#2B7FE0', '#fff', '#2B7FE0', '#fff', '#2B7FE0', '#fff', '#2B7FE0')}<rect width={12.600} height={12.600} fill="#2B7FE0" /><path d="M6.300 0V12.600M0 6.300H12.600" stroke="#fff" stroke-width={2.600} /></>,
  lt: h('#FFC52B', '#1C8C4A', '#D8353F'), lv: <>{bg('#A32638')}<rect y={8.500} width={30} height={5} fill="#fff" /></>, et: h('#2B7FE0', '#2B2F36', '#fff'),
  az: <>{h('#17A9D6', '#E8384F', '#1FA055')}{crescent(14, 11, 2.900, '#fff', '#E8384F')}{star(17.500, 11, 1.500, '#fff')}</>,
  uz: <>{h('#17A9D6', '#fff', '#1FA055')}<path d="M0 7.300H30M0 14.700H30" stroke="#E8384F" stroke-width={0.900} />{crescent(6, 3.700, 2.500, '#fff', '#17A9D6')}<g fill="#fff"><circle cx={11} cy={2.500} r={0.700} /><circle cx={14} cy={2.500} r={0.700} /><circle cx={11} cy={5} r={0.700} /><circle cx={14} cy={5} r={0.700} /></g></>,
  mn: <>{v('#E8384F', '#2B7FE0', '#E8384F')}<path d="M3.500 8V18M6.800 8V18" stroke="#FFDE3D" stroke-width={1.200} /><circle cx={5.100} cy={10.500} r={1.400} fill="#FFDE3D" /><path d="M5.100 3L6.300 6H3.900Z" fill="#FFDE3D" /></>,
  fa: <>{h('#1FA055', '#fff', '#E8384F')}<path d="M15 8.300V13.700M12.600 9.300Q11.500 12.500 14 13.500M17.400 9.300Q18.500 12.500 16 13.500" stroke="#E8384F" stroke-width={1.200} fill="none" stroke-linecap="round" /></>,
  ur: <>{bg('#0F6B3C')}<rect width={7} height={22} fill="#fff" />{crescent(18, 11.500, 5, '#fff', '#0F6B3C', 0.3)}{star(21.500, 7.500, 2, '#fff', 0.5)}</>,
  hi: <>{h('#FF9933', '#fff', '#1C8C4A')}<circle cx={15} cy={11} r={2.900} fill="none" stroke="#22418F" stroke-width={1} /><path d="M15 8V14M12 11H18M13 9L17 13M17 9L13 13" stroke="#22418F" stroke-width={0.600} /></>,
  bn: <>{bg('#0F7A52')}<circle cx={13.500} cy={11} r={6} fill="#F0435A" /></>,
  ta: <>{bg('#FFC52B')}<rect x={1.500} y={1.500} width={8} height={19} fill="#1C8C4A" /><rect x={5.500} y={1.500} width={4} height={19} fill="#FF8A1F" /><rect x={11.500} y={1.500} width={17} height={19} fill="#9E2A3D" /><path d="M16 14.500Q16 9 20 9Q24 9 24 14.500M20 9V6.500" stroke="#FFC52B" stroke-width={2} fill="none" stroke-linecap="round" /></>,
  th: <>{bg('#E8384F')}<rect y={3.700} width={30} height={14.600} fill="#fff" /><rect y={7.300} width={30} height={7.400} fill="#2A3A80" /></>,
  vi: <>{bg('#E8384F')}{star(15, 11.500, 6, '#FFDE3D')}</>,
  id: h('#E8384F', '#fff'),
  ms: <>{h('#E8384F', '#fff', '#E8384F', '#fff', '#E8384F', '#fff', '#E8384F', '#fff')}<rect width={15} height={11} fill="#22418F" />{crescent(6, 5.500, 3.400, '#FFDE3D', '#22418F', 0.4)}{star(10.500, 5.500, 2.400, '#FFDE3D')}</>,
  tl: <>{h('#2B57C4', '#E8384F')}<path d="M0 0L15 11L0 22Z" fill="#fff" /><circle cx={5} cy={11} r={2.300} fill="#FFC52B" /></>,
  ca: h('#FFC52B', '#E8384F', '#FFC52B', '#E8384F', '#FFC52B', '#E8384F', '#FFC52B', '#E8384F', '#FFC52B'),
  gl: <>{bg('#fff')}<path d="M-2 -1L32 23" stroke="#4FA8E8" stroke-width={6} /></>,
  eu: <>{bg('#E8384F')}<path d="M0 0L30 22M30 0L0 22" stroke="#1C8C4A" stroke-width={3.400} /><path d="M15 0V22M0 11H30" stroke="#fff" stroke-width={3.400} /></>,
  ga: v('#1FA055', '#fff', '#FF8A1F'),
  cy: <>{h('#fff', '#1FA055')}<path d="M6 14Q8 8 13 9L12 5.500L16 8L21 5.500L20.500 9L25 8.500L22 11.500L24 16H21.500L19 13L15 13.500L14 17H11.500L12 13.500L8.500 15.500Z" fill="#E8384F" /></>,
  sq: <>{bg('#D8353F')}<path d="M15 5L17 7L21 5.500L20 8L23.500 9L20 11L21.500 14L17.500 13.500L15 18L12.500 13.500L8.500 14L10 11L6.500 9L10 8L9 5.500L13 7Z" fill="#2B2F36" /></>,
  sw: <>{bg('#1FA055')}<path d="M0 22L30 0V22Z" fill="#17A9D6" /><path d="M0 22L30 0" stroke="#FFC52B" stroke-width={9} /><path d="M0 22L30 0" stroke="#2B2F36" stroke-width={5.500} /></>,
  la: <>{v('#FFD53D', '#fff')}<path d="M19 15L25 7M25 15L19 7" stroke="#8A96A3" stroke-width={1.800} stroke-linecap="round" /><circle cx={19} cy={15} r={1.500} fill="#E9A100" /><circle cx={25} cy={15} r={1.500} fill="#8A96A3" /></>,
  eo: <>{bg('#1FA055')}<rect width={12} height={11} fill="#fff" />{star(6, 5.800, 4, '#1FA055')}</>,
}
export const Flag = ({ code, size = 36 }: { code: string; size?: number }) => (
  <span class="flag" style={{ width: `${size}px`, height: `${Math.round(size * 0.76)}px`, borderRadius: `${Math.max(4, size * 0.2)}px` }}>
    <svg viewBox="0 0 30 22" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{FLAGS[code] ?? bg('#8A96A3')}</svg>
  </span>
)
