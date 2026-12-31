// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { signal } from '@preact/signals'
import { useEffect, useRef, useState } from 'preact/hooks'
import type { AddResult, Lookup, NewWord, Phrase } from '../../../shared/api.ts'
import { conceptRow } from '../../../shared/fallback.ts'
import { getLanguage, isRtl } from '../../../shared/languages.ts'
import { findGap } from '../../../shared/lesson.ts'
import { parseWordList, type ParsedLine } from '../../../shared/list.ts'
import { NEEDS_READING } from '../../../shared/reading.ts'
import { isEnter } from '../lesson/typing.ts'
import { gapAfter, joinWords, normalize, questionMark, splitTranslations } from '../../../shared/text.ts'
import { api, patiently } from '../api.ts'
import { answerOwn, arrive, choosePhrase, CLEARED, retype, toggle, typeTranslation, type Draft } from '../../../shared/draft.ts'
import { draftOf, setDraft } from '../draft.ts'
import { announce, lang, line, nameOf, report, state, t, toast } from '../store.ts'
import { haptic } from '../tg.ts'
import { Btn, SheetBox, Word } from '../ui.tsx'
import { sfx } from '../sound.ts'

export function AddWords({ onClose, start }: { onClose: () => void; start?: 'one' | 'list' }) {
  const c = state.value!.course!
  // Back to where the unsaved text is.
  const d = draftOf(c.id)
  return <SheetBox title={t.value.list.add} onClose={onClose} full><AddForm start={start ?? (d.list && !d.term ? 'list' : 'one')} /></SheetBox>
}

export function AddForm({ start = 'one', compact }: { start?: 'one' | 'list'; compact?: boolean }) {
  const [mode, setMode] = useState(start)
  const w = t.value.list
  return (
    <div class="add-form">
      <div class="seg wide" role="tablist">
        {(['one', 'list'] as const).map((m) => <button key={m} id={`add-${m}`} role="tab" aria-selected={mode === m} class={mode === m ? 'on' : ''} onClick={() => { haptic.select(); setMode(m) }}>{w[m]}</button>)}
      </div>
      {mode === 'one' ? <One compact={compact} /> : <List compact={compact} />}
    </div>
  )
}

/** Says what happened and when the words will come up. */
function celebrate(r: AddResult, term?: string) {
  const w = t.value.list
  const before = state.value?.course?.words ?? 0
  state.value = r.state
  const now = r.state.course?.words ?? 0
  if (r.added && before < 100 && now >= 100) {
    const who = (['dog', 'cat', 'fox', 'hedgehog'] as const)[Math.floor(Math.random() * 4)]!
    haptic.big(); sfx.combo()
    toast(line(who, 'hundred'), 'check', who)
  } else if (r.added) {
    haptic.good(); sfx.pair()
    const who = Math.random() < 0.5 ? 'dog' : 'cat'
    toast(r.soon ? (term ? w.soon(term) : w.soonMany(r.added)) : term ? line(who, 'wordsAdded') : w.added(r.added), 'check', term ? who : undefined)
  }
  if (r.merged) toast(w.merged(r.merged), 'check')
  announce(r.finishedQuests, r.awards)
}

/** The sentence with the word itself in bold. */
export function Example({ term, text, lang: code }: { term: string; text: string; lang: string }) {
  const g = findGap(term, text, code)
  return <bdi lang={code} dir={isRtl(code) ? 'rtl' : 'ltr'} class="word phrase">{g ? <>{g.before}<b>{g.answer}</b>{g.after}</> : text}</bdi>
}

function One({ compact }: { compact?: boolean }) {
  const c = state.value!.course!
  const w = t.value.list
  const d = draftOf(c.id)
  const set = (change: Partial<Draft>) => setDraft(c.id, change)
  const [showExample, setShowExample] = useState(!!d.example && !d.exampleSrc)
  const [found, setFound] = useState<Lookup | null>(null)
  const [phrases, setPhrases] = useState<Phrase[]>([])
  const [article, setArticle] = useState<string | null>(null)
  const [looking, setLooking] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [round, setRound] = useState(0)
  const first = useRef<HTMLInputElement>(null)
  const second = useRef<HTMLInputElement>(null)
  /** The answer that is on its way, for somebody who saves before it is there. */
  const pending = useRef<Promise<Lookup | null>>(Promise.resolve(null))
  const reads = NEEDS_READING.includes(c.lang)
  const word = d.term.trim()
  useEffect(() => { if (!compact) first.current?.focus({ preventScroll: true }) }, [])

  useEffect(() => {
    setFound(null)
    setPhrases([])
    setArticle(null)
    if (!word) { setLooking(false); return }
    let live = true
    setLooking(true)
    const alive = () => live
    pending.current = (async () => {
      await new Promise((go) => setTimeout(go, 450))
      if (!live) return null
      void patiently(() => api.phrases(c.id, word), alive).then((r) => { if (live && r) setPhrases(r.phrases) })
      if (getLanguage(c.lang).genderedArticles) void patiently(() => api.article(c.id, word), alive).then((r) => { if (live && r) setArticle(r.article) })
      const r = await patiently(() => api.lookup(c.id, word), alive, (x) => !x.failed) ?? { suggestions: [], spelling: null, reading: null, existing: null, failed: true }
      if (!live) return null
      setDraft(c.id, arrive(draftOf(c.id), word, r, c.base))
      setFound(r)
      setLooking(false)
      return r
    })()
    return () => { live = false }
  }, [word, c.id, round])

  const chosen = new Set(splitTranslations(d.tr).map((x) => normalize(x, c.base)))
  const rename = (change: Partial<Draft>) => { haptic.select(); set(change); setError('') }

  const save = async () => {
    const term = word
    if (!term) { setError(w.needTerm); first.current?.focus(); return }
    setSaving(true)
    try {
      let change: Partial<Draft> = {}
      let known = found
      if (!splitTranslations(d.tr).length && looking) {
        // Saved faster than the answer came: the word gets the translation it would have got.
        known = await Promise.race([pending.current, new Promise<null>((go) => setTimeout(() => go(null), 9000))])
        if (draftOf(c.id).term.trim() !== term) return
      }
      let now = draftOf(c.id)
      if (!splitTranslations(now.tr).length && known?.own?.[0] && !known.unsure) { change = answerOwn(now, known.own[0], known.asked); now = { ...now, ...change } }
      const translations = splitTranslations(now.tr)
      if (!translations.length) { setError(known?.failed ? '' : w.needTr); second.current?.focus(); return }
      const r = await api.addWords(c.id, [{ term: now.term.trim(), translations, example: now.example.trim(), exampleTr: now.exampleTr, exampleSrc: now.exampleSrc, reading: now.reading.trim() }])
      if (r.failed.length) { state.value = r.state; setError(w.needTr); second.current?.focus(); return }
      celebrate(r, r.terms[0] ?? now.term.trim())
      // The next word may have been started while this one was on its way.
      if (draftOf(c.id).term.trim() === term) { set(CLEARED); setFound(null); setPhrases([]); setArticle(null); setShowExample(false) }
      setError('')
      // Staying on the keyboard makes the next word a matter of seconds.
      first.current?.focus()
    } catch (e) { report(e) } finally { setSaving(false) }
  }
  const dir = isRtl(c.lang) ? 'rtl' : 'ltr'
  return (
    <form class="stack" onSubmit={(e) => { e.preventDefault(); void save() }}>
      <label class="field">
        <span>{w.term(nameOf(c.lang))}</span>
        <input id="add-term" ref={first} value={d.term} lang={c.lang} dir={dir} maxLength={100} autocapitalize="off" autocomplete="off" enterkeyhint="next"
          onInput={(e) => { set(retype(draftOf(c.id), e.currentTarget.value, c.base)); setError('') }} onKeyDown={(e) => { if (isEnter(e)) { e.preventDefault(); second.current?.focus() } }} />
      </label>
      {found?.spelling && <button type="button" id="spelling" class="note ask-fix" onClick={() => rename(retype(d, found.spelling!, c.base))}>{w.didYouMean}{gapAfter(w.didYouMean)}<Word lang={c.lang} class="b">{found.spelling}</Word>{questionMark(lang.value)}</button>}
      {found?.own && !found.failed && <div id="own-word" class="note own-word">
        <span>{found.own.length ? w.ownWord(word, nameOf(c.lang)) : w.ownNone(word)}</span>
        {found.own.length > 0 && <span class="own-list">{found.own.map((x) => <button type="button" key={x} class="chip" onClick={() => rename(answerOwn(d, x, found.asked))}><Word lang={c.lang}>{x}</Word></button>)}</span>}
      </div>}
      {article && normalize(article, c.lang) !== normalize(d.term, c.lang) && <button type="button" id="article" class="note" onClick={() => rename({ term: article })}>{w.withArticle}{gapAfter(w.withArticle)}<Word lang={c.lang} class="b">{article}</Word></button>}
      {found?.existing && <p id="known" class="note known">{w.known(found.existing.term, joinWords(found.existing.translations, c.base))}</p>}
      <label class="field">
        <span>{w.translation}</span>
        <input id="add-tr" ref={second} value={d.tr} lang={c.base} dir={d.tr ? (isRtl(c.base) ? 'rtl' : 'ltr') : undefined} maxLength={200} autocapitalize="off" autocomplete="off" enterkeyhint="done" placeholder={looking ? w.suggesting : w.translationHint}
          onInput={(e) => { set(typeTranslation(draftOf(c.id), e.currentTarget.value, c.base)); setError('') }} />
      </label>
      <div class="hints" aria-live="polite">
        {found?.suggestions.map((h) => <button type="button" key={h} class={`chip ${chosen.has(normalize(h, c.base)) ? 'on' : ''}`} onClick={() => { haptic.select(); set(toggle(d, h, c.base)) }}><Word lang={c.base}>{h}</Word></button>)}
        {found?.unsure && <small id="unsure" class="muted">{w.unsure}</small>}
        {found?.failed && !found.suggestions.length && !found.own?.length && <p id="lookup-failed" class="lookup-failed">{w.loadFailed} <button type="button" id="lookup-retry" class="link" onClick={() => { haptic.select(); setError(''); setRound(round + 1) }}>{t.value.common.retry}</button></p>}
        {found && !found.failed && !found.own && !found.suggestions.length && <small id="no-suggest" class="muted">{w.noSuggest}</small>}
      </div>
      {phrases.length > 0 && (
        <div class="phrases" role="group" aria-label={w.phrases}>
          <span class="muted small">{w.phrases}</span>
          {phrases.map((p) => (
            <button type="button" key={p.src} class={`card phrase-card ${d.example === p.text ? 'picked' : ''}`} aria-pressed={d.example === p.text} onClick={() => { haptic.select(); set(choosePhrase(d, p, found?.unsure ? undefined : found?.suggestions[0], c.base)) }}>
              <Example term={d.term} text={p.text} lang={c.lang} /><small class="muted"><Word lang={c.base}>{p.tr}</Word></small>
            </button>
          ))}
          <small class="muted credit">{w.phrasesBy}</small>
        </div>
      )}
      {reads && <label class="field"><span>{w.reading}</span><input id="add-reading" value={d.reading} maxLength={100} autocapitalize="off" autocomplete="off" placeholder={w.readingHint} onInput={(e) => set({ reading: e.currentTarget.value, readingFound: false })} /></label>}
      {showExample
        ? <label class="field"><span>{w.example}</span><input id="add-example" value={d.example} lang={c.lang} dir={dir} maxLength={300} autocomplete="off" onInput={(e) => set({ example: e.currentTarget.value, exampleTr: '', exampleSrc: '' })} /></label>
        : <button type="button" id="show-example" class="link" onClick={() => setShowExample(true)}>+ {w.exampleOpt}</button>}
      {error && <p class="error" role="alert">{error}</p>}
      <Btn id="add-save" type="submit" quiet disabled={saving} class="sticky-save">{saving ? t.value.common.loading : found?.existing ? w.addMeaning : w.saveNext}</Btn>
    </form>
  )
}

const MAX_ROWS = 500
/** Reads the list the way it will be saved; used by the form and by the button under it. */
const readList = (text: string, c: { lang: string; base: string }) => parseWordList(text, c).slice(0, MAX_ROWS)

/** Saves the pasted list. Lines without a translation stay in the box, ready to be completed. */
/** The list that was saved last, as long as it can be taken back here. */
const saved = signal<{ course: number; batch: number; n: number } | null>(null)

export async function saveList(): Promise<number> {
  const c = state.value!.course!
  const text = draftOf(c.id).list
  const rows = readList(text, c)
  if (!rows.length) return 0
  const r = await api.addWords(c.id, rows as NewWord[])
  // What was typed in the meantime stays, and so does what is too long for one go.
  const now = draftOf(c.id).list
  const rest = rows.length < MAX_ROWS ? [] : text.split(/\r?\n/).slice(rows.at(-1)!.line + 1).filter((x) => x.trim())
  setDraft(c.id, { list: [...r.failed.map((f) => `${f.term} - `), ...rest, ...(now === text ? [] : [now.startsWith(text) ? now.slice(text.length).trim() : now])].join('\n') })
  celebrate(r)
  saved.value = r.added ? { course: c.id, batch: r.batch, n: r.added } : null
  return r.failed.length
}

function List({ compact }: { compact?: boolean }) {
  const c = state.value!.course!
  const w = t.value.list
  const text = draftOf(c.id).list
  const [failed, setFailed] = useState(0)
  const [saving, setSaving] = useState(false)
  const [edit, setEdit] = useState<number | null>(null)
  const rows = readList(text, c)
  const sample = [5, 2].map((i) => `${conceptRow(c.lang)[i]} - ${conceptRow(c.base)[i]}`) as [string, string]
  const save = async () => {
    setSaving(true)
    try { setFailed(await saveList()) } catch (e) { report(e) } finally { setSaving(false) }
  }
  /** A correction goes back into the text, so there is only one version of the list. */
  const correct = (row: ParsedLine, term: string, tr: string) => {
    const lines = text.split(/\r?\n/)
    lines[row.line] = term.trim() ? [term.trim() + (row.reading ? ` [${row.reading}]` : ''), tr.trim(), row.example].filter((x, i) => x || i === 1).join('\t') : ''
    setDraft(c.id, { list: lines.join('\n') })
    setEdit(null)
  }
  const doubts = rows.filter((r) => r.doubt).length
  const last = saved.value?.course === c.id && !rows.length ? saved.value : null
  const undo = async () => {
    if (!last) return
    try { const x = await api.undo(c.id, last.batch); state.value = x.state; saved.value = null; toast(w.undone(x.undone), 'check') } catch (e) { report(e) }
  }
  useEffect(() => () => { saved.value = null }, [])
  return (
    <div class="stack">
      <label class="field">
        <span class="pre">{w.listHint}</span>
        <textarea id="add-text" rows={rows.length > 3 ? 4 : 7} value={text} placeholder={w.listPlaceholder(...sample)} dir="auto" autocapitalize="off" spellcheck={false} onInput={(e) => { setDraft(c.id, { list: e.currentTarget.value }); setFailed(0); setEdit(null) }} />
      </label>
      {last && <div class="card undo"><b>{w.added(last.n)}</b><button type="button" id="undo-list" class="link" onClick={() => void undo()}>{w.undo}</button></div>}
      {failed > 0 && <p class="error" role="alert">{w.failed(failed)}</p>}
      {rows.length > 0 && (
        <div class="card preview">
          <b>{w.parsed(rows.length)}</b>
          {doubts > 0 && <small class="warn">{w.doubt}</small>}
          {rows.map((r, i) => edit === i
            ? <FixRow key={r.line} row={r} lang={c.lang} onDone={(a, b) => correct(r, a, b)} />
            : <button type="button" key={r.line} class={`pair ${r.doubt ? 'doubt' : ''}`} aria-label={t.value.pair(w.fix, r.term)} onClick={() => { haptic.select(); setEdit(i) }}><Word lang={c.lang}>{r.term}</Word><span class={r.translations.length ? '' : 'muted'}>{r.translations.length ? <Word lang={c.base}>{joinWords(r.translations, c.base)}</Word> : w.noTr}</span></button>)}
        </div>
      )}
      {!compact && <Btn id="add-list-save" quiet disabled={saving || !rows.length} class="sticky-save" onClick={() => void save()}>{saving ? t.value.common.loading : rows.length ? w.addN(rows.length) : t.value.common.add}</Btn>}
    </div>
  )
}

function FixRow({ row, lang: code, onDone }: { row: ParsedLine; lang: string; onDone: (term: string, tr: string) => void }) {
  const [term, setTerm] = useState(row.term)
  const [tr, setTr] = useState(joinWords(row.translations, state.value!.course!.base))
  const w = t.value.list
  return (
    <form class="fix-row" onSubmit={(e) => { e.preventDefault(); onDone(term, tr) }}>
      <input aria-label={w.term(nameOf(code))} value={term} lang={code} dir={isRtl(code) ? 'rtl' : 'ltr'} maxLength={100} onInput={(e) => setTerm(e.currentTarget.value)} />
      <input aria-label={w.translation} value={tr} maxLength={200} placeholder={w.translation} onInput={(e) => setTr(e.currentTarget.value)} />
      <Btn small tone="white" type="submit">{t.value.common.ok}</Btn>
    </form>
  )
}

/** How many words the unsaved list holds, for the button at the bottom of the first visit. */
export const listSize = (): number => { const c = state.value?.course; return c ? readList(draftOf(c.id).list, c).length : 0 }
