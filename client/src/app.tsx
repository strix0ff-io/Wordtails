// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { signal } from '@preact/signals'
import { useEffect, useState } from 'preact/hooks'
import { INTERFACE, isLoaded } from '../../shared/i18n/index.ts'
import { hasIdentity } from './api.ts'
import { ButtonCoin, Down, Flame, TabMe, TabPath, TabQuests, TabShop, TabWords } from './icons.tsx'
import { Flag } from './flags.tsx'
import { LessonScreen } from './lesson/Lesson.tsx'
import { catchUp, open } from './lesson/pending.ts'
import { AddWords } from './screens/AddWords.tsx'
import { Courses, NewCourse } from './screens/Courses.tsx'
import { GoalSheet, Me, Settings, StreakSheet } from './screens/Me.tsx'
import { Onboarding } from './screens/Onboarding.tsx'
import { ContinueBar, NodeSheet, NoticeSheet, PathScreen, ResumeSheet, UnitSheet } from './screens/Path.tsx'
import { Quests } from './screens/Quests.tsx'
import { Shop } from './screens/Shop.tsx'
import { WordSheet, Words } from './screens/Words.tsx'
import { loadLocale } from './locale.ts'
import { failure, lang, lesson, line, refresh, sheet, state, t, tab, toast, type Tab } from './store.ts'
import { haptic } from './tg.ts'
import { Actor, Btn, Toasts } from './ui.tsx'

function TopBar() {
  const s = state.value!
  const left = Math.max(0, s.user.goal - s.today.xp)
  return (
    <header class="topbar">
      <button id="course-switch" class="stat course" aria-label={t.value.course.title} onClick={() => { haptic.tap(); sheet.value = { kind: 'courses' } }}>
        {s.course ? <Flag code={s.course.lang} size={38} /> : <span class="flag empty" />}<Down size={16} class="muted" />
      </button>
      <button id="streak" class={`stat ${s.streak.doneToday ? 'fire' : 'off'}`} aria-label={t.value.streak.title} onClick={() => { haptic.tap(); sheet.value = { kind: 'streak' } }}><Flame off={!s.streak.doneToday} size={28} />{s.streak.count}</button>
      <button id="buttons" class="stat pink" aria-label={t.value.shop.title} onClick={() => { haptic.tap(); tab.value = 'shop' }}><ButtonCoin size={26} />{s.buttons}</button>
      <button id="goal" class={`stat goal ${left ? '' : 'done'}`} aria-label={t.value.settings.goal} onClick={() => { haptic.tap(); sheet.value = { kind: 'streak' } }}>
        <svg viewBox="0 0 36 36" width={30} height={30} aria-hidden="true"><circle cx={18} cy={18} r={14} class="ring-bg" /><circle cx={18} cy={18} r={14} class="ring" pathLength={100} stroke-dasharray={`${Math.min(100, (s.today.xp / s.user.goal) * 100)} 100`} /></svg>
        <span>{s.today.xp}<small>/{s.user.goal}</small></span>
      </button>
    </header>
  )
}

const TABS: [Tab, typeof TabPath][] = [['path', TabPath], ['words', TabWords], ['quests', TabQuests], ['shop', TabShop], ['me', TabMe]]
function TabBar() {
  return (
    <nav class="tabbar">
      {TABS.map(([k, Icon]) => (
        <button key={k} id={`tab-${k}`} class={tab.value === k ? 'on' : ''} aria-current={tab.value === k ? 'page' : undefined} onClick={() => { haptic.select(); tab.value = k }}>
          <Icon size={32} /><span>{t.value.tabs[k]}</span>
        </button>
      ))}
    </nav>
  )
}

function Trouble({ kind }: { kind: 'offline' | 'expired' | 'outside' }) {
  const e = t.value.errors
  const [said] = useState(() => line('hedgehog', 'offline'))
  return (
    <main class="center-screen">
      <Actor who={kind === 'offline' ? 'hedgehog' : 'dog'} mood={kind === 'offline' ? 'worry' : 'happy'} size={190} />
      <h1>{kind === 'offline' ? e.offlineTitle : kind === 'expired' ? e.expiredTitle : e.outsideTitle}</h1>
      <p>{kind === 'offline' ? said : kind === 'expired' ? e.expired : e.outside}</p>
      {kind === 'offline' && <Btn onClick={() => { failure.value = null; void refresh() }}>{t.value.common.retry}</Btn>}
    </main>
  )
}

/** Whether the texts of the first language have arrived. Later ones are waited for before they are shown. */
const ready = signal(false)
/** Not even the texts have arrived. Two words are always there, in the language the app would have. */
function Wordless() {
  const [title, retry] = INTERFACE[lang.value].trouble
  const [waiting, setWaiting] = useState(false)
  const go = () => { setWaiting(true); void loadLocale(lang.value).then(() => { ready.value = true }, () => setWaiting(false)) }
  return <main class="center-screen"><Actor who="hedgehog" mood="worry" size={190} /><h1>{title}</h1><Btn id="texts-retry" disabled={waiting} onClick={go}>{retry}</Btn></main>
}
function Sheets() {
  const s = sheet.value
  const close = () => { if (sheet.value === s) sheet.value = null }
  switch (s?.kind) {
    case 'courses': return <Courses onClose={close} />
    case 'newCourse': return <NewCourse onClose={close} />
    case 'add': return <AddWords onClose={close} start={s.mode} />
    case 'word': return <WordSheet id={s.id} onClose={close} />
    case 'settings': return <Settings onClose={close} />
    case 'streak': return <StreakSheet onClose={close} />
    case 'unit': return <UnitSheet unit={s.unit} onClose={close} />
    case 'goal': return <GoalSheet onClose={close} />
    case 'resume': return <ResumeSheet onClose={close} />
    case 'node': return <NodeSheet pos={s.pos} onClose={close} />
  }
  return null
}

export function App() {
  return ready.value || isLoaded(lang.value) ? <Home /> : <Wordless />
}

function Home() {
  useEffect(() => {
    if (!hasIdentity) { failure.value = 'outside'; return }
    const sync = async () => {
      await refresh()
      if (state.value && await catchUp()) toast(t.value.path.settled, 'check')
    }
    void sync().then(() => { if (open.value && !sheet.value && !lesson.value) sheet.value = { kind: 'resume' } })
    // Back from the background: the day may have changed meanwhile.
    const back = () => { if (document.visibilityState === 'visible' && state.value && !lesson.value) void sync() }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [])

  const s = state.value
  if (failure.value && (failure.value !== 'offline' || !s)) return <Trouble kind={failure.value} />
  if (!s) return <main class="center-screen loading"><Actor who="dog" mood="idle" size={170} /></main>
  if (lesson.value) return <><LessonScreen key={lesson.value.lesson.id} {...lesson.value} /><Toasts /></>
  // The goal means something only after the first lesson.
  if (s.user.onboarded && !s.user.goalAsked && s.xp > 0 && !s.notice && !sheet.value) sheet.value = { kind: 'goal' }
  if (!s.user.onboarded) return <><Onboarding /><Toasts /></>
  return (
    <>
      <TopBar />
      {tab.value === 'path' && <ContinueBar />}
      <main class="scroll" key={tab.value}>
        {tab.value === 'path' && <PathScreen />}
        {tab.value === 'words' && <Words />}
        {tab.value === 'quests' && <Quests />}
        {tab.value === 'shop' && <Shop />}
        {tab.value === 'me' && <Me />}
      </main>
      <TabBar />
      {s.notice && !sheet.value ? <NoticeSheet /> : <Sheets />}
      <Toasts />
    </>
  )
}
