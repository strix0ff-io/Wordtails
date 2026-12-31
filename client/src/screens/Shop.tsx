// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useState } from 'preact/hooks'
import { FREEZE_PRICE, MAX_FREEZES, OUTFITS, priceOf, ROOMS, showcase, type ShopItem } from '../../../shared/economy.ts'
import type { Mood, Who } from '../../../shared/types.ts'
import { api } from '../api.ts'
import { Character } from '../characters/index.tsx'
import { Room } from '../characters/rooms.tsx'
import { EyeGear, HeadGear, NeckGear, type Anchors } from '../characters/parts.tsx'
import { Freeze, Check } from '../icons.tsx'
import { sfx } from '../sound.ts'
import { act, busy, line, state, t } from '../store.ts'
import { haptic } from '../tg.ts'
import { Btn, Price, Says, SheetBox } from '../ui.tsx'

const DEMO: Anchors = {
  head: [50, 66], headScale: 0.82, flower: [51, 51, 1.5], cups: [[18, 66], [82, 66]], cupR: 15, top: 20,
  eyes: [[34, 50], [66, 50]], eyeR: 13, band: [[6, 40], [82, 16]], chain: [90, 82],
  neck: [50, 32], neckW: 30, neckUp: 12, neckScale: 1, shoulders: 43,
}
const ItemArt = ({ item }: { item: ShopItem }) => (
  <svg class="item-art" viewBox="0 0 100 100" aria-hidden="true">
    {item.slot === 'head' ? <HeadGear id={item.id} a={item.id === 'wizard' ? { ...DEMO, headScale: 0.95, head: [50, 72] } : DEMO} /> : item.slot === 'eyes' ? <EyeGear id={item.id} a={DEMO} /> : <NeckGear id={item.id} a={item.id === 'bow' ? { ...DEMO, neck: [50, 42] } : DEMO} />}
  </svg>
)

/** The old price crossed out next to the one of this week. */
const PriceNow = ({ item, day }: { item: ShopItem; day: string }) => {
  const now = priceOf(item, day)
  return <span class="price-now">{now < item.price && <s>{item.price}</s>}<Price n={now} /></span>
}

export function Shop() {
  const s = state.value!
  const day = s.today.day
  const week = showcase(day)
  const p = t.value.shop
  const [talk, setTalk] = useState<{ text: string; mood: Mood }>(() => ({ text: line('fox', 'shop'), mood: 'happy' }))
  const [open, setOpen] = useState<ShopItem | null>(null)
  const buy = async (id: string, price: number) => {
    if (s.buttons < price) { haptic.bad(); setTalk({ text: line('fox', 'noMoney'), mood: 'worry' }); setOpen(null); document.querySelector('main.scroll')?.scrollTo({ top: 0, behavior: 'smooth' }); return false }
    const ok = await act(() => api.buy(id))
    if (ok) { sfx.coin(); haptic.good(); setTalk({ text: line('fox', 'bought'), mood: 'celebrate' }) }
    return ok
  }
  const full = s.streak.freezes >= MAX_FREEZES
  const grid = (list: ShopItem[]) => (
    <div class="shop-grid">
      {list.map((o) => {
        const own = s.owned.includes(o.id)
        return (
          <button key={o.id} id={`item-${o.id}`} class={`card item ${own ? 'own' : ''}`} onClick={() => { haptic.tap(); setOpen(o) }}>
            <ItemArt item={o} /><b>{p.items[o.id]}</b>{own ? <span class="owned"><Check size={16} /> {p.owned}</span> : <PriceNow item={o} day={day} />}
          </button>
        )
      })}
    </div>
  )
  return (
    <div class="page shop">
      <div class="stall">
        <div class="awning" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
        <Says key={talk.text} who="fox" mood={talk.mood} size={150}>{talk.text}</Says>
      </div>
      <h1>{p.title}</h1>
      <div class="card shop-row">
        <Freeze size={52} />
        <div class="text"><b>{p.freeze}</b><small class="muted">{p.freezeText}</small><small class="b blue">{p.have(s.streak.freezes, MAX_FREEZES)}</small></div>
        <Btn id="buy-freeze" tone="white" small label={full ? p.full : undefined} disabled={full || busy.value} onClick={() => void buy('freeze', FREEZE_PRICE)}>{full ? <Check size={20} /> : <Price n={FREEZE_PRICE} />}</Btn>
      </div>
      <div class="window">
        <div class="window-head"><h2>{p.window}</h2><small>{p.windowLeft(week.daysLeft)}</small></div>
        <b class="shelf">{p.sets[week.set]}</b>{grid(OUTFITS.filter((o) => o.set === week.set))}
        <b class="shelf">{p.seasons[week.season]}</b>{grid(OUTFITS.filter((o) => o.season === week.season))}
      </div>
      <h2>{p.rooms}</h2><p class="muted">{p.roomsText}</p>
      <div class="rooms">
        {ROOMS.map((o) => {
          const own = s.owned.includes(o.id)
          return <button key={o.id} id={`item-${o.id}`} class={`card room-card ${own ? 'own' : ''}`} onClick={() => { haptic.tap(); setOpen(o) }}><Room who={o.room!} outfit={s.outfits[o.room!]} empty={!own} /><span class="room-line"><b>{p.roomNames[o.room!]}</b>{own ? <span class="owned"><Check size={16} /> {p.home}</span> : <PriceNow item={o} day={day} />}</span></button>
        })}
      </div>
      <h2>{p.outfits}</h2><p class="muted">{p.outfitsText}</p>
      {grid([...OUTFITS.filter((o) => !o.set && !o.season), ...OUTFITS.filter((o) => (o.set || o.season) && s.owned.includes(o.id) && o.set !== week.set && o.season !== week.season)])}
      <div class="card tip"><b>{p.how}</b><span class="muted">{p.howText}</span></div>
      {open && <Fitting item={open} onClose={() => setOpen(null)} onBuy={() => buy(open.id, priceOf(open, day))} />}
    </div>
  )
}

function Fitting({ item, onClose, onBuy }: { item: ShopItem; onClose: () => void; onBuy: () => Promise<boolean> }) {
  const s = state.value!
  const p = t.value.shop
  const own = s.owned.includes(item.id)
  const [who, setWho] = useState<Who>('dog')
  const price = priceOf(item, s.today.day)
  if (item.room) return (
    <SheetBox title={p.roomNames[item.room]!} onClose={onClose}>
      <Room who={item.room} mood="happy" outfit={s.outfits[item.room]} />
      <p class="muted">{p.roomsText}</p>
      {own ? <Btn tone="white" onClick={onClose}><Check size={18} class="ok" /> {p.home}</Btn> : <Btn id="buy-item" disabled={busy.value} onClick={() => void onBuy()}>{p.buy} <Price n={price} /></Btn>}
      {!own && s.buttons < price && <p class="muted small center">{p.need(price - s.buttons)}</p>}
    </SheetBox>
  )
  const slot = item.slot!
  const worn = s.outfits[who]?.[slot] === item.id
  return (
    <SheetBox title={p.items[item.id]} onClose={onClose}>
      <div class="fitting"><Preview who={who} item={item} /></div>
      <div class="seg wide">{(['dog', 'cat', 'fox', 'hedgehog'] as const).map((w) => <button key={w} class={who === w ? 'on' : ''} onClick={() => { haptic.select(); setWho(w) }}>{t.value.names[w]}</button>)}</div>
      {own
        ? <Btn id="wear" tone={worn ? 'white' : 'green'} disabled={busy.value} onClick={() => { sfx.pair(); void act(() => api.wear(who, slot, worn ? null : item.id)) }}>{worn ? p.off : p.wear}</Btn>
        : <Btn id="buy-item" disabled={busy.value} onClick={() => void onBuy()}>{p.buy} <Price n={price} /></Btn>}
      {!own && s.buttons < price && <p class="muted small center">{p.need(price - s.buttons)}</p>}
    </SheetBox>
  )
}
function Preview({ who, item }: { who: Who; item: ShopItem }) {
  const before = state.value!.outfits
  // Tried on without being bought: only this picture changes.
  return <Character who={who} mood="happy" outfit={{ ...before[who], [item.slot!]: item.id }} size={who === 'hedgehog' ? 170 : 210} />
}
