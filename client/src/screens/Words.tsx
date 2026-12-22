// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useEffect, useState } from 'preact/hooks'
import type { WordView } from '../../../shared/api.ts'
import { isRtl } from '../../../shared/languages.ts'
import { joinWords, searchable, splitTranslations } from '../../../shared/text.ts'
import { api, ApiError } from '../api.ts'
import { Check, Close, Plus, Search, Trash } from '../icons.tsx'
import { NEEDS_READING } from '../../../shared/reading.ts'
import { STUBBORN } from '../../../shared/lesson.ts'
import { Example } from './AddWords.tsx'
import { StubbornSheet } from './Stubborn.tsx'
import { forgetAudio } from '../sound.ts'
import { act, lang, line, nameOf, report, sheet, state, t } from '../store.ts'
import { haptic } from '../tg.ts'
import { Btn, Face, inviteTo, Says, SheetBox, SpeakBtn, Strength, Word } from '../ui.tsx'
import { signal } from '@preact/signals'

const words = signal<{ course: number; list: WordView[] } | null>(null)
type Sort = 'recent' | 'weak' | 'az'

export function Words() {
  const s = state.value!
  const c = s.course
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<Sort>('recent')
  const [limit, setLimit] = useState(60)
  const [level, setLevel] = useState<number | null>(null)
  /** Ids of the ticked words, or null outside of selecting. */
  const [picked, setPicked] = useState<number[] | null>(null)
  const [drop, setDrop] = useState(false)
  const [empty] = useState(() => line('cat', 'emptyWords'))
  const [nothing] = useState(() => line('cat', 'noResults'))
  const w = t.value.list
  // Every new state may mean new words or new strengths.
  useEffect(() => {
    if (!c) return
    let live = true
    api.words(c.id).then((list) => { if (live) words.value = { course: c.id, list } }).catch(report)
    return () => { live = false }
  }, [c?.id, s])
  if (!c) return null
  const all = words.value?.course === c.id ? words.value.list : null
  const key = searchable(q, c.lang)
  const keyBase = searchable(q, c.base)
  const list = (all ?? []).filter((x) => level === null || x.strength === level).filter((x) => !key || [x.term, x.reading ?? ''].some((y) => searchable(y, c.lang).includes(key)) || x.translations.some((y) => searchable(y, c.base).includes(keyBase)))
  list.sort(sort === 'az' ? (a, b) => a.term.localeCompare(b.term, c.lang) : sort === 'weak' ? (a, b) => a.strength - b.strength || (a.due ?? 0) - (b.due ?? 0) : (a, b) => b.createdAt - a.createdAt || b.id - a.id)
  const share = async () => {
    try { const r = await api.shareWords(c.id, picked!); inviteTo(r.url, w.shareMessage(r.count, nameOf(c.lang))); setPicked(null) } catch (e) { report(e) }
  }
  const levels = [0, 1, 2, 3, 4, 5].map((n) => (all ?? []).filter((x) => x.strength === n).length)
  return (
    <div class="page">
      {drop && picked && (
        <SheetBox title={w.deleteMany(picked.length)} onClose={() => setDrop(false)}>
          <Says who="cat" mood="sad">{w.deleteManyText}</Says>
          <div class="stack"><Btn id="delete-many-yes" tone="red" onClick={() => void act(() => api.deleteWords(picked)).then((ok) => { if (ok) { setDrop(false); setPicked(null) } })}>{t.value.common.delete}</Btn><Btn tone="white" onClick={() => setDrop(false)}>{t.value.common.cancel}</Btn></div>
        </SheetBox>
      )}
      <div class="page-head"><div class="text"><h1>{w.title}</h1><span class="muted">{w.count(c.words)}</span></div>{c.words > 0 && <Btn id="fab-add" small onClick={() => { sheet.value = { kind: 'add' } }}><Plus size={18} /> {t.value.common.add}</Btn>}</div>
      {c.words === 0 ? (
        <div class="center-col pad"><Says who="cat" mood="think" side="top" size={170}>{empty}</Says><Btn id="words-add" onClick={() => { sheet.value = { kind: 'add' } }}><Plus size={18} /> {w.add}</Btn></div>
      ) : <>
        <label class="field search"><Search size={20} class="muted" /><input id="word-search" type="search" value={q} placeholder={w.search} onInput={(e) => setQ(e.currentTarget.value)} /></label>
        <div class="seg wide">{(['recent', 'weak', 'az'] as const).map((k) => <button key={k} class={sort === k ? 'on' : ''} onClick={() => { haptic.select(); setSort(k) }}>{w.sort[k]}</button>)}</div>
        <div class="filters">
          {levels.map((n, i) => n > 0 && <button key={i} id={`level-${i}`} class={`chip ${level === i ? 'on' : ''}`} aria-pressed={level === i} onClick={() => { haptic.select(); setLevel(level === i ? null : i) }}><Strength level={i} /> {n}</button>)}
          {picked === null ? <button id="select" class="link" onClick={() => { haptic.select(); setPicked([]) }}>{w.select}</button> : <button id="select-all" class="link" onClick={() => setPicked(list.map((x) => x.id))}>{w.selectAll}</button>}
        </div>
        {list.length > 0 && <div class="card word-list">
          {list.slice(0, limit).map((x) => (
            <button key={x.id} class={`word-row ${picked ? 'pick' : ''} ${picked?.includes(x.id) ? 'on' : ''}`} role={picked ? 'checkbox' : undefined} aria-checked={picked ? picked.includes(x.id) : undefined}
              onClick={() => { haptic.tap(); if (picked) setPicked(picked.includes(x.id) ? picked.filter((y) => y !== x.id) : [...picked, x.id]); else sheet.value = { kind: 'word', id: x.id } }}>
              {picked && <i class="pick-mark" />}
              <span class="text"><Word lang={c.lang} class="b">{x.term}</Word><small class="muted"><Word lang={c.base}>{joinWords(x.translations, c.base)}</Word></small></span>
              <Strength level={x.strength} />
            </button>
          ))}
        </div>}
        {list.length > limit && <Btn tone="white" onClick={() => setLimit(limit + 100)}>{w.showMore}</Btn>}
        {picked && <div class="select-bar"><b>{w.selected(picked.length)}</b><Btn id="share-many" small tone="white" disabled={!picked.length || picked.length > 200} onClick={() => void share()}>{w.share}</Btn><Btn id="delete-many" small tone="red" label={t.value.common.delete} disabled={!picked.length} onClick={() => setDrop(true)}><Trash size={18} /></Btn><button class="icon-btn muted" aria-label={t.value.common.cancel} onClick={() => setPicked(null)}><Close size={22} /></button></div>}
        {all && !list.length && <div class="center-col pad"><Says who="cat" mood="think" side="top" size={130}>{nothing}</Says></div>}
      </>}
    </div>
  )
}

export function WordSheet({ id, onClose }: { id: number; onClose: () => void }) {
  const c = state.value!.course!
  const x = words.value?.list.find((y) => y.id === id)
  const w = t.value.list
  const [term, setTerm] = useState(x?.term ?? '')
  const [tr, setTr] = useState(x ? joinWords(x.translations, c.base) : '')
  const [alts, setAlts] = useState(x ? joinWords(x.alts, c.lang) : '')
  const [example, setExample] = useState(x?.example ?? '')
  const [reading, setReading] = useState(x?.reading ?? '')
  const [note, setNote] = useState(x?.note ?? '')
  const [help, setHelp] = useState(false)
  const [drop, setDrop] = useState(false)
  const [error, setError] = useState('')
  if (!x) return null
  const changed = term !== x.term || tr !== joinWords(x.translations, c.base) || example !== x.example || alts !== joinWords(x.alts, c.lang) || reading !== x.reading || note !== x.note
  const save = async () => {
    const translations = splitTranslations(tr)
    if (!term.trim()) { setError(w.needTerm); return }
    if (!translations.length) { setError(w.needTr); return }
    try {
      state.value = await api.updateWord(id, { term, translations, example, alts: splitTranslations(alts), reading, note })
      forgetAudio(id)
      onClose()
    } catch (e) { if (e instanceof ApiError && e.code === 'exists') setError(w.exists); else report(e) }
  }
  if (drop) return (
    <SheetBox title={w.deleteTitle} onClose={() => setDrop(false)}>
      <Says who="cat" mood="sad">{w.deleteText(x.term)}</Says>
      <div class="stack"><Btn id="word-delete-yes" tone="red" onClick={() => void act(() => api.deleteWord(id)).then((ok) => ok && onClose())}>{t.value.common.delete}</Btn><Btn tone="white" onClick={() => setDrop(false)}>{t.value.common.cancel}</Btn></div>
    </SheetBox>
  )
  const days = x.due === null ? null : Math.ceil((x.due - Date.now()) / 86_400_000)
  const asleep = x.snoozedUntil ? Math.ceil((x.snoozedUntil - Date.now()) / 86_400_000) : 0
  if (help) return <StubbornSheet word={{ ...x, translation: x.translations[0]!, hasExample: !!x.example, confusedWith: null, course: c.id, lang: c.lang, base: c.base }} onClose={() => setHelp(false)} />
  const when = asleep ? w.asleep(asleep) : days === null ? w.unseen : x.isDue ? w.dueNow : days <= 1 ? w.dueTomorrow : w.dueIn(days)
  const dir = isRtl(c.lang) ? 'rtl' : 'ltr'
  return (
    <SheetBox title={w.edit} onClose={onClose} full>
      <div class="word-top">
        {x.audio && <SpeakBtn wordId={id} />}
        <div class="text"><Word lang={c.lang} class="h">{x.term}</Word>{x.reading && <span class="muted reading">{x.reading}</span>}<div class="strength-line"><Strength level={x.strength} /><b>{w.strength[x.strength]}</b></div>
          <small class="muted">{when}{x.reps > 0 && <>, {w.reviews(x.reps)}</>}</small></div>
      </div>
      {x.example && <div class="card example-card"><Example term={x.term} text={x.example} lang={c.lang} />{x.exampleTr && <small class="muted"><Word lang={c.base}>{x.exampleTr}</Word></small>}{x.exampleSrc && <small class="muted credit">{w.phraseBy(x.exampleSrc.split(':')[2] ?? '')}</small>}</div>}
      {x.strength === 0 && x.reps === 0 && <Btn id="learn-next" tone={x.nextUp ? 'white' : 'blue'} onClick={() => void act(() => api.learnNext(id, !x.nextUp))}>{x.nextUp ? <><Check size={18} class="ok" /> {w.learnNextOn}</> : w.learnNext}</Btn>}
      {asleep > 0 ? <Btn id="wake" tone="blue" onClick={() => void act(() => api.snooze(id, false))}>{w.wake}</Btn>
        : x.lapses >= STUBBORN && <button id="stubborn" class="card stubborn-card" onClick={() => { haptic.tap(); setHelp(true) }}><Face who="hedgehog" mood="think" size={44} /><span class="text"><b>{t.value.result.stubborn.title(x.term)}</b><small>{t.value.result.stubborn.sub(x.lapses)}</small></span></button>}
      <form class="stack" onSubmit={(e) => { e.preventDefault(); void save() }}>
        <label class="field"><span>{w.term(nameOf(c.lang))}</span><input id="edit-term" value={term} lang={c.lang} dir={dir} maxLength={100} onInput={(e) => setTerm(e.currentTarget.value)} /></label>
        <label class="field"><span>{w.translation}</span><input id="edit-tr" value={tr} maxLength={300} onInput={(e) => setTr(e.currentTarget.value)} /></label>
        {(NEEDS_READING.includes(c.lang) || x.reading) && <label class="field"><span>{w.reading}</span><input id="edit-reading" value={reading} maxLength={100} placeholder={w.readingHint} onInput={(e) => setReading(e.currentTarget.value)} /></label>}
        {x.alts.length > 0 && <label class="field"><span>{w.alts}</span><input id="edit-alts" value={alts} lang={c.lang} dir={dir} maxLength={300} placeholder={w.altsHint} onInput={(e) => setAlts(e.currentTarget.value)} /></label>}
        <label class="field"><span>{w.example}</span><textarea id="edit-example" rows={2} value={example} lang={c.lang} dir={dir} maxLength={300} placeholder={w.exampleOpt} onInput={(e) => setExample(e.currentTarget.value)} /></label>
        <label class="field"><span>{w.note}</span><input id="edit-note" value={note} maxLength={200} placeholder={t.value.result.stubborn.noteHint} onInput={(e) => setNote(e.currentTarget.value)} /></label>
        {error && <p class="error" role="alert">{error}</p>}
        <Btn id="edit-save" type="submit" disabled={!changed}>{t.value.common.save}</Btn>
        {x.seen > 0 && (
          <div class="card history"><b>{w.history}</b>
            <span>{w.asked(x.seen, x.right)}</span><span>{w.lapses(x.lapses)}</span>
            <span class="muted">{w.addedOn(new Date(x.createdAt).toLocaleDateString(`${lang.value}-u-nu-latn`))}</span>
            {x.mistakes.length > 0 && <div class="mistakes"><small class="muted">{t.value.pair(w.mistakes, '').trim()}</small>{x.mistakes.map((m) => <span key={m.given} class="wrong-one">{m.given}{m.n > 1 && <small> ×{m.n}</small>}</span>)}</div>}
          </div>
        )}
        <Btn id="word-delete" tone="ghost" class="danger" onClick={() => setDrop(true)}><Trash size={18} /> {t.value.common.delete}</Btn>
      </form>
    </SheetBox>
  )
}
