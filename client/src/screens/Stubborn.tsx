// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useEffect, useState } from 'preact/hooks'
import type { Phrase, StubbornWord } from '../../../shared/api.ts'
import { api } from '../api.ts'
import { act, busy, line, state, t, toast } from '../store.ts'
import { haptic } from '../tg.ts'
import { Btn, Says, SheetBox, Word } from '../ui.tsx'
import { Example } from './AddWords.tsx'

/** A word that was forgotten again and again. Hush offers other ways to it than one more repetition. */
export function StubbornSheet({ word, onClose }: { word: StubbornWord & { course: number; lang: string; base: string }; onClose: () => void }) {
  const x = t.value.result.stubborn
  const [said] = useState(() => line('hedgehog', 'stubborn'))
  const [note, setNote] = useState(word.note)
  const [way, setWay] = useState<'none' | 'phrase' | 'note'>(word.note ? 'note' : 'none')
  const [phrases, setPhrases] = useState<Phrase[] | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  useEffect(() => {
    if (way !== 'phrase' || phrases) return
    api.phrases(word.course, word.term).then((r) => setPhrases(r.phrases)).catch(() => setPhrases([]))
  }, [way])
  const pick = (p: Phrase) => {
    haptic.select()
    setPicked(p.src)
    void act(() => api.updateWord(word.id, { example: p.text, exampleTr: p.tr, exampleSrc: p.src }))
  }
  const save = async () => { if (await act(() => api.updateWord(word.id, { note: note.trim() }))) { toast(x.saved, 'check'); onClose() } }
  const snooze = async () => { if (await act(() => api.snooze(word.id, true))) { toast(x.snoozed, 'check'); onClose() } }
  return (
    <SheetBox title={x.title(word.term)} onClose={onClose}>
      <Says who="hedgehog" mood="think" size={140}>{said}</Says>
      <p class="muted">{x.sub(word.lapses)}</p>
      {word.confusedWith && (
        <div class="card compare"><small class="muted">{x.compare}</small>
          <div><Word lang={word.lang} class="b">{word.term}</Word><span>{word.translation}</span></div>
          <div><Word lang={word.lang} class="b">{word.confusedWith.term}</Word><span>{word.confusedWith.translation}</span></div>
        </div>
      )}
      {way === 'phrase' && (phrases === null ? <p class="muted center">{t.value.common.loading}</p> : phrases.length === 0 ? <p class="muted">{x.noPhrases}</p> : (
        <div class="phrases">
          {phrases.map((p) => <button key={p.src} class={`card phrase-card ${picked === p.src ? 'picked' : ''}`} onClick={() => pick(p)}><Example term={word.term} text={p.text} lang={word.lang} /><small class="muted"><Word lang={word.base}>{p.tr}</Word></small></button>)}
          <small class="muted credit">{t.value.list.phrasesBy}</small>
        </div>
      ))}
      {way === 'note' && (
        <form class="stack" onSubmit={(e) => { e.preventDefault(); void save() }}>
          <label class="field"><span>{t.value.list.note}</span><textarea id="hint" rows={2} maxLength={200} value={note} placeholder={x.noteHint} onInput={(e) => setNote(e.currentTarget.value)} /></label>
          <Btn id="hint-save" type="submit" disabled={busy.value || note.trim() === word.note}>{t.value.common.save}</Btn>
        </form>
      )}
      <div class="stack">
        {way !== 'phrase' && <Btn id="way-phrase" tone="white" onClick={() => setWay('phrase')}>{x.example}</Btn>}
        {way !== 'note' && <Btn id="way-note" tone="white" onClick={() => setWay('note')}>{x.note}</Btn>}
        <Btn id="way-snooze" tone="ghost" disabled={busy.value} onClick={() => void snooze()}>{x.snooze}</Btn>
      </div>
    </SheetBox>
  )
}
/** The course a word of the finished lesson belongs to. */
export const courseOf = (id: number) => state.value?.courses.find((c) => c.id === id)
