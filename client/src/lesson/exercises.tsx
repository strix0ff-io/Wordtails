// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { ComponentChildren, RefObject } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Graded } from '../../../shared/grade.ts'
import { isRtl } from '../../../shared/languages.ts'
import { graphemes, joinWords, scriptOf } from '../../../shared/text.ts'
import type { Exercise, FixEx, MatchEx, Mood, Response, SpeedEx, TilesEx } from '../../../shared/types.ts'
import { Backspace, Clock, Keyboard, Letters, Snail, Speaker } from '../icons.tsx'
import { isEnter, setTyping, typing } from './typing.ts'
import { tagOf } from '../locale.ts'
import { sfx, speak } from '../sound.ts'
import { t } from '../store.ts'
import { haptic } from '../tg.ts'
import { Example } from '../screens/AddWords.tsx'
import { Actor, Bar, Btn, SpeakBtn, Word } from '../ui.tsx'

export interface ExProps<E extends Exercise = Exercise> {
  ex: E; lang: string; base: string
  result: Graded | null
  mood: Mood
  /** Speech plays by itself only for people who can listen right now. */
  voice: boolean
  onAnswer: (r: Response | null) => void
  /** How the word of the exercise is read, for scripts the learner may not know. */
  reading?: string
  /** Skips the "check" button. */
  onSubmit: (r: Response) => void
}

const joined = (lang: string) => ['arabic', 'devanagari', 'bengali', 'tamil', 'thai'].includes(scriptOf(lang))
const sizeClass = (s: string) => (graphemes(s).length > 26 ? 'xl' : graphemes(s).length > 14 ? 'l' : '')

/** The character asks, the bubble holds the question. */
function Ask({ ex, mood, children }: { ex: Exercise; mood: Mood; children: ComponentChildren }) {
  return (
    <div class="ask">
      <Actor who={ex.who} mood={mood} size={ex.who === 'hedgehog' ? 'calc(var(--actor) * .84)' : 'var(--actor)'} />
      <div class="bubble">{children}</div>
    </div>
  )
}

const Term = ({ children, lang, id, audio, auto, reading }: { children: string; lang: string; id: number; audio: boolean; auto?: boolean; reading?: string }) => (
  <>
    <span class="ask-term">{audio && <SpeakBtn wordId={id} auto={auto} />}<Word lang={lang} class={`prompt ${sizeClass(children)}`}>{children}</Word></span>
    {reading && <Reading text={reading} />}
  </>
)
/** The reading helps, and giving it away would spoil the exercise: so it waits behind a tap. */
function Reading({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  return open ? <span class="reading muted">{text}</span> : <button type="button" class="reading-btn" onClick={() => { haptic.select(); setOpen(true) }}>{t.value.list.showReading}</button>
}

function Options({ options, correct, picked, result, lang, onPick }: { options: string[]; correct: number; picked: number; result: Graded | null; lang: string; onPick: (i: number) => void }) {
  return (
    <div class="options" role="radiogroup">
      {options.map((o, i) => (
        <button key={i} role="radio" aria-checked={picked === i} disabled={!!result} class={`card option ${picked === i ? 'picked' : ''} ${result && i === correct ? 'good' : ''} ${result && !result.ok && picked === i ? 'bad' : ''}`}
          onClick={() => { haptic.select(); sfx.tap(); onPick(i) }}>
          <Word lang={lang} class={sizeClass(o)}>{o}</Word>
        </button>
      ))}
    </div>
  )
}

function Listen({ id, big }: { id: number; big?: boolean }) {
  const [broken, setBroken] = useState(false)
  return (
    <div class={`listen ${big ? 'big' : ''}`}>
      <SpeakBtn wordId={id} big auto onFail={() => setBroken(true)}><Speaker size={46} /></SpeakBtn>
      <SpeakBtn wordId={id} rate={0.68}><Snail size={30} /></SpeakBtn>
      {broken && <small class="error">{t.value.lesson.noAudioNow}</small>}
    </div>
  )
}

function TypeBox({ lang, keys, result, onAnswer, onEnter, box, off }: { lang: string; keys: string[]; result: Graded | null; onAnswer: (r: Response | null) => void; onEnter: () => void; box?: RefObject<HTMLTextAreaElement | null>; /** Waiting behind the letters. */ off?: boolean }) {
  const [text, setText] = useState('')
  const mine = useRef<HTMLTextAreaElement>(null)
  const ref = box ?? mine
  // With a full set of letters nobody needs a foreign keyboard, so the phone's own one stays closed.
  const bank = keys.length > 0 && scriptOf(lang) !== 'latin' && keys.length >= 6
  const change = (s: string) => { setText(s); onAnswer(s.trim() ? { text: s } : null) }
  useEffect(() => { if (!bank && !off) ref.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => { if (result) ref.current?.blur() }, [result])
  const put = (k: string) => {
    haptic.select(); sfx.tap()
    const el = ref.current!
    const a = el.selectionStart ?? text.length
    const b = el.selectionEnd ?? text.length
    change(text.slice(0, a) + k + text.slice(b))
    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = a + k.length })
  }
  const erase = () => {
    haptic.select()
    change(graphemes(text).slice(0, -1).join(''))
  }
  return (
    <div class={`type-box ${off ? 'off' : ''}`} aria-hidden={off}>
      <textarea id="answer" ref={ref} tabIndex={off ? -1 : undefined} rows={2} value={text} lang={tagOf(lang)} dir={isRtl(lang) ? 'rtl' : 'ltr'} disabled={!!result} class={result ? (result.ok ? 'good' : 'bad') : ''}
        placeholder={t.value.lesson.placeholder} maxLength={200} autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck={false} enterkeyhint="done"
        onInput={(e) => change(e.currentTarget.value)} onKeyDown={(e) => { if (isEnter(e)) { e.preventDefault(); onEnter() } }} />
      {keys.length > 0 && !result && (
        <div class={`keys ${bank ? 'bank' : ''}`} dir={isRtl(lang) ? 'rtl' : 'ltr'} aria-label={t.value.lesson.keys}>
          {keys.map((k) => <button type="button" key={k} class={`key ${k === ' ' ? 'space' : ''}`} onPointerDown={(e) => e.preventDefault()} onClick={() => put(k)}>{k === ' ' ? t.value.lesson.space : <Word lang={lang}>{k}</Word>}</button>)}
          {bank && <button type="button" class="key erase" aria-label={t.value.lesson.erase} onPointerDown={(e) => e.preventDefault()} onClick={erase}><Backspace size={24} class="turns" /></button>}
        </div>
      )}
    </div>
  )
}

function Tiles({ ex, lang, result, onAnswer, onEnter }: { ex: TilesEx; lang: string; result: Graded | null; onAnswer: (r: Response | null) => void; onEnter: () => void }) {
  const [used, setUsed] = useState<number[]>([])
  const rtl = isRtl(lang)
  const byHand = typing.value
  const box = useRef<HTMLTextAreaElement>(null)
  const written = useRef<Response | null>(null)
  const built = (u: number[]): Response | null => (u.length ? { text: u.map((i) => ex.tiles[i]).join(ex.joiner) } : null)
  const set = (u: number[]) => { haptic.select(); sfx.tap(); setUsed(u); onAnswer(built(u)) }
  const swap = () => {
    haptic.select()
    // A phone opens its keyboard only for a field that gets the focus within the tap itself. The
    // field is there all the time for that reason, out of sight while letters are used.
    if (!byHand) box.current?.focus({ preventScroll: true }); else box.current?.blur()
    setTyping(!byHand)
    onAnswer(byHand ? built(used) : written.current)
  }
  const asText = ex.joiner === '' && joined(lang)
  return (
    <div class="tiles-ex">
      {!result && <button type="button" id="tiles-mode" class="link tiles-mode" onPointerDown={(e) => e.preventDefault()} onClick={swap}>{byHand ? <Letters size={20} /> : <Keyboard size={20} />}{byHand ? (ex.joiner === ' ' ? t.value.lesson.useWords : t.value.lesson.useLetters) : t.value.lesson.useKeyboard}</button>}
      <TypeBox lang={lang} keys={[]} result={result} box={box} off={!byHand} onAnswer={(r) => { written.current = r && 'text' in r ? { text: r.text, typed: true } : null; onAnswer(written.current) }} onEnter={onEnter} />
      {!byHand && <div class="tiles-letters" dir={rtl ? 'rtl' : 'ltr'}>
        <div class={`answer-line ${result ? (result.ok ? 'good' : 'bad') : ''}`}>
          {asText && used.length > 0
            ? <button class="joined" disabled={!!result} onClick={() => set(used.slice(0, -1))}><Word lang={lang}>{used.map((i) => ex.tiles[i]).join('')}</Word><Backspace size={24} class="turns" /></button>
            : used.map((i) => <button key={i} class="tile" disabled={!!result} onClick={() => set(used.filter((x) => x !== i))}><Word lang={lang}>{ex.tiles[i]!}</Word></button>)}
        </div>
        <div class="bank">
          {ex.tiles.map((x, i) => <button key={i} data-tile={x} class={`tile ${used.includes(i) ? 'used' : ''}`} disabled={!!result || used.includes(i)} onClick={() => set([...used, i])}><Word lang={lang}>{x}</Word></button>)}
        </div>
      </div>}
    </div>
  )
}

/** Tap the wrong word, then write the right one. */
function Fix({ ex, lang, base, result, mood, onAnswer, onSubmit }: ExProps<FixEx>) {
  const [at, setAt] = useState(-1)
  const text = useRef('')
  const give = () => (at >= 0 && text.current.trim() ? { index: at, text: text.current } : null)
  const shown = result ? ex.wrong : at
  return (
    <>
      <Ask ex={ex} mood={mood}>
        <p class="gap-text fix-text" dir={isRtl(lang) ? 'rtl' : 'ltr'} lang={tagOf(lang)}>
          {ex.words.map((w, i) => <><button key={i} data-word={i} type="button" disabled={!!result} class={`fix-word ${shown === i ? (result ? (result.ok ? 'good' : 'bad') : 'on') : ''}`} onClick={() => { haptic.select(); sfx.tap(); setAt(i); text.current = ''; onAnswer(null) }}>{result && i === ex.wrong ? w.replace(/[\p{L}\p{M}'’-]+/u, ex.answer) : w}</button>{' '}</>)}
        </p>
        <small class="muted"><Word lang={base}>{ex.translation}</Word></small>
      </Ask>
      {at < 0 && !result ? <p class="lead muted center">{t.value.lesson.fixTap}</p>
        : <div class="fix-box" key={at}><span class="muted small">{t.value.lesson.fixWrite}</span><TypeBox lang={lang} keys={ex.keys} result={result} onAnswer={(r) => { text.current = r && 'text' in r ? r.text : ''; onAnswer(give()) }} onEnter={() => { const r = give(); if (r) onSubmit(r) }} /></div>}
    </>
  )
}

function Match({ ex, lang, base, onSubmit, voice }: ExProps<MatchEx>) {
  const mix = (n: number) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] } return a }
  const left = useMemo(() => mix(ex.pairs.length), [ex])
  const right = useMemo(() => mix(ex.pairs.length), [ex])
  const [sel, setSel] = useState<{ side: 0 | 1; i: number } | null>(null)
  const [done, setDone] = useState<number[]>([])
  const [bad, setBad] = useState<[number, number] | null>(null)
  const missed = useRef(new Set<number>())
  const tap = (side: 0 | 1, i: number) => {
    if (done.includes(i) || bad) return
    haptic.select()
    if (side === 0 && (voice || ex.byEar) && ex.pairs[i]!.audio) void speak(ex.pairs[i]!.wordId)
    if (!sel || sel.side === side) { sfx.tap(); setSel({ side, i }); return }
    const [l, r] = side === 0 ? [i, sel.i] : [sel.i, i]
    setSel(null)
    if (l === r) {
      sfx.pair(); haptic.tap()
      const now = [...done, l]
      setDone(now)
      if (now.length === ex.pairs.length) setTimeout(() => onSubmit({ missed: [...missed.current] }), 450)
    } else {
      missed.current.add(ex.pairs[l]!.wordId)
      sfx.wrong(); haptic.bad()
      setBad([l, r])
      setTimeout(() => setBad(null), 550)
    }
  }
  const cell = (side: 0 | 1, i: number) => {
    const p = ex.pairs[i]!
    const cls = done.includes(i) ? 'matched' : bad?.[side] === i ? 'bad shake' : sel?.side === side && sel.i === i ? 'picked' : ''
    const text = side ? p.translation : p.term
    return <button key={`${side}${i}`} data-side={side} data-pair={p.wordId} class={`card option ${cls}`} disabled={done.includes(i)} aria-label={side === 0 && ex.byEar ? t.value.common.play : undefined} onClick={() => tap(side, i)}>{side === 0 && ex.byEar && !done.includes(i) ? <span class="ear"><Speaker size={28} /></span> : <Word lang={side ? base : lang} class={sizeClass(text)}>{text}</Word>}</button>
  }
  return <div class="match"><div>{left.map((i) => cell(0, i))}</div><div>{right.map((i) => cell(1, i))}</div></div>
}

function Speed({ ex, lang, base, onSubmit, result }: ExProps<SpeedEx>) {
  const [phase, setPhase] = useState<'ready' | 'run' | 'over'>('ready')
  const [i, setI] = useState(0)
  const [flash, setFlash] = useState<null | { pick: number; ok: boolean }>(null)
  const [left, setLeft] = useState(ex.seconds)
  const picks = useRef<number[]>([])
  const over = useRef(false)
  const finish = (late: boolean) => {
    if (over.current) return
    over.current = true
    if (late) { sfx.bell(); haptic.big() }
    setPhase('over')
    onSubmit({ picks: ex.items.map((_, k) => picks.current[k] ?? -1) })
  }
  useEffect(() => {
    if (phase !== 'run') return
    const end = performance.now() + ex.seconds * 1000
    const timer = setInterval(() => {
      const s = Math.max(0, (end - performance.now()) / 1000)
      setLeft((old) => { if (Math.ceil(s) < Math.ceil(old) && s <= 5 && s > 0) sfx.tick(); return s })
      if (s <= 0) finish(true)
    }, 100)
    return () => clearInterval(timer)
  }, [phase])
  if (phase === 'ready') return (
    <div class="speed-ready"><Actor who="fox" mood="cheer" size={190} /><p class="lead">{t.value.lesson.speedInfo(ex.items.length, ex.seconds)}</p><Btn id="speed-start" tone="yellow" onClick={() => setPhase('run')}>{t.value.lesson.speedStart}</Btn></div>
  )
  const it = ex.items[Math.min(i, ex.items.length - 1)]!
  const pick = (k: number) => {
    if (flash || over.current) return
    const ok = k === it.correct
    picks.current.push(k)
    if (ok) { sfx.pair(); haptic.tap() } else { sfx.wrong(); haptic.bad() }
    setFlash({ pick: k, ok })
    setTimeout(() => { setFlash(null); if (i + 1 >= ex.items.length) finish(false); else setI(i + 1) }, ok ? 220 : 700)
  }
  return (
    <div class="speed">
      <div class="timer"><Clock size={26} /><Bar value={left / ex.seconds} tone={left < 8 ? 'red' : 'yellow'} /><b>{Math.ceil(left)}</b></div>
      <div class="speed-card" key={i}><Word lang={it.promptIsTerm ? lang : base} class={`prompt ${sizeClass(it.prompt)}`}>{it.prompt}</Word></div>
      <div class="dots" aria-hidden="true">{ex.items.map((x, k) => <i key={k} class={picks.current[k] === undefined ? '' : picks.current[k] === x.correct ? 'good' : 'bad'} />)}</div>
      <div class="options two">
        {it.options.map((o, k) => <button key={`${i}${k}`} data-correct={import.meta.env.DEV ? k === it.correct : undefined} disabled={!!result} class={`card option ${flash?.pick === k ? (flash.ok ? 'good' : 'bad') : flash && k === it.correct ? 'good' : ''}`} onClick={() => pick(k)}><Word lang={it.promptIsTerm ? base : lang} class={sizeClass(o)}>{o}</Word></button>)}
      </div>
    </div>
  )
}

export function ExerciseView(p: ExProps) {
  const { ex, lang, base, result, mood, voice, onAnswer, onSubmit, reading } = p
  const id = ex.wordIds[0]!
  const [picked, setPicked] = useState(-1)
  const last = useRef<Response | null>(null)
  const answer = (r: Response | null) => { last.current = r; onAnswer(r) }
  const enter = () => { if (last.current) onSubmit(last.current) }
  const pick = (i: number) => { setPicked(i); answer({ choice: i }) }
  // A word that opens the sentence is capitalised whichever option is tried.
  const atStart = ex.type === 'gap' && ex.answer.charAt(0) !== ex.options[ex.correct]!.charAt(0)
  switch (ex.type) {
    case 'intro': return (
      <div class="intro">
        <Actor who={ex.who} mood={ex.again ? 'think' : 'happy'} size="var(--actor-big)" />
        <div class="card intro-card">
          <span class="ask-term">{ex.audio && <SpeakBtn wordId={id} auto={voice} />}<Word lang={lang} class={`prompt ${sizeClass(ex.term)}`}>{ex.term}</Word></span>
          {ex.reading && <span class="reading muted">{ex.reading}</span>}
          <span class="intro-tr"><Word lang={base}>{joinWords(ex.translations, base)}</Word></span>
          {ex.example && <span class="intro-ex"><Example term={ex.term} text={ex.example} lang={lang} />{ex.exampleTr && <small><Word lang={base}>{ex.exampleTr}</Word></small>}</span>}
          {ex.note && <span class="intro-ex note-line">{ex.note}</span>}
        </div>
      </div>
    )
    case 'chooseTr': return <><Ask ex={ex} mood={mood}><Term lang={lang} id={id} audio={ex.audio} auto={voice} reading={reading}>{ex.term}</Term></Ask><Options {...{ options: ex.options, correct: ex.correct, picked, result, lang: base, onPick: pick }} /></>
    case 'chooseTerm': return <><Ask ex={ex} mood={mood}><Word lang={base} class={`prompt ${sizeClass(ex.translation)}`}>{ex.translation}</Word></Ask><Options {...{ options: ex.options, correct: ex.correct, picked, result, lang, onPick: pick }} /></>
    case 'trueFalse': return <><Ask ex={ex} mood={mood}><Term lang={lang} id={id} audio={ex.audio} auto={voice} reading={reading}>{ex.term}</Term></Ask><div class={`card claim ${result ? (result.ok ? 'good' : 'bad') : ''}`}><Word lang={base} class={`prompt ${sizeClass(ex.shown)}`}>{ex.shown}</Word></div></>
    case 'tiles': return <><Ask ex={ex} mood={mood}><Word lang={base} class={`prompt ${sizeClass(ex.translation)}`}>{ex.translation}</Word></Ask><Tiles ex={ex} lang={lang} result={result} onAnswer={answer} onEnter={enter} /></>
    case 'typeTerm': return <><Ask ex={ex} mood={mood}><Word lang={base} class={`prompt ${sizeClass(ex.translation)}`}>{ex.translation}</Word></Ask><TypeBox lang={lang} keys={ex.keys} result={result} onAnswer={answer} onEnter={enter} /></>
    case 'typeTr': return <><Ask ex={ex} mood={mood}><Term lang={lang} id={id} audio={ex.audio} auto={voice} reading={reading}>{ex.term}</Term></Ask><TypeBox lang={base} keys={[]} result={result} onAnswer={answer} onEnter={enter} /></>
    case 'listenChoose': return <><Ask ex={ex} mood={mood}><Listen id={id} /></Ask><Options {...{ options: ex.options, correct: ex.correct, picked, result, lang, onPick: pick }} /></>
    case 'listenType': return <><Ask ex={ex} mood={mood}><Listen id={id} /></Ask><TypeBox lang={lang} keys={ex.keys} result={result} onAnswer={answer} onEnter={enter} /></>
    case 'gap': return (
      <><Ask ex={ex} mood={mood}>
        <p class="gap-text" dir={isRtl(lang) ? 'rtl' : 'ltr'} lang={tagOf(lang)}>{ex.before}<span class={`gap ${picked >= 0 ? 'filled' : ''} ${result ? (result.ok ? 'good' : 'bad') : ''}`}>{picked < 0 ? '\u2003\u2003\u2003' : picked === ex.correct ? ex.answer : atStart ? ex.options[picked]!.charAt(0).toUpperCase() + ex.options[picked]!.slice(1) : ex.options[picked]}</span>{ex.after}</p>
        <small class="muted"><Word lang={base}>{ex.translation}</Word></small>
      </Ask><Options {...{ options: ex.options, correct: ex.correct, picked, result, lang, onPick: pick }} /></>
    )
    case 'fix': return <Fix {...(p as ExProps<FixEx>)} />
    case 'match': return <Match {...(p as ExProps<MatchEx>)} />
    case 'speed': return <Speed {...(p as ExProps<SpeedEx>)} />
  }
}
