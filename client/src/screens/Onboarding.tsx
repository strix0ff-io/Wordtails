// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useEffect, useState } from 'preact/hooks'
import type { NewWord } from '../../../shared/api.ts'
import { THEME_IDS, type Theme } from '../../../shared/themes.ts'
import type { Lang } from '../../../shared/i18n/index.ts'
import { joinWords } from '../../../shared/text.ts'
import type { Lesson, Who } from '../../../shared/types.ts'
import { api } from '../api.ts'
import { LessonScreen } from '../lesson/Lesson.tsx'
import { startLesson } from '../lesson/start.ts'
import { speakSamplesOf } from '../sound.ts'
import { act, busy, line, report, state, t } from '../store.ts'
import { at, haptic, pushBack, tg } from '../tg.ts'
import { Actor, Bar, Btn, Confetti, Says, Word } from '../ui.tsx'
import { AddForm, listSize, saveList } from './AddWords.tsx'
import { LanguagePicker } from './Courses.tsx'

const CAST: Who[] = ['dog', 'cat', 'fox', 'hedgehog']
/** Fewer words than this make a rather monotonous lesson. */
const ENOUGH = 3

/** Hello, language, one minute of playing, and only then the question which words are needed. */
export function Onboarding() {
  const s = state.value!
  // Someone who left half-way continues where the saved data ends.
  const [step, setStep] = useState(s.course ? 3 : 0)
  const [trial, setTrial] = useState<Lesson | null>(null)
  const [hello] = useState(() => line('dog', 'welcome'))
  const [proud] = useState(() => line('dog', 'perfect'))
  const o = t.value.onboarding
  useEffect(() => (step === 1 || step === 3 ? pushBack(() => setStep(step === 3 ? 1 : 0)) : undefined), [step])

  const choose = async (code: string, base: Lang) => {
    if (!await act(() => api.createCourse(code, base))) return
    const c = state.value!.course!
    busy.value = true
    try {
      speakSamplesOf(c.id)
      setTrial(await api.trial(c.id))
    } catch { setStep(3) } finally { busy.value = false }
  }
  const finish = async (play: boolean) => {
    if (at('6.9') && !tg!.initDataUnsafe.user?.allows_write_to_pm && !s.user.chatOk) tg!.requestWriteAccess((ok) => { if (ok) void api.settings({ chatOk: true }) })
    if (await act(() => api.settings({ onboarded: true })) && play) await startLesson('path')
  }

  if (trial) return <LessonScreen lesson={trial} onLeave={() => { setTrial(null); setStep(3) }} onTrial={() => { setTrial(null); setStep(2) }} />
  if (step === 0) return (
    <main class="onboard hello">
      <div class="cast">{CAST.map((w) => <Actor key={w} who={w} mood={w === 'dog' ? 'happy' : 'idle'} size={w === 'hedgehog' ? 98 : w === 'dog' ? 172 : 156} />)}</div>
      <h1>{o.hello}</h1>
      <p class="sub">{hello}</p>
      <footer><Btn id="begin" onClick={() => setStep(1)}>{o.begin}</Btn></footer>
    </main>
  )
  if (step === 2) return (
    <main class="onboard hello trial-done">
      <Confetti n={60} />
      <Says who="dog" mood="celebrate" side="top" size={190}>{proud}</Says>
      <h1>{o.trialDone}</h1>
      <p class="sub">{o.trialText}</p>
      <footer><Btn id="own-words" onClick={() => setStep(3)}>{o.trialGo}</Btn></footer>
    </main>
  )
  return (
    <main class="onboard">
      <Bar value={step === 1 ? 0.33 : 0.8} class="steps" />
      {step === 1 && <>
        <Says who="dog" mood="think" size={96}>{o.language}</Says>
        <div class="grow scroll-in"><LanguagePicker onPick={(code, base) => void choose(code, base)} /></div>
      </>}
      {step === 3 && s.course && <FirstWords onDone={(play) => void finish(play)} />}
    </main>
  )
}

function FirstWords({ onDone }: { onDone: (play: boolean) => void }) {
  const c = state.value!.course!
  const o = t.value.onboarding
  const waiting = listSize()
  const [from, setFrom] = useState<Theme | 'own' | null>(c.words ? 'own' : null)
  const [saving, setSaving] = useState(false)
  const add = async () => { setSaving(true); try { await saveList() } catch (e) { report(e) } finally { setSaving(false) } }
  const enough = c.words >= ENOUGH
  return (
    <>
      <Says who="fox" mood="cheer" size={96}><b>{from === null ? o.themesTitle : o.first}</b><br /><span class="muted">{from === null ? o.firstSub : from === 'own' ? o.firstSub : o.themeHint}</span></Says>
      <div class="grow scroll-in">
        <div class="hints themes">
          {([...THEME_IDS, 'own'] as const).map((x) => <button key={x} id={`theme-${x}`} class={`chip ${from === x ? 'on' : ''}`} onClick={() => { haptic.select(); setFrom(x) }}>{o.themes[x]}</button>)}
        </div>
        {from === 'own' && <AddForm compact />}
        {from && from !== 'own' && <ThemePicker key={from} theme={from} onAdded={() => setFrom('own')} />}
        {!c.audio && <p class="muted small center">{t.value.course.noAudio}</p>}
        {c.words > 0 && <p class="center"><b>{t.value.list.added(c.words)}</b>{!enough && <><br /><span class="muted">{o.few(ENOUGH - c.words)}</span></>}</p>}
      </div>
      <footer>
        {waiting > 0 && from === 'own'
          ? <Btn id="add-list-save" disabled={saving} onClick={() => void add()}>{saving ? t.value.common.loading : t.value.list.addN(waiting)}</Btn>
          : c.words > 0
            ? <Btn id="first-lesson" tone={enough ? 'brand' : 'white'} disabled={busy.value} onClick={() => onDone(true)}>{o.startLesson}</Btn>
            : <Btn id="later" tone="ghost" disabled={busy.value} onClick={() => onDone(false)}>{o.later}</Btn>}
      </footer>
    </>
  )
}

/** A few words on a subject. They are offered, not forced: only the ticked ones are added. */
function ThemePicker({ theme, onAdded }: { theme: Theme; onAdded: () => void }) {
  const c = state.value!.course!
  const o = t.value.onboarding
  const [words, setWords] = useState<NewWord[] | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  useEffect(() => { let live = true; api.theme(c.id, theme).then((w) => { if (live) setWords(w) }).catch(() => { if (live) setWords([]) }); return () => { live = false } }, [theme])
  if (!words) return <p class="muted center">{t.value.common.loading}</p>
  if (!words.length) return <AddForm compact />
  const add = () => void act(async () => (await api.addWords(c.id, words.filter((w) => picked.includes(w.term)))).state).then((ok) => ok && onAdded())
  return (
    <div class="stack">
      <div class="card word-list">
        {words.map((w) => {
          const on = picked.includes(w.term)
          return <button key={w.term} class={`word-row pick ${on ? 'on' : ''}`} role="checkbox" aria-checked={on} onClick={() => { haptic.select(); setPicked(on ? picked.filter((x) => x !== w.term) : [...picked, w.term]) }}><span class="text"><Word lang={c.lang} class="b">{w.term}</Word><small class="muted"><Word lang={c.base}>{joinWords(w.translations, c.base)}</Word></small></span><i class="pick-mark" /></button>
        })}
      </div>
      {picked.length > 0 ? <Btn id="theme-add" disabled={busy.value} onClick={add}>{o.addPicked(picked.length)}</Btn> : <Btn id="theme-all" tone="white" onClick={() => setPicked(words.map((w) => w.term))}>{o.pickAll}</Btn>}
    </div>
  )
}
