// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { nodeKind, UNIT_NODES, unitOf } from '../../../shared/economy.ts'
import { REPAIR_LESSONS } from '../../../shared/days.ts'
import { isRtlLang } from '../../../shared/i18n/index.ts'
import { commaOf, joinSentences } from '../../../shared/text.ts'
import type { Mood, NodeKind, Who } from '../../../shared/types.ts'
import { api } from '../api.ts'
import { BoltSolid, Chest, Flame, Freeze, Pencil, Plus, Repeat, Star, Trophy } from '../icons.tsx'
import { sfx } from '../sound.ts'
import { open, settleOpen } from '../lesson/pending.ts'
import { resumeLesson, startLesson } from '../lesson/start.ts'
import { act, busy, lang, line, sheet, state, t, toast } from '../store.ts'
import { haptic } from '../tg.ts'
import { Room } from '../characters/rooms.tsx'
import { Actor, Btn, CountUp, outfitOf, SheetBox, Bar, Says, Word } from '../ui.tsx'
import { ButtonCoin } from '../icons.tsx'

const SHIFT = [0, -46, -70, -38, 22, 62, 30]
const COLORS = ['orange', 'teal', 'blue', 'pink', 'green'] as const
const ICON: Record<Exclude<NodeKind, 'chest'>, typeof Star> = { learn: Star, review: Repeat, sprint: BoltSolid, checkpoint: Trophy }
/** Each unit is kept company by somebody else. */
const HOST: Who[] = ['dog', 'fox', 'cat', 'hedgehog']

/** What the characters have on their mind when the app opens. */
function useGreeting(): { who: Who; mood: Mood; text: string } {
  const [g] = useState(() => {
    const s = state.value!
    if (!s.course?.words) return { who: 'cat' as const, mood: 'think' as const, text: line('cat', 'emptyWords') }
    if (s.streak.count > 0 && !s.streak.doneToday && new Date().getHours() >= 17) return { who: 'dog' as const, mood: 'worry' as const, text: line('dog', 'streakRisk') }
    if (!s.course.fresh && Math.random() < 0.5) return { who: 'hedgehog' as const, mood: 'think' as const, text: line('hedgehog', 'noStock') }
    const who = HOST[unitOf(s.course.pathPos) % HOST.length]!
    const now = new Date()
    const special = now.getHours() >= 22 || now.getHours() < 5 ? 'late' as const : now.getDay() === 1 && !s.streak.doneToday ? 'monday' as const : null
    return { who, mood: 'idle' as const, text: line(who, special && Math.random() < 0.6 ? special : 'home') }
  })
  return g
}

export function PathScreen() {
  const s = state.value!
  const c = s.course
  const g = useGreeting()
  const [said, setSaid] = useState(g)
  const here = useRef<HTMLDivElement>(null)
  // The step to take is always on the screen, wherever in a unit it happens to be.
  // Before the first painting: later it would be seen jumping there.
  useLayoutEffect(() => {
    const box = here.current?.closest('.scroll')
    if (!here.current || !box) return
    box.scrollTop = 0
    const step = here.current.getBoundingClientRect()
    const view = box.getBoundingClientRect()
    // The greeting stays in view as long as the step fits below it. Only the path itself is scrolled:
    // scrollIntoView would also move the whole app while a sheet is still rising from below.
    if (step.bottom + 24 > view.bottom) box.scrollTop = (step.top + step.bottom - view.top - view.bottom) / 2
  }, [c?.id, c?.pathPos])
  const [past, setPast] = useState(false)
  useEffect(() => setPast(false), [c?.id])

  if (!c) return (
    <div class="center-screen in">
      <Says who="dog" mood="think" side="top" size={170}>{t.value.onboarding.language}</Says>
      <Btn onClick={() => { sheet.value = { kind: 'newCourse' } }}>{t.value.course.add}</Btn>
    </div>
  )
  const unit = unitOf(c.pathPos)
  // Finished units stay out of the way until somebody asks for them.
  const units = [...(past ? [unit - 2, unit - 1] : []), unit, unit + 1].filter((u) => u >= 0)
  const poke = () => {
    haptic.tap()
    const who = HOST[Math.floor(Math.random() * 4)]!
    setSaid({ who, mood: 'happy', text: line(who, 'home') })
  }
  return (
    <div class="path-screen">
      <button class="greeting" onClick={poke} aria-live="polite">
        {s.owned.includes(`room-${said.who}`)
          ? <div class="at-home" key={said.text}><Room who={said.who} mood={said.mood} outfit={outfitOf(said.who)} /><div class="bubble">{said.text}</div></div>
          : <Says key={said.text} who={said.who} mood={said.mood} size={92}>{said.text}</Says>}
      </button>
      {s.streak.repair && <div class="card cta repair"><Flame size={34} /><span class="text"><b>{t.value.streak.repairTitle}</b><small>{t.value.streak.repairText(REPAIR_LESSONS - s.streak.repair.lessons, s.streak.repair.until === s.today.day)}</small></span></div>}
      {c.words > 0 && c.due > 0 && (
        <div class="card cta due"><b>{t.value.path.dueTitle(c.due)}</b><Btn id="practise" tone="blue" small disabled={busy.value} onClick={() => void startLesson('practice')}>{t.value.path.practise}</Btn></div>
      )}
      {unit > 0 && !past && <button id="show-past" class="link past" onClick={() => setPast(true)}>{t.value.path.showDone(unit)}</button>}
      {units.map((u) => <Unit key={u} u={u} here={here} />)}
    </div>
  )
}

/** One tap from opening the app to the first exercise, whatever the path below is scrolled to. */
export function ContinueBar() {
  const c = state.value!.course
  if (!c) return null
  const kind = c.next
  const o = open.value
  const go = () => { if (o) resumeLesson(); else if (kind === 'chest') sheet.value = { kind: 'node', pos: c.pathPos }; else void startLesson('path') }
  return (
    <div class="continue">
      {c.words > 0 && <Btn id="continue" disabled={busy.value} onClick={go}>
        <span class="two-lines"><b>{o || c.pathPos > 0 ? t.value.path.go : t.value.path.start}</b><small>{o ? t.value.path.resume(Math.min(o.progress.pos + 1, o.lesson.exercises.length + o.progress.again.length), o.lesson.exercises.length + o.progress.again.length) : t.value.path.nodes[kind]}</small></span>
      </Btn>}
      <Btn id="fab-add" tone={c.words ? 'white' : 'brand'} class="add" label={t.value.list.add} onClick={() => { sheet.value = { kind: 'add' } }}><Plus size={24} />{!c.words && t.value.path.noWords}</Btn>
    </div>
  )
}

export function ResumeSheet({ onClose }: { onClose: () => void }) {
  const o = open.value
  const [said] = useState(() => line('dog', 'resume'))
  useEffect(() => { if (!o) onClose() }, [o])
  if (!o) return null
  const all = o.lesson.exercises.length + o.progress.again.length
  const n = Math.min(o.progress.pos + 1, all)
  return (
    <SheetBox title={t.value.path.resumeTitle} onClose={onClose}>
      <Says who="dog" mood="happy" size={130}>{said}</Says>
      <p class="center">{t.value.path.resumeText(n, all)}</p>
      <div class="stack">
        <Btn id="resume" onClick={resumeLesson}>{t.value.path.resumeGo(n)}</Btn>
        <Btn id="drop-lesson" tone="ghost" onClick={() => { onClose(); void settleOpen().then((ok) => { if (ok) toast(t.value.path.settled, 'check') }) }}>{t.value.path.resumeDrop}</Btn>
      </div>
    </SheetBox>
  )
}

/** News that nobody should have to scroll for: a freeze was used, or somebody has been away. */
export function NoticeSheet() {
  const s = state.value!
  const [n] = useState(s.notice!)
  const x = t.value.streak
  const frozen = n.kind === 'freeze'
  const [said] = useState(() => line('dog', frozen ? 'freezeUsed' : n.kind === 'back' || (n.known ?? 0) > 0 ? 'back' : 'streakLost'))
  const close = () => { state.value = { ...state.value!, notice: null }; void api.dismissNotice().catch(() => undefined) }
  if (frozen) return (
    <SheetBox title={x.savedTitle} onClose={close}>
      <div class="streak-hero"><Freeze size={84} /><b>{s.streak.count}</b><span>{x.saved(n.days)}</span></div>
      <Says who="dog" mood="cheer" size={130}>{said}</Says>
      <Btn id="notice-ok" onClick={close}>{t.value.common.ok}</Btn>
    </SheetBox>
  )
  const known = n.known ?? 0
  const due = n.due ?? 0
  const repair = s.streak.repair
  return (
    <SheetBox title={x.backTitle} onClose={close}>
      <Says who="dog" mood="celebrate" size={130}>{said}</Says>
      {/* What is still there comes first, what was lost last. */}
      {known > 0 && <div class="card comeback"><b class="still-line">{x.stillKnow(known - due, known)}</b><Bar tone="green" value={(known - due) / known} /><span class="muted">{x.waiting(due)}</span></div>}
      {repair && <div class="card cta repair"><Flame size={34} /><span class="text"><b>{x.repairTitle}</b><small>{x.repairText(REPAIR_LESSONS - repair.lessons, repair.until === s.today.day)}</small></span></div>}
      {n.kind === 'lost' && !repair && <p class="muted center small">{x.lostShort(n.streak)}</p>}
      <div class="stack">
        {known > 0 && <Btn id="easy-lesson" disabled={busy.value} onClick={() => { close(); void startLesson('welcome') }}>{x.easyLesson}</Btn>}
        <Btn id="notice-ok" tone={known > 0 ? 'ghost' : 'brand'} onClick={close}>{t.value.common.ok}</Btn>
      </div>
    </SheetBox>
  )
}

function Unit({ u, here }: { u: number; here: { current: HTMLDivElement | null } }) {
  const c = state.value!.course!
  const color = COLORS[u % COLORS.length]
  const info = c.units.find((x) => x.index === u)
  const words = info?.words ?? []
  const now = u === unitOf(c.pathPos)
  // A unit without new words is not an empty one: it makes the old ones stick.
  const settling = !words.length && u <= unitOf(c.pathPos) && (!!info?.grown?.length || (c.fresh === 0 && c.known > 0))
  const list = words.length ? words : info?.grown ?? []
  const base = u * UNIT_NODES.length
  const host = HOST[(u + 1) % HOST.length]!
  return (
    <section class={`unit u-${color}`}>
      <header class="unit-head">
        <b>{info?.name || (settling ? t.value.path.consolidation : t.value.path.unit(u + 1))}</b>
        {u <= unitOf(c.pathPos) && <button class="unit-edit" id={now ? 'rename-unit' : undefined} aria-label={t.value.path.rename} onClick={() => { haptic.tap(); sheet.value = { kind: 'unit', unit: u } }}><Pencil size={20} /></button>}
        <span>{!words.length && list.length ? t.value.pair(t.value.path.grown, '') : ''}{list.length ? list.slice(0, 6).map((w, i) => <>{i > 0 && commaOf(lang.value)}<Word key={w} lang={c.lang}>{w}</Word></>) : settling ? t.value.path.about.review : t.value.path.unitEmpty}</span>
      </header>
      <div class="nodes">
        {UNIT_NODES.map((plan, i) => {
          const pos = base + i
          const kind = pos === c.pathPos ? c.next : c.kinds[pos] ?? plan
          const st = pos < c.pathPos ? 'done' : pos === c.pathPos ? 'now' : 'locked'
          const Icon = kind === 'chest' ? null : ICON[kind]
          return (
            <div key={pos} class="node-row" style={{ transform: `translateX(${isRtlLang(lang.value) ? -SHIFT[i]! : SHIFT[i]}px)` }} ref={st === 'now' ? here : undefined}>
              {st === 'now' && <span class="start-tag">{kind === 'chest' ? t.value.path.open : t.value.path.start}</span>}
              <button data-pos={pos} data-state={st} class={`node ${kind} ${st}`} aria-label={st === 'locked' ? joinSentences([t.value.path.nodes[kind], t.value.path.locked], lang.value) : t.value.path.nodes[kind]} onClick={() => { haptic.tap(); sfx.tap(); sheet.value = { kind: 'node', pos } }}>
                {Icon ? <Icon size={kind === 'checkpoint' ? 38 : 36} /> : <Chest open={st === 'done'} off={st === 'locked'} size={66} />}
              </button>
            </div>
          )
        })}
        <div class="host"><Actor who={host} mood={u < unitOf(c.pathPos) ? 'happy' : 'idle'} size={host === 'hedgehog' ? 104 : 138} /></div>
      </div>
    </section>
  )
}

export function NodeSheet({ pos, onClose }: { pos: number; onClose: () => void }) {
  const c = state.value!.course!
  const kind = pos === c.pathPos ? c.next : c.kinds[pos] ?? nodeKind(pos)
  const [won, setWon] = useState(0)
  const [said] = useState(() => line('fox', 'chest'))
  const now = pos === c.pathPos || won > 0
  const title = t.value.path.nodes[kind]
  if (kind === 'chest') return (
    <SheetBox title={title} onClose={onClose}>
      <div class="center-col">
        <div class={won ? 'chest-won' : now ? 'chest-wait' : ''}><Chest size={140} open={won > 0 || pos < c.pathPos} off={pos > c.pathPos} /></div>
        {won ? <p class="big-number pink"><ButtonCoin size={40} /> +<CountUp to={won} /></p> : <p>{now ? said : pos > c.pathPos ? t.value.path.locked : t.value.path.about.chest}</p>}
      </div>
      {now && !won && <Btn id="open-chest" tone="yellow" disabled={busy.value} onClick={() => void act(async () => { const x = await api.chest(c.id); setWon(x.reward); return x.state }).then((ok) => { if (ok) { sfx.coin(); haptic.good() } })}>{t.value.path.open}</Btn>}
      {(!now || won > 0) && <Btn tone="white" onClick={onClose}>{t.value.common.ok}</Btn>}
    </SheetBox>
  )
  return (
    <SheetBox title={title} onClose={onClose}>
      <p class="lead">{t.value.path.about[kind]}</p>
      {pos > c.pathPos && <p class="muted">{t.value.path.locked}</p>}
      {pos < c.pathPos && <p class="muted">{t.value.path.passed}</p>}
      {pos === c.pathPos ? <Btn id="start-node" disabled={busy.value} onClick={() => { if (open.value?.lesson.node === pos && open.value.lesson.courseId === c.id) resumeLesson(); else void startLesson('path') }}>{busy.value ? t.value.common.loading : t.value.path.start}</Btn>
        : pos < c.pathPos ? <Btn id="start-node" tone="blue" disabled={busy.value} onClick={() => void startLesson(kind === 'learn' ? 'practice' : kind)}>{t.value.path.again}</Btn>
          : <Btn tone="white" onClick={onClose}>{t.value.common.ok}</Btn>}
    </SheetBox>
  )
}

/** "Holiday", "That series": a unit can be called after the reason its words are in it. */
export function UnitSheet({ unit, onClose }: { unit: number; onClose: () => void }) {
  const c = state.value!.course!
  const x = t.value.path
  const [name, setName] = useState(c.units.find((u) => u.index === unit)?.name ?? '')
  const save = (value: string) => void act(() => api.nameUnit(c.id, unit, value)).then((ok) => ok && onClose())
  return (
    <SheetBox title={x.rename} onClose={onClose}>
      <form class="stack" onSubmit={(e) => { e.preventDefault(); save(name) }}>
        <label class="field"><span>{x.unit(unit + 1)}</span><input id="unit-name" value={name} maxLength={30} placeholder={x.renameHint} onInput={(e) => setName(e.currentTarget.value)} /></label>
        <div class="hints">{x.renameIdeas.map((i) => <button type="button" key={i} class={`chip ${name === i ? 'on' : ''}`} onClick={() => { haptic.select(); setName(i) }}>{i}</button>)}</div>
        <Btn id="unit-save" type="submit" disabled={busy.value}>{t.value.common.save}</Btn>
      </form>
    </SheetBox>
  )
}
