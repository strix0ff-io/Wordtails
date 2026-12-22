// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Solid, rounded, multi-tone icons on a 32 × 32 grid.
import type { JSX } from 'preact'

const I = (body: JSX.Element) => ({ size = 28, class: c = '' }: { size?: number; class?: string }) => (
  <svg class={`icon ${c}`} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">{body}</svg>
)
const line = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const

/** Streak: a flame with a curled tip, like a tail. */
export const Flame = ({ size = 28, off }: { size?: number; off?: boolean }) => (
  <svg class="icon" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path d="M17 2.500C18 7 24.500 10.500 26 17C27.600 24.500 22.500 30 16 30S4.600 24.800 5.600 18C6.100 14.600 8 13 8.700 10.200C10.800 10.600 12 12 12.400 13.700C14.800 11 16.800 7 14.600 3.400C14 2.200 16.600 1 17 2.500Z" fill={off ? 'var(--line-2)' : '#FF8A00'} />
    <path d="M16.600 15.500C17.400 18.600 21.400 19.800 21.300 23.800C21.200 26.700 18.900 28.600 16 28.600S10.700 26.500 10.800 23.700C10.900 21.700 12.300 21 12.700 19.400C13.800 19.700 14.300 20.300 14.500 21C15.700 19.600 16 17.600 16.600 15.500Z" fill={off ? 'var(--bg)' : '#FFD43B'} />
  </svg>
)
export const ButtonCoin = I(<><circle cx={16} cy={17.500} r={13} fill="#D13A6B" /><circle cx={16} cy={15} r={13} fill="#FF5C8D" /><circle cx={16} cy={15} r={8.800} fill="#FF86AA" /><g fill="#B52C5A"><circle cx={13} cy={12} r={1.900} /><circle cx={19} cy={12} r={1.900} /><circle cx={13} cy={18} r={1.900} /><circle cx={19} cy={18} r={1.900} /></g></>)
export const Bolt = I(<path d="M18.500 2.500L6.500 17.500Q5.500 19 7.300 19H14L12.600 28.400Q12.500 30.300 14 28.900L25.600 14.400Q26.700 12.900 24.900 12.900H18.300L20.300 3.500Q20.400 1.300 18.500 2.500Z" fill="#FFC800" />)
export const Freeze = I(<><rect x={4} y={6} width={24} height={24} rx={6} fill="#1E9FD1" /><rect x={4} y={3} width={24} height={24} rx={6} fill="#5CD0FA" /><path d="M9 8.500h6M8 12v3" stroke="#fff" stroke-width={2.600} {...line} /><path d="M17 11.500c.6 2.600 3.600 3.800 3.600 6.800a4.600 4.600 0 0 1-9.200 0c0-1.600.9-2.200 1.200-3.500c.8.2 1.300.7 1.500 1.300c1.200-1 2.200-2.600 2.900-4.600z" fill="#fff" /></>)

export const TabPath = I(<><path d="M9 29C9 24 24 24 24 18S9 15 9 9" stroke="#8FD16B" stroke-width={7} {...line} /><circle cx={9} cy={8} r={6} fill="#FF7A1A" /><circle cx={9} cy={8} r={2.300} fill="#fff" /><circle cx={24} cy={19} r={4} fill="#4CAF3A" /></>)
export const TabWords = I(<><path d="M5 7Q5 4 8 4H24Q27 4 27 7V26H8Q5 26 5 29Z" fill="#22A7F0" /><path d="M5 28.500Q5 25 8 25H27V30H7Q5 30 5 28.500Z" fill="#fff" /><path d="M5 28.500Q5 25 8 25H27" stroke="#1786C7" stroke-width={2} fill="none" /><path d="M12.500 18.500L16 9.500L19.500 18.500M13.700 15.600H18.300" stroke="#fff" stroke-width={2.800} {...line} /></>)
export const TabQuests = I(<><rect x={3} y={8} width={26} height={19} rx={4} fill="#FFC52B" /><path d="M4 11L16 20L28 11V9.500Q27 8 25 8H7Q5 8 4 9.500Z" fill="#E9A100" /><circle cx={16} cy={18} r={5.500} fill="#FF4B5C" /><path d="M13.700 18l1.600 1.700l3-3.400" stroke="#fff" stroke-width={2} {...line} /></>)
export const TabShop = I(<><path d="M5 14H27V27Q27 29 25 29H7Q5 29 5 27Z" fill="#FFE3B8" /><rect x={14} y={18} width={9} height={11} rx={1.500} fill="#C2711F" /><rect x={8} y={18} width={4.500} height={5} rx={1.200} fill="#22A7F0" /><path d="M4 4H28L30 13A3.500 3.500 0 0 1 23 13.500A3.500 3.500 0 0 1 16 13.500A3.500 3.500 0 0 1 9 13.500A3.500 3.500 0 0 1 2 13Z" fill="#14B8A6" /><path d="M10.500 4H16V13.500A3.500 3.500 0 0 1 9 13.500ZM21.500 4H28L30 13A3.500 3.500 0 0 1 23 13.500Z" fill="#fff" /></>)
export const TabMe = I(<g fill="#FF7A1A"><path d="M16 15C20.500 15 25 20 25 24.500C25 28 22 29 19.800 28.200C17.300 27.300 14.700 27.300 12.200 28.200C10 29 7 28 7 24.500C7 20 11.500 15 16 15Z" /><ellipse cx={11.500} cy={8} rx={3.300} ry={4.600} /><ellipse cx={20.500} cy={8} rx={3.300} ry={4.600} /><ellipse cx={5} cy={14.500} rx={2.900} ry={4} transform="rotate(-20 5 14.500)" /><ellipse cx={27} cy={14.500} rx={2.900} ry={4} transform="rotate(20 27 14.500)" /></g>)

const solid = (d: string) => I(<path d={d} fill="currentColor" />)
const stroke = (d: string, w = 4) => I(<path d={d} stroke="currentColor" stroke-width={w} {...line} />)
export const Keyboard = I(<><rect x={3} y={8} width={26} height={17} rx={4} stroke="currentColor" stroke-width={3} fill="none" /><path d="M9 14h.1M14 14h.1M18.500 14h.1M23 14h.1M11 19.500H21" stroke="currentColor" stroke-width={3} {...line} /></>)
export const Letters = I(<><rect x={3} y={6} width={12} height={12} rx={3} stroke="currentColor" stroke-width={3} fill="none" /><rect x={17} y={14} width={12} height={12} rx={3} stroke="currentColor" stroke-width={3} fill="none" /></>)
export const Plus = stroke('M16 6V26M6 16H26', 5)
export const Close = stroke('M8 8L24 24M24 8L8 24', 4.500)
export const Check = stroke('M6.500 17L13 23.500L26 9.500', 5)
export const Down = stroke('M7 12L16 21L25 12', 4.500)
export const Search = I(<><circle cx={14} cy={14} r={8} fill="none" stroke="currentColor" stroke-width={4} /><path d="M20.500 20.500L26 26" stroke="currentColor" stroke-width={5} stroke-linecap="round" /></>)
export const Gear = I(<path fill="currentColor" fill-rule="evenodd" d="M13.500 2.500H18.500L19.400 6.300Q20.600 6.700 21.700 7.400L25 5.400L28.500 8.900L26.500 12.200Q27.100 13.300 27.500 14.500L30 15.200V19.800L27.200 20.500Q26.800 21.600 26.200 22.500L27.600 25.600L24.100 29L21.200 27.500Q20.300 28 19.200 28.400L18.400 30.500H13.600L12.800 28.400Q11.700 28 10.800 27.500L7.900 29L4.400 25.600L5.800 22.500Q5.200 21.600 4.800 20.500L2 19.800V15.200L4.500 14.500Q4.900 13.300 5.500 12.200L3.500 8.900L7 5.400L10.300 7.400Q11.400 6.700 12.600 6.300ZM16 12A5 5 0 1 0 16 22A5 5 0 1 0 16 12Z" />)
export const Pencil = solid('M21.500 4.500Q23 3 24.500 4.500L27.500 7.500Q29 9 27.500 10.500L25.500 12.500L19.500 6.500ZM17.800 8.200L23.800 14.200L11.500 26.500L4.800 28.200Q3.500 28.500 3.800 27.200L5.500 20.500Z')
export const Trash = solid('M12 3H20L21.500 6H27V10H5V6H10.500ZM7 12H25L23.500 27Q23.300 29 21.300 29H10.700Q8.700 29 8.500 27Z')
export const Speaker = I(<><path d="M4 12.500Q4 11 5.500 11H10L16.500 5.600Q18.500 4.200 18.500 6.600V25.400Q18.500 27.800 16.500 26.400L10 21H5.500Q4 21 4 19.500Z" fill="currentColor" /><path d="M22.500 11.500Q25 16 22.500 20.500M26 7.500Q31 16 26 24.500" stroke="currentColor" stroke-width={3} {...line} /></>)
export const Snail = I(<><path d="M3 25.500H24Q29 25.500 29 19V13" stroke="currentColor" stroke-width={4} {...line} /><circle cx={14} cy={16} r={8.500} fill="currentColor" /><path d="M14 16.500Q16.500 16.500 16 14T11.500 13.500T11.500 19T18.500 18.500" stroke="var(--on-icon, #fff)" stroke-width={2} {...line} /><path d="M26.500 12L25 7.500M29.500 12L30 7.500" stroke="currentColor" stroke-width={2.200} {...line} /></>)
export const Star = solid('M14.700 3.800Q16 1.400 17.300 3.800L20.600 10.500L28 11.600Q30.600 12.100 28.800 14L23.400 19.200L24.700 26.600Q25 29.300 22.700 28.200L16 24.700L9.300 28.200Q7 29.300 7.300 26.600L8.600 19.200L3.200 14Q1.400 12.100 4 11.600L11.400 10.500Z')
export const Repeat = stroke('M25.500 12.500A10.500 10.500 0 0 0 7 11.500M6.500 19.500A10.500 10.500 0 0 0 25 20.500M7 5.500V11.500H13M25 26.500V20.500H19', 4.200)
export const BoltSolid = solid('M18.500 2.500L6.500 17.500Q5.500 19 7.300 19H14L12.600 28.400Q12.500 30.300 14 28.900L25.600 14.400Q26.700 12.900 24.900 12.900H18.300L20.300 3.500Q20.400 1.300 18.500 2.500Z')
export const Trophy = solid('M9 3H23V5.500H28V10Q28 15.500 22 16.500Q20.500 19.500 18 20.300V24H21Q23 24 23 26V29H9V26Q9 24 11 24H14V20.300Q11.500 19.500 10 16.500Q4 15.500 4 10V5.500H9ZM9 8.700H7V10Q7 12.300 9 13ZM23 8.700V13Q25 12.300 25 10V8.700Z')
export const Backspace = I(<><path d="M11 6H27Q29.500 6 29.500 8.500V23.500Q29.500 26 27 26H11L2.800 17.300Q1.800 16 2.800 14.700Z" fill="currentColor" /><path d="M14.500 12L22.500 20M22.500 12L14.500 20" stroke="var(--on-icon, #fff)" stroke-width={3.200} {...line} /></>)
export const Clock = I(<><circle cx={16} cy={16} r={13} fill="currentColor" /><path d="M16 9V16.500L20.500 19.500" stroke="var(--on-icon, #fff)" stroke-width={3.200} {...line} /></>)
export const Target = I(<><circle cx={16} cy={16} r={13.500} fill="#FF4B5C" /><circle cx={16} cy={16} r={9} fill="#fff" /><circle cx={16} cy={16} r={4.800} fill="#FF4B5C" /></>)

export const Chest = ({ open, off, size = 56 }: { open?: boolean; off?: boolean; size?: number }) => (
  <svg class="icon" width={size} height={size} viewBox="0 0 56 52" aria-hidden="true">
    {open && <><ellipse cx={28} cy={22} rx={18} ry={7} fill="#5B3212" /><circle cx={20} cy={17} r={6} fill="#FF5C8D" /><circle cx={35} cy={16} r={6} fill="#22C3F3" /><circle cx={28} cy={13} r={6} fill="#FFC800" /></>}
    <path d={open ? 'M6 14Q7 2 18 2H38Q49 2 50 14L48 17H8Z' : 'M5 24Q5 8 18 8H38Q51 8 51 24Z'} fill={off ? 'var(--line-2)' : '#E9953A'} transform={open ? 'translate(0 -1) scale(1 .62)' : undefined} />
    <path d="M5 24H51V43Q51 49 45 49H11Q5 49 5 43Z" fill={off ? 'var(--line)' : '#C2711F'} />
    <path d="M12 24V49M44 24V49" stroke={off ? 'var(--line-2)' : '#FFC52B'} stroke-width={5} />{!open && <path d="M12 10V24M44 10V24" stroke={off ? 'var(--line)' : '#FFC52B'} stroke-width={5} />}
    <rect x={3} y={21} width={50} height={6} rx={3} fill={off ? 'var(--line-2)' : '#FFC52B'} /><circle cx={28} cy={28} r={7} fill={off ? 'var(--bg)' : '#FFE08A'} /><path d="M28 26V31" stroke={off ? 'var(--line-2)' : '#8E5226'} stroke-width={3} stroke-linecap="round" />
  </svg>
)
