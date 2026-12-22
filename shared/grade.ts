// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { checkAnswer, type Verdict } from './check.ts'
import type { Exercise, ExType, Response } from './types.ts'

/** Only a typed answer can be another correct one; among given options there is nothing to argue about. */
export const canAppeal = (type: ExType, text: string, typed = false): boolean =>
  (type === 'typeTerm' || type === 'typeTr' || type === 'listenType' || (type === 'tiles' && typed)) && text.trim().length > 0 && text.trim().length <= 100

export interface Graded extends Verdict {
  /** Result for every word the exercise touched. */
  words: { wordId: number; ok: boolean; clean: boolean }[]
}

/** Used by the client for instant feedback and again by the server, which has the final say. */
export function grade(ex: Exercise, r: Response, lang: string, base: string): Graded {
  const id = ex.wordIds[0]!
  const simple = (ok: boolean, best: string): Graded => ({ ok, kind: ok ? 'exact' : 'wrong', best, words: [{ wordId: id, ok, clean: ok }] })
  const typed = (v: Verdict, side: 'term' | 'translation'): Graded => {
    if (!v.ok && canAppeal(ex.type, text, 'typed' in r && r.typed === true) && 'appeal' in r && r.appeal === true) v = { ok: true, kind: 'appeal', best: text.trim() }
    // A slip is forgiven, but the word comes back sooner. A wrong form is a slip only in the language being learned.
    return { ...v, words: [{ wordId: id, ok: v.ok, clean: v.ok && v.kind !== 'typo' && !(v.kind === 'form' && side === 'term') }] }
  }
  const choice = 'choice' in r ? r.choice : -1
  const gaveUp = 'gaveUp' in r
  const text = 'text' in r && typeof r.text === 'string' ? r.text.slice(0, 300) : ''
  switch (ex.type) {
    case 'intro': return { ok: true, kind: 'exact', best: ex.term, words: [] }
    case 'chooseTr': return simple(choice === ex.correct, ex.options[ex.correct]!)
    case 'chooseTerm':
    case 'listenChoose': return simple(choice === ex.correct, ex.term)
    case 'gap': return simple(choice === ex.correct, ex.answer)
    case 'trueFalse': return simple(!gaveUp && 'bool' in r && r.bool === ex.truth, ex.translation)
    case 'tiles': {
      // Written with the keyboard it is an exercise in writing, with typos and all.
      if ('typed' in r && r.typed === true) return typed(checkAnswer(text, ex.accept, lang, ex.others, ex.hints), 'term')
      const v = checkAnswer(text, ex.accept, lang)
      // Letters are given, so a misplaced one is a mistake and not a typo.
      return simple(v.kind === 'exact', ex.term)
    }
    case 'typeTerm': return typed(checkAnswer(text, ex.accept, lang, ex.others, ex.hints), 'term')
    case 'listenType': return typed(checkAnswer(text, ex.accept, lang, ex.others, ex.hints), 'term')
    case 'fix': {
      const index = 'index' in r ? r.index : -1
      const v = checkAnswer(text, ex.accept, lang, ex.others, ex.hints)
      // Finding the mistake is half of the task.
      return typed(index === ex.wrong ? v : { ok: false, kind: 'wrong', best: ex.answer }, 'term')
    }
    case 'typeTr': return typed(checkAnswer(text, ex.accept, base, ex.others, ex.hints), 'translation')
    case 'match': {
      const missed = new Set('missed' in r && Array.isArray(r.missed) ? r.missed : ex.wordIds)
      return { ok: missed.size === 0, kind: missed.size ? 'wrong' : 'exact', best: '', words: ex.pairs.map((p) => ({ wordId: p.wordId, ok: !missed.has(p.wordId), clean: !missed.has(p.wordId) })) }
    }
    case 'speed': {
      const picks = 'picks' in r && Array.isArray(r.picks) ? r.picks : []
      const byWord = new Map<number, boolean>()
      let right = 0
      ex.items.forEach((it, i) => {
        const p = picks[i] ?? -1
        if (p < 0) return // time ran out: says nothing about the word
        const ok = p === it.correct
        if (ok) right++
        byWord.set(it.wordId, (byWord.get(it.wordId) ?? true) && ok)
      })
      const ok = right >= Math.ceil(ex.items.length * 0.6)
      return { ok, kind: ok ? 'exact' : 'wrong', best: `${right}/${ex.items.length}`, words: [...byWord].map(([wordId, k]) => ({ wordId, ok: k, clean: k })) }
    }
  }
}
