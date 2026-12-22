// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useState } from 'preact/hooks'
import { INTERFACE, UI_LANGS, type Lang } from '../../../shared/i18n/index.ts'
import { LANGUAGES } from '../../../shared/languages.ts'
import { joinWords, searchable } from '../../../shared/text.ts'
import { api } from '../api.ts'
import { Flag } from '../flags.tsx'
import { Check, Down, Plus, Search, Trash } from '../icons.tsx'
import { tagOf } from '../locale.ts'
import { act, busy, lang, line, nameOf, sheet, state, t, toast } from '../store.ts'
import { haptic } from '../tg.ts'
import { Btn, Says, SheetBox } from '../ui.tsx'

export function Courses({ onClose }: { onClose: () => void }) {
  const s = state.value!
  const [drop, setDrop] = useState<number | null>(null)
  const name = nameOf
  const victim = s.courses.find((c) => c.id === drop)
  if (victim) return (
    <SheetBox title={t.value.course.removeTitle(name(victim.lang))} onClose={() => setDrop(null)}>
      <Says who="dog" mood="sad">{t.value.course.removeText(victim.words)}</Says>
      <div class="stack">
        <Btn tone="red" disabled={busy.value} onClick={() => void act(() => api.deleteCourse(victim.id)).then((ok) => ok && setDrop(null))}>{t.value.course.remove}</Btn>
        <Btn tone="white" onClick={() => setDrop(null)}>{t.value.common.cancel}</Btn>
      </div>
    </SheetBox>
  )
  return (
    <SheetBox title={t.value.course.title} onClose={onClose}>
      <div class="list">
        {s.courses.map((c) => (
          <div key={c.id} class={`card course-row ${c.id === s.course?.id ? 'picked' : ''}`}>
            <button class="main" data-lang={c.lang} onClick={() => { haptic.select(); if (c.id === s.course?.id) onClose(); else void act(() => api.selectCourse(c.id)).then((ok) => ok && onClose()) }}>
              <Flag code={c.lang} size={46} />
              <span class="text"><b>{name(c.lang)}</b><small class="muted">{joinWords([t.value.course.words(c.words), ...(c.due > 0 ? [t.value.course.due(c.due)] : [])], lang.value)}</small></span>
              {c.id === s.course?.id && <Check size={24} class="ok" />}
            </button>
            <button class="icon-btn muted" aria-label={t.value.course.remove} onClick={() => setDrop(c.id)}><Trash size={20} /></button>
          </div>
        ))}
      </div>
      {s.deleted.length > 0 && <>
        <h2>{t.value.course.deleted}</h2>
        <div class="list">
          {s.deleted.map((d) => (
            <div key={d.id} class="card course-row faded">
              <span class="main"><Flag code={d.lang} size={40} /><span class="text"><b>{name(d.lang)}</b><small class="muted">{joinWords([t.value.course.words(d.words), t.value.course.daysLeft(d.daysLeft)], lang.value)}</small></span></span>
              <Btn small tone="white" disabled={busy.value} onClick={() => void act(() => api.restoreCourse(d.id)).then((ok) => { if (ok) toast(t.value.course.restored, 'check') })}>{t.value.course.restore}</Btn>
            </div>
          ))}
        </div>
      </>}
      <Btn id="new-course" tone="white" onClick={() => { sheet.value = { kind: 'newCourse' } }}><Plus size={18} /> {t.value.course.add}</Btn>
    </SheetBox>
  )
}

export function NewCourse({ onClose }: { onClose: () => void }) {
  return (
    <SheetBox title={t.value.course.add} onClose={onClose} full>
      <LanguagePicker onPick={(code, base) => void act(() => api.createCourse(code, base)).then((ok) => { if (ok) { onClose(); toast(line('dog', 'newCourse'), undefined, 'dog') } })} />
    </SheetBox>
  )
}

/** A button with the chosen language that opens the list of all nine, each in its own words. */
export function LangChoice({ id, title, value, not, onPick }: { id: string; title: string; value: Lang; /** The one that makes no sense here. */ not?: string; onPick: (l: Lang) => void }) {
  const [open, setOpen] = useState(false)
  const own = (l: Lang) => <bdi lang={tagOf(l)}>{INTERFACE[l].name}</bdi>
  return (
    <>
      <button type="button" id={`${id}-lang`} class="pick-lang" aria-haspopup="listbox" aria-label={t.value.pair(title, INTERFACE[value].name)} onClick={() => { haptic.tap(); setOpen(true) }}>{own(value)}<Down size={16} /></button>
      {open && <SheetBox title={title} onClose={() => setOpen(false)}>
        <div class="list" role="listbox">
          {UI_LANGS.filter((l) => l !== not).map((l) => (
            <button type="button" key={l} id={`${id}-${l}`} role="option" aria-selected={l === value} class={`card lang-choice ${l === value ? 'picked' : ''}`} disabled={busy.value} onClick={() => { haptic.select(); setOpen(false); if (l !== value) onPick(l) }}><b>{own(l)}</b>{l === value && <Check size={24} class="ok" />}</button>
          ))}
        </div>
      </SheetBox>}
    </>
  )
}

/** Typed without accents, with a capital or in another language's letters, a name is found all the same. */
const findable = (s: string) => searchable(s, 'en')

export function LanguagePicker({ onPick }: { onPick: (code: string, base: Lang) => void }) {
  const [q, setQ] = useState('')
  const [base, setBase] = useState<Lang>(lang.value)
  const have = new Set(state.value!.courses.map((c) => c.lang))
  const find = findable(q)
  const list = LANGUAGES.filter((l) => l.code !== base && (!find || [l.native, nameOf(l.code), l.en].some((x) => findable(x).includes(find))))
  return (
    <div class="picker">
      <label class="field search"><Search size={20} class="muted" /><input id="lang-search" type="search" value={q} placeholder={t.value.onboarding.search} onInput={(e) => setQ(e.currentTarget.value)} /></label>
      <div class="list">
        {list.map((l) => (
          <button key={l.code} data-lang={l.code} class="card lang-row" disabled={busy.value || have.has(l.code)} onClick={() => { haptic.select(); onPick(l.code, base) }}>
            <Flag code={l.code} size={40} /><b>{nameOf(l.code)}</b><small class="muted">{have.has(l.code) ? t.value.course.have : <bdi lang={tagOf(l.code)}>{l.native}</bdi>}</small>
          </button>
        ))}
      </div>
      <div class="base-row"><span class="muted">{t.value.pair(t.value.course.base, '').trim()}</span><LangChoice id="base" title={t.value.course.baseTitle} value={base} onPick={setBase} /></div>
    </div>
  )
}
