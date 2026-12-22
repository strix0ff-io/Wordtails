// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useState } from 'preact/hooks'
import { addDays, REPAIR_LESSONS } from '../../../shared/days.ts'
import { DAILY_GOALS } from '../../../shared/economy.ts'
import { afterNumber, joinWords } from '../../../shared/text.ts'
import type { Who } from '../../../shared/types.ts'
import { api, ApiError } from '../api.ts'
import { Bolt, Flame, Freeze, Gear, Star, TabWords } from '../icons.tsx'
import { Room } from '../characters/rooms.tsx'
import { act, chooseLang, lang, line, report, sheet, state, t, toast } from '../store.ts'
import { haptic, tg } from '../tg.ts'
import { Actor, Bar, Btn, inviteTo, Says, SheetBox, Toggle } from '../ui.tsx'
import { LangChoice } from './Courses.tsx'
import { Album } from './Scene.tsx'

function Calendar() {
  const s = state.value!
  const marks = new Map(s.calendar.map((d) => [d.day, d.state]))
  const today = s.today.day
  const weekday = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7
  const days = Array.from({ length: 21 + weekday + 1 }, (_, i) => addDays(today, i - 21 - weekday))
  return (
    <div class="card calendar">
      <div class="week head">{t.value.me.weekdays.map((d) => <span key={d}>{d}</span>)}</div>
      <div class="week">
        {days.map((d) => {
          const m = marks.get(d)
          return <span key={d} class={`day ${m ?? ''} ${d === today ? 'today' : ''}`}>{m === 'frozen' ? <Freeze size={30} /> : Number(d.slice(8))}</span>
        })}
      </div>
      <div class="legend"><span><i class="done" />{t.value.me.legendDone}</span><span><i class="frozen" />{t.value.me.legendFrozen}</span></div>
    </div>
  )
}

export function Me() {
  const s = state.value!
  const m = t.value.me
  const [pick, setPick] = useState<{ who: Who; text: string } | null>(null)
  const stat = (icon: preact.ComponentChildren, n: string | number, label: string) => <div class="card stat-card">{icon}<div><b>{n}</b><small class="muted">{label}</small></div></div>
  return (
    <div class="page">
      <div class="page-head"><h1>{s.user.name || m.title}</h1><button id="open-settings" class="icon-btn" aria-label={m.settings} onClick={() => { haptic.tap(); sheet.value = { kind: 'settings' } }}><Gear size={28} /></button></div>
      <div class="stat-grid">
        {stat(<Flame off={!s.streak.count} size={34} />, s.streak.count, m.streakDays(s.streak.count))}
        {stat(<Flame size={34} />, s.streak.best, m.best)}
        {stat(<Bolt size={34} />, s.xp, m.xp)}
        {stat(<TabWords size={34} />, s.stats.learned, m.learned(s.stats.learned))}
      </div>
      <h2>{m.week}</h2>
      <Calendar />
      <h2>{m.team}</h2>
      <div class="card team">
        {(['dog', 'cat', 'fox', 'hedgehog'] as const).map((w) => (
          <button key={w} onClick={() => { haptic.tap(); setPick({ who: w, text: line(w, 'home') }) }}>
            <Actor who={w} mood={pick?.who === w ? 'happy' : 'idle'} talking={pick?.who === w} size={w === 'hedgehog' ? 92 : 118} />
            <b>{t.value.names[w]}</b><small class="muted">{t.value.roles[w]}</small>
          </button>
        ))}
        {pick && s.owned.includes(`room-${pick.who}`) && <Room key={pick.who} who={pick.who} mood="happy" outfit={s.outfits[pick.who]} class="wide" />}
        {pick && <div class={`bubble wide from-${pick.who}`} key={pick.text}>{pick.text}</div>}
      </div>
      <FriendCard />
      <Album />
      {s.accuracy !== null && <p class="muted center small">{t.value.pair(m.accuracy, t.value.percent(Math.round(s.accuracy * 100)))}</p>}
    </div>
  )
}

/** A streak for two. The card says everything that friends see of each other. */
function FriendCard() {
  const f = state.value!.friend
  const m = t.value.me
  const [leaving, setLeaving] = useState(false)
  const [sending, setSending] = useState(false)
  const invite = async () => {
    setSending(true)
    try { const { url } = await api.inviteFriend(); inviteTo(url, m.friendMessage) } catch (e) { report(e) } finally { setSending(false) }
  }
  if (!f) return <><h2>{m.friend}</h2><div class="card friend"><Flame size={40} off /><span class="text">{m.friendText}</span><Btn id="invite" small tone="white" disabled={sending} onClick={() => void invite()}>{m.friendInvite}</Btn></div></>
  return (
    <>
      <h2>{m.friend}</h2>
      <div class="card friend"><Flame size={44} off={!f.streak} /><span class="text"><b>{f.streak}{afterNumber(lang.value)}{m.friendDays(f.streak)}</b><small class={f.today ? 'ok' : 'muted'}>{f.today ? m.friendDone(f.name) : m.friendWaits(f.name)}</small></span><Btn id="leave-friend" small tone="ghost" onClick={() => setLeaving(true)}>{m.friendLeave}</Btn></div>
      {leaving && <SheetBox title={m.friendLeaveTitle} onClose={() => setLeaving(false)}><p>{m.friendLeaveText}</p><div class="stack"><Btn id="leave-friend-yes" tone="red" onClick={() => void act(() => api.leaveFriend()).then(() => setLeaving(false))}>{m.friendLeave}</Btn><Btn tone="white" onClick={() => setLeaving(false)}>{t.value.common.cancel}</Btn></div></SheetBox>}
    </>
  )
}

export function StreakSheet({ onClose }: { onClose: () => void }) {
  const s = state.value!
  const [said] = useState(() => line('dog', s.streak.doneToday ? 'streakUp' : s.streak.count ? 'streakRisk' : 'home'))
  return (
    <SheetBox title={t.value.streak.title} onClose={onClose}>
      <div class={`streak-hero ${s.streak.doneToday ? '' : 'off'}`}><Flame size={84} off={!s.streak.doneToday} /><b>{s.streak.count}</b><span>{s.streak.doneToday ? t.value.streak.today : t.value.streak.notYet}{s.streak.best > s.streak.count && <><br />{t.value.streak.best(s.streak.best)}</>}</span></div>
      {s.streak.repair && <div class="card cta repair"><Flame size={34} /><span class="text"><b>{t.value.streak.repairTitle}</b><small>{t.value.streak.repairText(REPAIR_LESSONS - s.streak.repair.lessons, s.streak.repair.until === s.today.day)}</small></span></div>}
      <Says who="dog" mood={s.streak.doneToday ? 'happy' : s.streak.count ? 'worry' : 'idle'} size={104}>{said}</Says>
      <div class="card goal-line"><Star size={26} class="orange" /><div class="text"><b>{t.value.settings.goal}</b><Bar tone="orange" value={s.today.xp / s.user.goal} /></div><span>{t.value.streak.goal(s.today.xp, s.user.goal)}</span></div>
      <Calendar />
      <div class="card goal-line"><Freeze size={30} /><b>{t.value.streak.freezes(s.streak.freezes)}</b></div>
    </SheetBox>
  )
}

export function Settings({ onClose }: { onClose: () => void }) {
  const u = state.value!.user
  const x = t.value.settings
  const set = (v: Record<string, unknown>) => void act(() => api.settings(v))
  const bot = state.value!.bot
  const [sending, setSending] = useState(false)
  const send = async () => {
    setSending(true)
    try { await api.exportWords(); toast(x.exportDone, 'check') } catch (e) { if (e instanceof ApiError && e.code === 'no-chat') toast(x.needStart, 'cross'); else report(e) } finally { setSending(false) }
  }
  return (
    <SheetBox title={x.title} onClose={onClose} full>
      <div class="card settings">
        <div class="set"><b>{x.lang}</b><LangChoice id="ui" title={x.lang} value={u.lang} onPick={(l) => void chooseLang(l)} /></div>
        <div class="set col"><b>{x.theme}</b><div class="seg wide">{(['auto', 'light', 'dark'] as const).map((k) => <button key={k} id={`theme-${k}`} class={u.theme === k ? 'on' : ''} onClick={() => { haptic.select(); set({ theme: k }) }}>{x.themes[k]}</button>)}</div></div>
        <div class="set col"><b>{joinWords([x.goal, 'XP'], lang.value)}</b><div class="seg wide">{DAILY_GOALS.map((g) => <button key={g} class={u.goal === g ? 'on' : ''} onClick={() => { haptic.select(); set({ goal: g }) }}>{g}</button>)}</div></div>
      </div>
      <div class="card settings">
        <div class="set"><div><b>{x.sound}</b><small class="muted">{x.soundText}</small></div><Toggle label={x.sound} on={u.sound} onChange={(v) => set({ sound: v })} /></div>
        <div class="set"><div><b>{x.listening}</b><small class="muted">{x.listeningText}</small></div><Toggle label={x.listening} on={u.listening} onChange={(v) => set({ listening: v })} /></div>
      </div>
      <div class="card settings">
        <div class="set"><div><b>{x.reminder}</b><small class="muted">{x.reminderText}</small></div><Toggle label={x.reminder} on={u.reminder} onChange={(v) => { set({ reminder: v }); if (v && tg?.isVersionAtLeast('6.9') && !u.chatOk) tg.requestWriteAccess((ok) => { if (ok) set({ chatOk: true }) }) }} /></div>
        {u.reminder && <div class="set"><div><b>{x.hour}</b><small class="muted">{x.tz(u.tz)}</small></div>
          <select id="reminder-hour" value={u.reminderHour} onChange={(e) => set({ reminderHour: Number(e.currentTarget.value) })}>{Array.from({ length: 18 }, (_, i) => i + 6).map((h) => <option key={h} value={h}>{h}:00</option>)}</select></div>}
        {u.reminder && !u.chatOk && <div class="set col"><small class="error">{x.needStart}</small>{bot && tg && <Btn small tone="white" onClick={() => tg!.openTelegramLink(`https://t.me/${bot}`)}>@{bot}</Btn>}</div>}
      </div>
      {state.value!.courses.some((c) => c.words > 0) && <div class="card settings">
        <div class="set"><div><b>{x.exportTitle}</b><small class="muted">{u.chatOk ? x.exportText : x.needStart}</small></div><Btn id="export" small tone="white" disabled={sending || !u.chatOk} onClick={() => void send()}>{x.exportGo}</Btn></div>
      </div>}
    </SheetBox>
  )
}

/** Asked once, when the first lesson has shown what a lesson is. */
export function GoalSheet({ onClose }: { onClose: () => void }) {
  const u = state.value!.user
  const o = t.value.onboarding
  const [goal, setGoal] = useState(u.goal)
  const save = () => void act(() => api.settings({ goal })).then((ok) => ok && onClose())
  return (
    <SheetBox title={o.goalAfter} onClose={save}>
      <div class="list" role="radiogroup">
        {DAILY_GOALS.map((g) => (
          <button key={g} role="radio" aria-checked={goal === g} class={`card choice row ${goal === g ? 'picked' : ''}`} onClick={() => { haptic.select(); setGoal(g) }}><b>{o.goalNames[g]}</b><span class="muted">{o.goalHint(g)}</span></button>
        ))}
      </div>
      <p class="muted small center">{o.goalSub}</p>
      <Btn id="goal-save" onClick={save}>{t.value.common.done}</Btn>
    </SheetBox>
  )
}
