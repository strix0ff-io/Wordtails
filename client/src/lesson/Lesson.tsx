// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { FinishResponse } from '../../../shared/api.ts'
import { canAppeal, grade, type Graded } from '../../../shared/grade.ts'
import { BET_LESSON_MAX, BET_LOSS, BETS } from '../../../shared/economy.ts'
import type { Moment } from '../../../shared/lines/index.ts'
import { gapAfter } from '../../../shared/text.ts'
import { SCENARIO_HOST, type Answer, type Bet, type Exercise, type Lesson, type MatchEx, type Mood, type Response, type Who, type WordNote } from '../../../shared/types.ts'
import { ButtonCoin, Check, Close } from '../icons.tsx'
import { hush, preload, sfx } from '../sound.ts'
import { lesson as current, line, nameOf, refresh, report, state, t, toast } from '../store.ts'
import { guardClose, haptic, pushBack } from '../tg.ts'
import { Actor, Btn, Face, Says, SheetBox, SpeakBtn, Word } from '../ui.tsx'
import { Example } from '../screens/AddWords.tsx'
import { ExerciseView } from './exercises.tsx'
import { startLesson } from './start.ts'
import { typing } from './typing.ts'
import { hopeless, saveOpen, submit, type Progress } from './pending.ts'
import { Results } from './Results.tsx'

/** Types in which a word is recalled without help. */
const WEIGHED = new Set<Exercise['type']>(['typeTerm', 'typeTr', 'listenType', 'fix'])

interface Item { ex: Exercise; attempt: number }
const listening = (ex: Exercise) => ex.type === 'listenChoose' || ex.type === 'listenType'

/** Words missed in a group exercise come back as a smaller round of pairs. */
function retryOf(ex: Exercise, g: Graded): Exercise | null {
  const missed = new Set(g.words.filter((w) => !w.ok).map((w) => w.wordId))
  if (ex.type !== 'match' && ex.type !== 'speed') return ex
  if (!missed.size) return null
  const pairs: MatchEx['pairs'] = ex.type === 'match' ? ex.pairs : [...new Map(ex.items.map((i) => {
    const right = i.options[i.correct]
    return [i.wordId, { wordId: i.wordId, term: i.promptIsTerm ? i.prompt : right, translation: i.promptIsTerm ? right : i.prompt, audio: false }]
  })).values()]
  const bad = pairs.filter((p) => missed.has(p.wordId)).slice(0, 5)
  const fill = pairs.filter((p) => !missed.has(p.wordId)).slice(0, Math.max(0, 3 - bad.length))
  const all = [...bad, ...fill]
  return all.length >= 2 ? { id: ex.id, type: 'match', who: ex.who, wordIds: all.map((p) => p.wordId), pairs: all } : null
}

/** The moment of the first line: a story, a late hour, a Monday, or just the start. */
function opening(lesson: Lesson): Moment {
  if (lesson.scenario) return lesson.scenario
  const now = new Date()
  if (lesson.kind === 'welcome' || lesson.kind === 'trial') return 'start'
  if (now.getHours() >= 22 || now.getHours() < 5) return 'late'
  return now.getDay() === 1 && !state.value!.streak.doneToday ? 'monday' : 'start'
}

/** Exercises that were finished before the break, for the progress bar. */
function doneBefore(lesson: Lesson, p: Progress): string[] {
  const waiting = new Set(p.again.slice(Math.max(0, p.pos - lesson.exercises.length)).map((x) => x.ex.id))
  return lesson.exercises.filter((ex, i) => i < p.pos && !waiting.has(ex.id)).map((ex) => ex.id)
}

export function LessonScreen({ lesson, from, onTrial, onLeave }: { lesson: Lesson; from?: Progress; onTrial?: () => void; onLeave?: () => void }) {
  const L = t.value.lesson
  const [queue, setQueue] = useState<Item[]>(() => [...lesson.exercises.map((ex) => ({ ex, attempt: 1 })), ...(from?.again ?? [])])
  const [pos, setPos] = useState(from?.pos ?? 0)
  const [given, setGiven] = useState<Response | null>(null)
  const [result, setResult] = useState<Graded | null>(null)
  const [say, setSay] = useState<{ who: Who; text: string; mood: Mood } | null>(null)
  const [intro, setIntro] = useState(true)
  const [leaving, setLeaving] = useState(false)
  const [done, setDone] = useState<FinishResponse | null>(null)
  const [sending, setSending] = useState<'no' | 'yes' | 'failed'>('no')
  const [combo, setCombo] = useState(from?.combo ?? 0)
  const before = useRef(0)
  const [retryNote, setRetryNote] = useState(false)
  const answers = useRef<Answer[]>(from?.answers ?? [])
  const quiet = useRef(!state.value!.user.listening)
  const began = useRef(Date.now() - (from?.spent ?? 0))
  // The app may have been open since yesterday, and then it knows only when yesterday ended.
  const until = useRef(from?.until ?? (() => { const end = state.value!.today.endsAt; const late = Date.now() - end; return late < 0 ? end : end + Math.ceil((late + 1) / 86_400_000) * 86_400_000 })())
  const [spent, setSpent] = useState(0)
  const [starter] = useState<Who>(() => lesson.scenario ? SCENARIO_HOST[lesson.scenario] : lesson.kind === 'welcome' || lesson.kind === 'trial' ? 'dog' : (['dog', 'cat', 'fox', 'hedgehog'] as const)[Math.floor(Math.random() * 4)]!)
  const [hello] = useState(() => from ? line('dog', 'resume') : line(starter, opening(lesson)))
  const [bye] = useState(() => line(starter, 'quit'))

  const item = queue[pos]
  const total = lesson.exercises.length
  /** Words the user has proven to know; nothing more is asked about them in this lesson. */
  const known = useRef(new Set<number>(lesson.exercises.flatMap((e) => (e.type === 'intro' && e.check && from?.answers.some((a) => a.id === e.check!.id && grade(e.check!, a.response, lesson.lang, lesson.base).ok) ? e.wordIds : []))))
  const solved = useRef(new Set<string>(from ? doneBefore(lesson, from) : []))

  useEffect(() => {
    guardClose(true)
    if (!quiet.current) preload(lesson.exercises.flatMap((e) => ('audio' in e && e.audio) || listening(e) ? e.wordIds : e.type === 'match' ? e.pairs.filter((p) => p.audio).map((p) => p.wordId) : []))
    const x = setTimeout(() => setIntro(false), lesson.scenario && !from ? 3200 : 1700)
    return () => { guardClose(false); clearTimeout(x) }
  }, [])
  // Left after the last answer and before the results: there is nothing to ask, only to send.
  useEffect(() => { if (!queue[pos]) void send() }, [])
  useEffect(() => (done ? undefined : pushBack(() => setLeaving(true))), [done])
  // A recording belongs to the exercise that asked for it. An answer leaves `item` as it is, "I know this" replaces it.
  useLayoutEffect(() => { hush(); return hush }, [item])

  const send = async () => {
    // The first minute is for trying things out: nothing to count and nobody to tell.
    if (lesson.kind === 'trial') { onTrial?.(); current.value = null; return }
    setSending('yes')
    setSpent((old) => old || Math.round((Date.now() - began.current) / 1000))
    try {
      const r = await submit({ lessonId: lesson.id, answers: answers.current })
      setDone(r)
    } catch (e) {
      report(e)
      // Refused for good, for example because the course is gone: waiting for a connection would not help.
      if (hopeless(e)) { current.value = null; void refresh() } else setSending('failed')
    }
  }

  /** Remembers how far the lesson got. `at` is the exercise to continue from. */
  const save = (list: Item[], next: number, run: number) => {
    if (lesson.kind === 'trial' || !answers.current.some((a) => !('seen' in a.response))) return
    saveOpen(lesson, { lessonId: lesson.id, answers: answers.current, again: list.slice(total), pos: next, combo: run, spent: Date.now() - began.current, at: Date.now(), until: until.current })
  }

  const check = (r: Response) => {
    if (result || !item) return
    const g = grade(item.ex, r, lesson.lang, lesson.base)
    answers.current.push({ id: item.ex.id, response: r, attempt: item.attempt })
    const group = item.ex.type === 'match' || item.ex.type === 'speed'
    const streak = g.ok ? combo + 1 : 0
    setGiven(r)
    before.current = combo
    setCombo(streak)
    setResult(g)
    if (g.ok) { if (item.ex.type !== 'match') sfx.right(); haptic.good() } else { if (!group) sfx.wrong(); haptic.bad() }
    // Right answers get a remark now and then, mistakes always get comfort.
    const who = item.ex.who
    const moment: Moment | null = !g.ok ? 'wrong' : streak > 0 && streak % 10 === 0 ? 'combo10' : streak > 0 && streak % 5 === 0 ? 'combo5' : WEIGHED.has(item.ex.type) && (lesson.notes?.[item.ex.wordIds[0]!]?.missed ?? 0) >= 3 && item.attempt === 1 ? 'rescued' : g.kind === 'typo' || g.kind === 'accent' ? 'typo' : Math.random() < 0.45 ? 'correct' : null
    if (g.ok && streak > 0 && streak % 5 === 0) setTimeout(sfx.combo, 260)
    setSay(moment ? { who, text: line(who, moment), mood: !g.ok ? 'sad' : streak % 5 === 0 ? 'celebrate' : 'happy' } : null)
    // Writing a word that was said to be known: a miss is no mistake, the word is simply new after all.
    const proof = item.ex.id.endsWith('k')
    if (proof && g.ok) known.current.add(item.ex.wordIds[0]!)
    const again = proof ? null : retryOf(item.ex, g)
    let list = queue
    if (group ? g.words.some((w) => !w.ok) : !g.ok) { if (again) list = [...queue, { ex: again, attempt: item.attempt + 1 }] } else solved.current.add(item.ex.id)
    setQueue(list)
    save(list, pos + 1, streak)
  }

  /** The user knows better: the answer counts and joins the accepted ones. */
  const appeal = () => {
    const last = answers.current.at(-1)
    if (!item || !result || !last || !('text' in last.response)) return
    const r: Response = { ...last.response, appeal: true }
    answers.current = [...answers.current.slice(0, -1), { ...last, response: r }]
    const list = item.ex.id.endsWith('k') ? queue : queue.slice(0, -1)
    if (item.ex.id.endsWith('k')) known.current.add(item.ex.wordIds[0]!)
    solved.current.add(item.ex.id)
    setQueue(list)
    setCombo(before.current + 1)
    setResult(grade(item.ex, r, lesson.lang, lesson.base))
    setSay({ who: 'cat', text: line('cat', 'appeal'), mood: 'think' })
    haptic.good(); sfx.right()
    save(list, pos + 1, before.current + 1)
  }

  const next = () => {
    let p = pos + 1
    // "Can't listen now" drops the remaining listening exercises without counting them as mistakes.
    const skip = (ex: Exercise) => (quiet.current && listening(ex)) || (ex.wordIds.length === 1 && known.current.has(ex.wordIds[0]!))
    while (queue[p] && skip(queue[p]!.ex)) {
      answers.current.push({ id: queue[p]!.ex.id, response: { skipped: true }, attempt: queue[p]!.attempt })
      solved.current.add(queue[p]!.ex.id)
      p++
    }
    if (item?.attempt === 1 && queue[p] && queue[p]!.attempt > 1) setRetryNote(true)
    setGiven(null); setResult(null); setSay(null); setPos(p)
    if (p >= queue.length) void send(); else save(queue, p, combo)
  }
  const seen = () => { answers.current.push({ id: item!.ex.id, response: { seen: true }, attempt: 1 }); solved.current.add(item!.ex.id); next() }
  const skipListening = () => {
    quiet.current = true
    toast(L.cantListenNote)
    answers.current.push({ id: item!.ex.id, response: { skipped: true }, attempt: item!.attempt })
    solved.current.add(item!.ex.id)
    next()
  }
  const bet = (b: Bet) => { if (given) check({ ...given, bet: b } as Response) }
  /** What the bets of this lesson have brought so far, counted the way the server does it. */
  const pot = lesson.scenario !== 'haggle' ? 0 : answers.current.filter((a) => a.attempt === 1 && 'bet' in a.response && a.response.bet).reduce((sum, a) => {
    const ok = grade(lesson.exercises.find((e) => e.id === a.id)!, a.response, lesson.lang, lesson.base).ok
    const b = (a.response as { bet: Bet }).bet
    return Math.min(BET_LESSON_MAX, Math.max(0, sum + (ok ? BETS[b] : b === 'sure' ? -BET_LOSS : 0)))
  }, 0)
  const houses = new Set(lesson.exercises.flatMap((e) => (e.house === undefined ? [] : [e.house]))).size
  const giveUp = () => check('accept' in item!.ex && item!.ex.type !== 'tiles' && item!.ex.type !== 'fix' ? { text: '' } : { gaveUp: true })
  /** "I know this": the introduction turns into a question. */
  const claim = () => {
    if (item?.ex.type !== 'intro' || !item.ex.check) return
    answers.current.push({ id: item.ex.id, response: { seen: true }, attempt: 1 })
    solved.current.add(item.ex.id)
    const check = item.ex.check
    setQueue((q) => q.map((x, i) => (i === pos ? { ex: check, attempt: 1 } : x)))
  }

  if (done) return <Results res={done} courseId={lesson.courseId} seconds={spent} onDone={(again) => { state.value = done.state; current.value = null; if (again) void startLesson('path') }} />
  if (intro) return <main class="center-screen lesson-intro" onClick={() => setIntro(false)}>{lesson.scenario && !from && <h1>{L.scenario[lesson.scenario]}</h1>}<Says who={from ? 'dog' : starter} mood="happy" side="top" size={190}>{hello}</Says></main>
  if (!item) return (
    <main class="center-screen">
      <Actor who={sending === 'failed' ? 'hedgehog' : 'dog'} mood={sending === 'failed' ? 'worry' : 'happy'} size={180} />
      {sending === 'failed' ? <><h1>{t.value.errors.offlineTitle}</h1><p>{t.value.errors.pending}</p><Btn onClick={() => void send()}>{t.value.common.retry}</Btn><Btn tone="ghost" onClick={() => { current.value = null }}>{t.value.common.close}</Btn></> : <p>{t.value.common.loading}</p>}
    </main>
  )
  if (retryNote) return <main class="center-screen"><Says who="cat" mood="think" side="top" size={180}><b>{L.retryNote}</b><br />{line('cat', 'retry')}</Says><footer class="lesson-foot"><Btn id="retry-go" onClick={() => setRetryNote(false)}>{L.goOn}</Btn></footer></main>

  const ex = item.ex
  const share = Math.round(Math.min(1, lesson.exercises.filter((e) => solved.current.has(e.id)).length / total) * 100)
  const note = ex.wordIds.length === 1 ? lesson.notes?.[ex.wordIds[0]!] : undefined
  const mood: Mood = result ? (result.ok ? (combo >= 5 && combo % 5 === 0 ? 'celebrate' : 'happy') : 'sad') : ex.type === 'typeTerm' || ex.type === 'typeTr' ? 'think' : 'idle'
  const title = ex.type === 'intro' && ex.again ? L.again : ex.type === 'typeTerm' ? L.typeIn(nameOf(lesson.lang)) : ex.type === 'tiles' && typing.value ? L.typeIn(nameOf(lesson.lang)) : ex.type === 'tiles' && ex.joiner === ' ' ? L.tilesPhrase : L.prompts[ex.type]
  const auto = ex.type === 'match' || ex.type === 'speed'
  return (
    <main class={`lesson ex-${ex.type}`} data-ex={ex.type} data-id={ex.id} data-attempt={item.attempt}>
      <header class="lesson-head">
        <button id="quit" class="icon-btn muted" aria-label={L.quitTitle} onClick={() => setLeaving(true)}><Close size={28} /></button>
        <div class="bar green lesson-bar" role="progressbar" aria-valuenow={share}><i style={{ width: `${Math.max(4, share)}%` }} /></div>
        {houses > 0 && ex.house !== undefined && <span class="combo house">{L.house(ex.house + 1, houses)}</span>}
        {lesson.scenario === 'radio' && <span class="combo air">{L.onAir}</span>}
        {lesson.scenario === 'haggle' && <span class="combo pot" key={`pot${pot}`} aria-label={t.value.pair(L.pot, String(pot))}><ButtonCoin size={18} />{pot}</span>}
        {combo >= 3 && !lesson.scenario && <span class="combo" key={combo}>{L.combo(combo)}</span>}
      </header>
      <h1 class="lesson-title">{title}</h1>
      <div class="lesson-body" key={`${pos}${ex.id}`}>
        <ExerciseView ex={ex} lang={lesson.lang} base={lesson.base} result={result} mood={mood} voice={!quiet.current} reading={note?.reading} onAnswer={setGiven} onSubmit={(r) => check(lesson.scenario === 'haggle' && ex.wordIds.length === 1 ? { ...r, bet: 'unsure' } as Response : r)} />
      </div>
      {!result && (
        <footer class="lesson-foot">
          {ex.type === 'intro' ? <><Btn id="got-it" tone="green" onClick={seen}>{L.gotIt}</Btn>{ex.check && <button id="know-it" class="link" onClick={claim}>{L.knowIt}</button>}</>
            : ex.type === 'trueFalse' ? <><div class="two-btn"><Btn id="no" tone="white" quiet class="red-text" onClick={() => check({ bool: false })}>{L.no}</Btn><Btn id="yes" tone="white" quiet class="green-text" onClick={() => check({ bool: true })}>{L.yes}</Btn></div><button id="dont-know" class="link" onClick={giveUp}>{L.dontKnow}</button></>
              : auto ? null : <>
                {lesson.scenario === 'haggle'
                  ? <div class="two-btn"><Btn id="check" tone="white" quiet disabled={!given} onClick={() => bet('unsure')}>{L.unsure} <small class="price"><ButtonCoin size={16} />{BETS.unsure}</small></Btn><Btn id="bet" quiet disabled={!given} onClick={() => bet('sure')}>{L.sure} <small class="price"><ButtonCoin size={16} />{BETS.sure}</small></Btn></div>
                  : <Btn id="check" quiet disabled={!given} onClick={() => given && check(given)}>{L.check}</Btn>}
                <div class="foot-links">{listening(ex) && <button id="cant-listen" class="link" onClick={skipListening}>{L.cantListen}</button>}<button id="dont-know" class="link" onClick={giveUp}>{L.dontKnow}</button></div>
              </>}
        </footer>
      )}
      {result && <Feedback ex={ex} note={note} g={result} say={say} lang={lesson.lang} base={lesson.base} onNext={next} voice={!quiet.current} gaveUp={!!given && ('gaveUp' in given || ('text' in given && !given.text))} onAppeal={!result.ok && given && 'text' in given && canAppeal(ex.type, given.text, 'typed' in given) ? appeal : undefined} />}
      {leaving && (
        <SheetBox title={L.quitTitle} onClose={() => setLeaving(false)}>
          <Says who={starter} mood="sad">{bye}</Says>
          <p class="center">{solved.current.size || answers.current.some((a) => !('seen' in a.response)) && lesson.kind !== 'trial' ? L.quitText : L.quitEmpty}</p>
          <div class="stack"><Btn id="stay" onClick={() => setLeaving(false)}>{L.stay}</Btn><Btn id="leave" tone="ghost" class="danger" onClick={() => { onLeave?.(); current.value = null }}>{L.quit}</Btn></div>
        </SheetBox>
      )}
    </main>
  )
}

function Feedback({ ex, note: about, g, say, lang, base, onNext, onAppeal, voice, gaveUp }: { ex: Exercise; note?: WordNote; voice: boolean; gaveUp: boolean; g: Graded; say: { who: Who; text: string; mood: Mood } | null; lang: string; base: string; onNext: () => void; onAppeal?: () => void }) {
  const L = t.value.lesson
  const [cheer] = useState(() => L.rightShort[Math.floor(Math.random() * L.rightShort.length)]!)
  const note = { typo: L.typo, accent: L.accent, article: L.article, 'wrong-article': L.wrongArticle, 'other-word': L.otherWord, 'real-word': L.realWord, usage: L.usage, form: L.form, appeal: L.appealed, wrong: ex.type === 'trueFalse' ? L.trueAnswer : L.answer, exact: '' }[g.kind]
  const inBase = ex.type === 'chooseTr' || ex.type === 'typeTr' || ex.type === 'trueFalse'
  const group = ex.type === 'match' || ex.type === 'speed'
  const meaning = !g.ok && (ex.type === 'listenChoose' || ex.type === 'listenType') ? ex.translation : null
  // The word is heard at the moment it has just been recalled. Where it was the question, it has been heard already.
  const audio = !group && (about?.audio ?? ('audio' in ex && ex.audio))
  const heard = ex.type === 'chooseTr' || ex.type === 'typeTr' || ex.type === 'trueFalse' || ex.type === 'listenChoose' || ex.type === 'listenType'
  const term = about?.term ?? ('term' in ex ? ex.term : '')
  // Enter on a keyboard continues.
  const go = useRef(onNext)
  go.current = onNext
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); go.current() } }
    const x = setTimeout(() => window.addEventListener('keydown', key), 250)
    return () => { clearTimeout(x); window.removeEventListener('keydown', key) }
  }, [])
  return (
    <section class={`feedback ${g.ok ? 'good' : 'bad'}`} role="alert">
      <div class="fb-head"><span class="fb-icon">{g.ok ? <Check size={24} /> : <Close size={24} />}</span><h2>{ex.type === 'speed' ? L.speedResult(...(g.best.split('/').map(Number) as [number, number])) : g.ok ? cheer : ex.type === 'match' ? L.pairsMissed : gaveUp ? L.remember : L.wrong}</h2>{audio && <span class="fb-sound"><SpeakBtn wordId={ex.wordIds[0]!} small auto={voice && !heard} after={500} /></span>}</div>
      {note && !group && <p class="fb-note">{note}{gapAfter(note)}<Word lang={inBase ? base : lang} class="b">{g.best}</Word></p>}
      {meaning && <p class="fb-note">{L.means}{gapAfter(L.means)}<Word lang={base} class="b">{meaning}</Word></p>}
      {g.ok && !note && (ex.type === 'chooseTerm' || ex.type === 'tiles' || ex.type === 'gap') && term && <p class="fb-note"><Word lang={lang} class="b">{term}</Word></p>}
      {about?.reading && !group && <p class="fb-note reading">{about.reading}</p>}
      {about?.example && (!g.ok || ex.type === 'gap') && <p class="fb-example"><Example term={about.term} text={about.example} lang={lang} />{about.exampleTr && <small><Word lang={base}>{about.exampleTr}</Word></small>}</p>}
      {about?.note && !g.ok && !group && <p class="fb-example"><small>{L.yourNote}</small><span>{about.note}</span></p>}
      {say && <div class="fb-say"><Face who={say.who} mood={say.mood} size={52} /><p>{say.text}</p></div>}
      {onAppeal && <button id="appeal" class="link fb-link" onClick={() => { haptic.tap(); onAppeal() }}>{L.appeal}</button>}
      <Btn id="next" tone={g.ok ? 'green' : 'red'} onClick={onNext}>{L.goOn}</Btn>
    </section>
  )
}
