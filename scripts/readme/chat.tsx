// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// A drawing of a chat with the dog, for chat.ts. The words are the real answers of the bot, the look is our own.
import '@fontsource-variable/nunito'
import '@fontsource-variable/nunito/index.css'
import { render } from 'preact'
import '../../client/src/styles.css'
import '../../client/src/characters/characters.css'
import { Character, Portrait } from '../../client/src/characters/index.tsx'

export interface Talk { lang: string; rtl: boolean; lines: { me?: string; bot?: string; buttons?: string[]; press?: string; then?: string; after?: string[] }[] }
const talk = (window as unknown as { talk: Talk }).talk

const css = `
html,body{height:100%;margin:0;overflow:hidden}
body{background:#FFE4B5;font-weight:700;color:#3C4650}
#app{display:block;height:100%;max-width:none;background:none}
.wt-sky{position:absolute;inset:0;overflow:hidden}
.wt-sky i{position:absolute;font:900 34px 'Nunito Variable';color:#E9A94B;opacity:.28}
.wt-hill{position:absolute;left:-40px;right:-40px;bottom:-60px;height:150px;border-radius:50%;background:#F7B85A}
.wt-host{position:absolute;bottom:8px;inset-inline-start:2px;width:112px;height:130px;--ground:rgba(120,70,0,.18)}
.wt-talk{position:absolute;inset:16px 14px 0;display:flex;flex-direction:column;justify-content:flex-start;gap:10px}
.wt-msg{display:none;gap:8px;align-items:flex-start;max-width:94%}
.wt-msg.on{display:flex;animation:in .32s cubic-bezier(.3,1.4,.5,1) both}
.wt-me{align-self:flex-end}
.wt-bubble{padding:10px 14px;border-radius:20px;font-size:16.5px;line-height:1.36;white-space:pre-line;unicode-bidi:plaintext;text-align:start}
.wt-me .wt-bubble{background:#EE5F00;color:#fff;border-end-end-radius:6px;box-shadow:0 3px 0 #B94A00}
.wt-bot .wt-bubble{background:#fff;border-start-start-radius:6px;box-shadow:0 3px 0 #E7BF80}
.wt-keys{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}
.wt-keys b{padding:6px 12px;border-radius:12px;background:#fff;border:2px solid #F0C98C;box-shadow:0 2px 0 #E7BF80;font-size:15px;font-weight:800;color:#B94A00;unicode-bidi:plaintext}
.wt-keys b.hit{background:#FFC52B;border-color:#E5A100}
.wt-dots{display:inline-flex;gap:5px;padding:5px 2px}.wt-dots i{width:9px;height:9px;border-radius:50%;background:#C9A26A;animation:hop .9s ease-in-out infinite}.wt-dots i:nth-child(2){animation-delay:.15s}.wt-dots i:nth-child(3){animation-delay:.3s}
@keyframes jump2{0%,100%{transform:none}35%{transform:translateY(-14px)}}.wt-host.on{animation:jump2 .45s ease-out}
@keyframes hop{0%,60%,100%{transform:none}30%{transform:translateY(-6px)}}
@keyframes in{from{opacity:0;transform:translateY(16px) scale(.94)}}
.b1,.b2{display:none}.b1.on,.b2.on{display:block}
`
const Keys = ({ list, press }: { list: string[]; press?: string }) => <div class="wt-keys">{list.map((b) => <b key={b} id={b === press ? 'press' : undefined}>{b}</b>)}</div>
const Bot = ({ i, l }: { i: number; l: Talk['lines'][number] }) => (
  <div class="wt-msg wt-bot" id={`m${i}`}>
    <Portrait who="dog" mood="happy" size={38} />
    <div>
      <div class="wt-bubble" id={`wait${i}`}><span class="wt-dots"><i /><i /><i /></span></div>
      <div class="b1" id={`a${i}`}><div class="wt-bubble">{l.bot}</div>{l.buttons && <Keys list={l.buttons} press={l.press} />}</div>
      {l.then && <div class="b2" id={`b${i}`}><div class="wt-bubble">{l.then}</div>{l.after && <Keys list={l.after} />}</div>}
    </div>
  </div>
)
document.documentElement.lang = talk.lang
document.documentElement.dir = talk.rtl ? 'rtl' : 'ltr'
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`)
render(<>
  <div class="wt-sky">{['ñ', 'あ', 'Я', 'é', 'ß', '字', 'ç', 'ع'].map((c, i) => <i key={c} style={{ left: `${[4, 80, 40, 88, 12, 70, 52, 30][i]}%`, top: `${[6, 12, 38, 46, 64, 74, 84, 22][i]}%`, transform: `rotate(${[-14, 10, 8, -9, 16, -12, 9, -8][i]}deg)` }}>{c}</i>)}<div class="wt-hill" /></div>
  <div class="wt-host" id="host"><Character who="dog" mood="happy" still /></div>
  <div class="wt-talk">{talk.lines.map((l, i) => l.me ? <div class="wt-msg wt-me" id={`m${i}`} key={i}><div class="wt-bubble">{l.me}</div></div> : <Bot key={i} i={i} l={l} />)}</div>
</>, document.getElementById('app')!)
document.body.dataset.ready = '1'
