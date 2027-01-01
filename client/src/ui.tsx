// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { ComponentChildren } from 'preact'
import { createPortal } from 'preact/compat'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { isRtl } from '../../shared/languages.ts'
import type { Mood, Outfit, Who } from '../../shared/types.ts'
import { Character, Portrait } from './characters/index.tsx'
import { ButtonCoin, Check, Close, Speaker } from './icons.tsx'
import { tagOf } from './locale.ts'
import { sfx, speak } from './sound.ts'
import { state, t, toasts } from './store.ts'
import { haptic, pushBack, tg } from './tg.ts'

type Tone = 'brand' | 'green' | 'red' | 'blue' | 'white' | 'ghost' | 'yellow'
interface BtnProps { children: ComponentChildren; onClick?: () => void; tone?: Tone; disabled?: boolean; small?: boolean; class?: string; id?: string; type?: 'button' | 'submit'; quiet?: boolean; label?: string }
export function Btn({ children, onClick, tone = 'brand', disabled, small, class: c = '', id, type = 'button', quiet, label }: BtnProps) {
  return (
    <button id={id} type={type} aria-label={label} class={`btn ${tone} ${small ? 'small' : ''} ${c}`} disabled={disabled} onClick={() => { haptic.tap(); if (!quiet) sfx.tap(); onClick?.() }}>
      <span>{children}</span>
    </button>
  )
}

/** Text in a language being learned: right direction, right font variants, right hyphenation. */
export const Word = ({ children, lang, class: c = '' }: { children: string; lang: string; class?: string }) => (
  <bdi lang={tagOf(lang)} dir={isRtl(lang) ? 'rtl' : 'ltr'} class={`word ${c}`}>{children}</bdi>
)

export const outfitOf = (who: Who): Outfit | undefined => state.value?.outfits[who]
export const inviteTo = (url: string, text: string) => {
  const link = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`
  if (tg) tg.openTelegramLink(link); else window.open(link, '_blank', 'noopener')
}
export const Actor = (p: { who: Who; mood?: Mood; size?: number | string; talking?: boolean; class?: string }) => <Character {...p} outfit={outfitOf(p.who)} />
export const Face = (p: { who: Who; mood?: Mood; size?: number }) => <Portrait {...p} outfit={outfitOf(p.who)} />

/** A character with a speech bubble. */
export function Says({ who, mood = 'idle', children, size = 120, side = 'right', class: c = '' }: { who: Who; mood?: Mood; children: ComponentChildren; size?: number; side?: 'right' | 'top'; class?: string }) {
  const [talking, setTalking] = useState(true)
  useEffect(() => { const x = setTimeout(() => setTalking(false), 1400); return () => clearTimeout(x) }, [])
  return (
    <div class={`says ${side} ${c}`}>
      <Actor who={who} mood={mood} size={who === 'hedgehog' ? size * 0.82 : size} talking={talking} />
      <div class="bubble">{children}</div>
    </div>
  )
}

export function SheetBox({ onClose, children, title, full }: { onClose: () => void; children: ComponentChildren; title?: string; full?: boolean }) {
  const [closing, setClosing] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const done = useRef(onClose)
  done.current = onClose
  const close = () => { setClosing(true); setTimeout(() => done.current(), 170) }
  useEffect(() => pushBack(close), [])
  useLayoutEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus({ preventScroll: true })
    return () => before?.focus?.({ preventScroll: true })
  }, [])
  // Outside of whatever opened it: a scrolled page would carry the sheet away.
  return createPortal(
    <div class={`overlay ${closing ? 'closing' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
      <div class={`sheet ${full ? 'full' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        <div class="sheet-head">
          <h2>{title}</h2>
          <button class="icon-btn" aria-label={t.value.common.close} onClick={close}><Close size={24} /></button>
        </div>
        <div class="sheet-body">{children}</div>
      </div>
    </div>, document.getElementById('app')!)
}

export const Bar = ({ value, tone = '', class: c = '' }: { value: number; tone?: string; class?: string }) => (
  <div class={`bar ${tone} ${c}`}><i style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></div>
)
export const Strength = ({ level }: { level: number }) => (
  <span class={`strength s${level}`} role="img" aria-label={t.value.list.strength[level]}>{[1, 2, 3, 4, 5].map((i) => <i key={i} class={i <= level ? 'on' : ''} />)}</span>
)
export const Price = ({ n, size = 22 }: { n: number; size?: number }) => <span class="price"><ButtonCoin size={size} />{n}</span>

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button class={`toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => { haptic.select(); onChange(!on) }}><i /></button>
}

export function SpeakBtn({ wordId, big, small, auto, rate, children, onFail, after = 350 }: { wordId: number; big?: boolean; small?: boolean; auto?: boolean; rate?: number; children?: ComponentChildren; onFail?: () => void; after?: number }) {
  const [playing, setPlaying] = useState(false)
  const taps = useRef(0)
  const play = async () => {
    const mine = ++taps.current
    // A second tap calls off the first one, and the button belongs to the second.
    const rest = () => { if (mine === taps.current) setPlaying(false) }
    setPlaying(true)
    const heard = await speak(wordId, rate)
    if (heard === 'cancelled') { rest(); return }
    setTimeout(rest, 700)
    if (heard === 'failed') onFail?.()
  }
  // Not `useEffect`: that one tidies up a moment after the button is gone, and the timer could still go off in between.
  useLayoutEffect(() => { if (auto) { const x = setTimeout(() => void play(), after); return () => clearTimeout(x) } return undefined }, [wordId])
  return (
    <button type="button" class={`speak ${big ? 'big' : ''} ${small ? 'small' : ''} ${playing ? 'playing' : ''}`} aria-label={t.value.common.play} onClick={(e) => { e.stopPropagation(); haptic.tap(); void play() }}>
      {children ?? <Speaker size={big ? 52 : small ? 20 : 26} />}
    </button>
  )
}

export function Toasts() {
  return (
    <div class="toasts" role="status">
      {toasts.value.map((x) => (
        <div class="toast" key={x.id}>
          {x.who ? <Face who={x.who} size={34} mood="happy" /> : x.icon === 'check' ? <Check size={22} class="ok" /> : x.icon === 'cross' ? <Close size={22} class="bad" /> : null}
          <span>{x.text}</span>{x.icon === 'button' && <ButtonCoin size={22} />}
        </div>
      ))}
    </div>
  )
}

/** Counts up to a number, for moments when it has just grown. */
export function CountUp({ from = 0, to, ms = 700, show }: { from?: number; to: number; ms?: number; /** Writes the number, for example as a percentage. */ show?: (n: number) => string }) {
  const [n, setN] = useState(from)
  useEffect(() => {
    const start = performance.now()
    let raf = 0
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, now - start) / ms)
      setN(Math.round(from + (to - from) * (1 - (1 - k) ** 3)))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [from, to])
  return <>{show ? show(n) : n}</>
}

const PAPER = ['#FF7A1A', '#FFC800', '#22C3F3', '#4CC22B', '#FF5C8D', '#14B8A6']
export function Confetti({ n = 70 }: { n?: number }) {
  const [bits] = useState(() => Array.from({ length: n }, (_, i) => ({
    x: Math.random() * 100, d: Math.random() * 0.7, t: 2.2 + Math.random() * 1.6, r: Math.random() * 720 - 360, s: 7 + Math.random() * 8, sway: Math.random() * 120 - 60, c: PAPER[i % PAPER.length], round: i % 3 === 0,
  })))
  return (
    <div class="confetti" aria-hidden="true">
      {bits.map((b, i) => <i key={i} style={{ left: `${b.x}%`, width: `${b.s}px`, height: `${b.round ? b.s : b.s * 1.6}px`, borderRadius: b.round ? '50%' : '2px', background: b.c, animationDelay: `${b.d}s`, animationDuration: `${b.t}s`, '--r': `${b.r}deg`, '--sway': `${b.sway}px` } as Record<string, string>} />)}
    </div>
  )
}
