// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// The scenes with the characters for the README. art.ts opens this page once for each of them and
// writes what it shows into an SVG file: styles inside, no script, nothing from elsewhere.
import { render, type ComponentChildren } from 'preact'
import type { Mood, Outfit, Who } from '../../shared/types.ts'
import css from '../../client/src/characters/characters.css?raw'
import { Character } from '../../client/src/characters/index.tsx'

const q = new URLSearchParams(location.search)
/** Arabic text stands on the other side, so everybody turns round. Letters don't. */
const rtl = !!q.get('rtl')
const FONT = "Nunito, 'Varela Round', 'Arial Rounded MT Bold', ui-rounded, system-ui, 'Segoe UI', sans-serif"
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', monospace"

const BOX: Record<Who, [number, number, number, number]> = { dog: [0, -14, 240, 290], cat: [0, -14, 240, 290], fox: [-4, -14, 256, 290], hedgehog: [10, 58, 220, 218] }
interface Standing { who: Who; x: number; y: number; h: number; mood?: Mood; outfit?: Outfit; bare?: boolean; id?: string; children?: ComponentChildren }
/** Somebody whose feet stand at x, y. Children take the place of the arm on the right. */
const Stand = ({ who, x, y, h, mood, outfit, bare, children }: Standing) => {
  const [, , w0, h0] = BOX[who]
  const k = h / h0
  return (
    <svg x={x - (w0 * k) / 2} y={y - 267 * k + BOX[who][1] * k} width={w0 * k} height={h} viewBox={BOX[who].join(' ')} overflow="visible" data-who={who}>
      <Character who={who} mood={mood} outfit={outfit} bare={bare} />
      {children && <g data-arm>{children}</g>}
    </svg>
  )
}

/** An arm that ends in a pointing finger, drawn like the ones in parts.tsx. */
function Pointing({ from: [x, y], elbow: [ex, ey], to: [hx, hy], sleeve, cuff, paw, width }: { from: [number, number]; elbow: [number, number]; to: [number, number]; sleeve: string; cuff: string; paw: string; width: number }) {
  const a = Math.atan2(hy - ey, hx - ex)
  const r = width * 0.62
  const cx = hx - Math.cos(a) * r * 0.7
  const cy = hy - Math.sin(a) * r * 0.7
  const s = Math.sin(a) * width * 0.52
  const c = Math.cos(a) * width * 0.52
  return (
    <g class="point" style={{ transformOrigin: `${x}px ${y}px` }}>
      <path d={`M${x} ${y}Q${ex} ${ey} ${cx} ${cy}`} fill="none" stroke={sleeve} stroke-width={width} stroke-linecap="round" />
      <g transform={`translate(${hx} ${hy}) rotate(${(a * 180) / Math.PI})`}>
        <path d={`M${r * 0.5} ${-r * 0.35}H${r * 2.1}`} stroke={paw} stroke-width={r * 0.72} stroke-linecap="round" />
        <circle r={r} fill={paw} />
        <path d={`M${r * 0.72} ${r * 0.2}q${r * 0.3} ${r * 0.1} ${r * 0.1} ${r * 0.42}M${r * 0.3} ${r * 0.62}q${r * 0.3} ${r * 0.02} ${r * 0.2} ${r * 0.3}`} fill="none" stroke="rgba(0,0,0,.28)" stroke-width={2.4} stroke-linecap="round" />
      </g>
      <path d={`M${cx - s} ${cy + c}L${cx + s} ${cy - c}`} stroke={cuff} stroke-width={7} stroke-linecap="round" />
    </g>
  )
}

const Tile = ({ ch, size = 52, r = 0 }: { ch: string; size?: number; r?: number }) => (
  <g transform={`${rtl ? 'scale(-1 1) ' : ''}rotate(${r}) scale(${size / 68})`}>
    <rect x={-34} y={-30} width={68} height={68} rx={16} fill="#C6D0DA" /><rect x={-33} y={-35} width={66} height={66} rx={15} fill="#fff" stroke="#DCE3EA" stroke-width={2} />
    <text y={14} text-anchor="middle" font-family={FONT} font-weight={900} font-size={44} fill="#3C4650">{ch}</text>
  </g>
)
const Coin = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 12})`}><circle r={12} fill="#FF7FA6" /><circle r={9} fill="none" stroke="#E0456F" stroke-width={2} /><g fill="#B52A52"><circle cx={-3} cy={-3} r={1.7} /><circle cx={3} cy={-3} r={1.7} /><circle cx={-3} cy={3} r={1.7} /><circle cx={3} cy={3} r={1.7} /></g></g>
)

interface Scene { w: number; h: number; css: string; draw: () => ComponentChildren }
const SCENES: Record<string, Scene> = {
  icon: {
    w: 640, h: 640, css: '',
    draw: () => <>
      <clipPath id="round"><rect width={640} height={640} rx={144} /></clipPath>
      <g clip-path="url(#round)">
        <rect width={640} height={640} fill="#FF7A1A" /><path d="M0 470C140 410 480 410 640 470V640H0Z" fill="#E8620A" />
        <svg x={62} y={66} width={516} height={624} viewBox="0 -14 240 290" overflow="visible"><Character who="dog" mood="happy" bare /></svg>
      </g>
    </>,
  },
  team: {
    w: 880, h: 274, css: '.t1 .c-breathe{animation-delay:-.8s!important}.t2 .c-breathe{animation-delay:-1.9s!important}.t3 .c-breathe{animation-delay:-2.6s!important}',
    draw: () => <>
      <Stand who="dog" x={128} y={262} h={262} mood="happy" />
      <g class="t1"><Stand who="cat" x={338} y={262} h={262} mood="idle" /></g>
      <g class="t2"><Stand who="fox" x={546} y={262} h={262} mood="cheer" /></g>
      <g class="t3"><Stand who="hedgehog" x={770} y={262} h={184} mood="happy" /></g>
    </>,
  },
  mail: {
    w: 460, h: 300,
    css: [0, 1, 2, 3].map((i) => `.fly${i}{animation:fly${i} 6s cubic-bezier(.45,.05,.6,1) infinite;animation-delay:${-1.5 * i}s}@keyframes fly${i}{0%{transform:translate(${480 + i * 6}px,${[70, 200, 40, 150][i]}px) rotate(${[20, -24, -14, 26][i]}deg);opacity:0}8%{opacity:1}70%{opacity:1;transform:translate(248px,196px) rotate(0) scale(.8)}78%,100%{transform:translate(206px,232px) rotate(0) scale(.2);opacity:0}}`).join('') + '.chr-dog .c-bag{animation:gulp 1.5s ease-in-out infinite;transform-box:fill-box;transform-origin:center;animation-delay:-.3s}@keyframes gulp{0%,14%,100%{transform:scale(1)}5%{transform:scale(1.14,.9)}}',
    draw: () => <>
      <Stand who="dog" x={140} y={284} h={276} mood="happy" />
      {['ñ', 'あ', 'Я', 'ß'].map((ch, i) => <g key={ch} class={`fly${i}`} transform={`translate(${[330, 400, 300, 420][i]} ${[60, 210, 160, 110][i]})`}><Tile ch={ch} /></g>)}
    </>,
  },
  cat: {
    w: 330, h: 300, css: '.chr-cat .c-pupil{transform:translate(3.5px,1px)}.chr-cat .c-head{animation:look 6s ease-in-out infinite!important}@keyframes look{0%,40%,100%{transform:rotate(0)}48%,92%{transform:rotate(5deg)}}.point{animation:poke 3s ease-in-out infinite}@keyframes poke{0%,50%,100%{transform:rotate(0)}58%{transform:rotate(-7deg)}66%{transform:rotate(2deg)}74%{transform:rotate(-6deg)}84%{transform:rotate(0)}}.mark{animation:mark 3s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes mark{0%,52%{opacity:0;transform:scale(.4)}62%,90%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.8)}}',
    draw: () => <>
      <Stand who="cat" x={118} y={284} h={280} mood="idle"><Pointing from={[143, 156]} elbow={[186, 172]} to={[218, 150]} sleeve="#FFC21F" cuff="#E29F00" paw="#4B557E" width={18} /></Stand>
      <g class="mark" stroke="#FF4F64" stroke-width={7} stroke-linecap="round"><path d="M268 132L284 122M274 154H294M268 176L284 186" /></g>
    </>,
  },
  start: {
    w: 760, h: 330,
    css: '.typed{animation:typed 7s steps(9,end) infinite}@keyframes typed{0%,6%{transform:translateX(0)}32%,100%{transform:translateX(262px)}}.caret{animation:caret 7s steps(9,end) infinite}@keyframes caret{0%,6%{transform:translateX(0)}32%,100%{transform:translateX(262px)}}.blink{animation:blinking 1s steps(1) infinite}@keyframes blinking{50%{opacity:0}}.ok{animation:ok 7s ease-out infinite;transform-box:fill-box;transform-origin:center}@keyframes ok{0%,42%{opacity:0;transform:scale(.3)}47%{opacity:1;transform:scale(1.25)}51%,96%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1)}}.point{animation:show 7s ease-in-out infinite}@keyframes show{0%,6%,44%,100%{transform:rotate(0)}12%{transform:rotate(-5deg)}18%{transform:rotate(1deg)}24%{transform:rotate(-5deg)}32%{transform:rotate(0)}}.tag{animation:swing 3.6s ease-in-out infinite;transform-origin:636px 232px}@keyframes swing{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg)}}.chr-fox .c-pupil{transform:translate(3px,-1px)}',
    draw: () => <>
      <path d="M300 60V304M706 60V304" stroke="#A9714B" stroke-width={12} stroke-linecap="round" />
      <ellipse cx={504} cy={306} rx={232} ry={9} fill="rgba(127,140,155,.25)" />
      <rect x={284} y={236} width={440} height={66} rx={12} fill="#C98A5E" /><rect x={274} y={228} width={460} height={20} rx={10} fill="#DDA277" />
      <path d="M306 266H702M306 284H702" stroke="#B4774D" stroke-width={3} stroke-linecap="round" />
      <rect x={326} y={96} width={356} height={104} rx={18} fill="#22303C" /><rect x={326} y={96} width={356} height={104} rx={18} fill="none" stroke="#0FA394" stroke-width={6} />
      <g fill="#FF5F57"><circle cx={348} cy={117} r={5} /><circle cx={364} cy={117} r={5} fill="#FFC52B" /><circle cx={380} cy={117} r={5} fill="#7EDB66" /></g>
      <clipPath id="line"><rect x={340} y={126} width={330} height={64} /></clipPath>
      <text x={352} y={172} font-family={MONO} font-weight={700} font-size={44} fill="#fff" textLength={236} lengthAdjust="spacingAndGlyphs">npm start</text>
      <g clip-path="url(#line)"><g class="typed"><rect x={350} y={130} width={320} height={58} fill="#22303C" /></g></g>
      <g class="caret"><rect class="blink" x={352} y={138} width={5} height={42} rx={2} fill="#FFC52B" /></g>
      <g class="ok"><circle cx={640} cy={158} r={21} fill="#38A11C" /><path d="M630 158l7 8l13 -15" fill="none" stroke="#fff" stroke-width={6} stroke-linecap="round" stroke-linejoin="round" /></g>
      <g>{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${280 + i * 56} 24H${336 + i * 56}V64a28 28 0 0 1 -56 0Z`} fill={i % 2 ? '#fff' : '#0FA394'} stroke={i % 2 ? '#DCE3EA' : '#0FA394'} stroke-width={2} />)}<rect x={272} y={14} width={464} height={16} rx={8} fill="#0C8F82" /></g>
      <g class="tag"><path d="M636 232V250" stroke="#7A5A45" stroke-width={3} /><path d="M606 250H666a8 8 0 0 1 8 8V284a8 8 0 0 1 -8 8H606a8 8 0 0 1 -8 -8V258a8 8 0 0 1 8 -8Z" fill="#FFF6DF" stroke="#E5CFA0" stroke-width={2} /><Coin x={620} y={271} r={12} /><text x={638} y={281} font-family={FONT} font-weight={900} font-size={28} fill="#B52A52">0</text></g>
      <Stand who="fox" x={140} y={306} h={286} mood="happy"><Pointing from={[140, 166]} elbow={[176, 178]} to={[206, 142]} sleeve="#FFE08A" cuff="#F2BE3A" paw="#4A2418" width={20} /></Stand>
    </>,
  },
  lock: {
    w: 330, h: 270,
    css: '.chr-hedgehog .c-pupil{animation:watch 5s ease-in-out infinite}@keyframes watch{0%,18%,100%{transform:translate(-3px,0)}30%,48%{transform:translate(3.5px,0)}60%,88%{transform:translate(3px,1px)}}.lock{animation:rattle 5s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes rattle{0%,60%,82%,100%{transform:rotate(0)}64%{transform:rotate(-3deg)}68%{transform:rotate(3deg)}72%{transform:rotate(-2deg)}76%{transform:rotate(1deg)}}',
    draw: () => <>
      <Stand who="hedgehog" x={126} y={256} h={236} mood="worry" />
      <g class="lock">
        <path d="M232 178V156a29 29 0 0 1 58 0V178" fill="none" stroke="#8FA0B0" stroke-width={13} stroke-linecap="round" />
        <rect x={212} y={174} width={98} height={82} rx={18} fill="#E5A100" /><rect x={212} y={170} width={98} height={78} rx={18} fill="#FFC52B" />
        <circle cx={261} cy={202} r={10} fill="#7A5200" /><path d="M261 204V224" stroke="#7A5200" stroke-width={9} stroke-linecap="round" />
        <path d="M226 188V206" stroke="#FFE59A" stroke-width={6} stroke-linecap="round" />
      </g>
    </>,
  },
  bye: {
    w: 840, h: 130,
    css: '.pop{animation:peek 9s cubic-bezier(.3,1.3,.6,1) infinite}@keyframes peek{0%,4%,96%,100%{transform:translateY(96px)}10%,90%{transform:translateY(0)}}' + [0, 1, 2, 3].map((i) => `.b${i}{animation-delay:${i * 0.35 - 9}s}`).join(''),
    draw: () => <>
      <clipPath id="edge"><rect x={0} y={-60} width={840} height={184} /></clipPath>
      <g clip-path="url(#edge)">{(['dog', 'fox', 'cat', 'hedgehog'] as const).map((who, i) => <g key={who} class={`pop b${i}`}><Stand who={who} x={150 + i * 180} y={who === 'hedgehog' ? 176 : 224} h={who === 'hedgehog' ? 170 : 236} mood={who === 'cat' ? 'idle' : 'happy'} bare /></g>)}</g>
      <path d="M40 124H800" stroke="rgba(127,140,155,.45)" stroke-width={5} stroke-linecap="round" />
    </>,
  },
}

const s = SCENES[q.get('scene') ?? 'icon']!
const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => l && !/^\.portrait|prefers-reduced/.test(l)).join('\n')
render(
  <svg xmlns="http://www.w3.org/2000/svg" width={s.w} height={s.h} viewBox={`0 0 ${s.w} ${s.h}`} id="scene">
    <style>{`svg{--ground:rgba(127,140,155,.25);--think:#A9B6C3}${rules}${s.css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}`}</style>
    {rtl ? <g transform={`translate(${s.w} 0) scale(-1 1)`}>{s.draw()}</g> : s.draw()}
  </svg>, document.body)

// The arm drawn here takes the place of the one the character came with.
for (const own of document.querySelectorAll('[data-arm]')) { own.parentElement!.querySelector('.c-arm-r')!.replaceWith(...own.childNodes); own.remove() }
for (const e of document.querySelectorAll('#scene svg.chr')) { const [w, h] = e.getAttribute('viewBox')!.split(' ').slice(2); e.setAttribute('width', w!); e.setAttribute('height', h!); e.setAttribute('x', e.getAttribute('viewBox')!.split(' ')[0]!); e.setAttribute('y', e.getAttribute('viewBox')!.split(' ')[1]!); e.removeAttribute('style') }
document.body.dataset.ready = '1'
