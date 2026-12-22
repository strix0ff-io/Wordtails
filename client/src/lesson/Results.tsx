// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useEffect, useState } from 'preact/hooks'
import type { Award, FinishResponse } from '../../../shared/api.ts'
import { REPAIR_LESSONS } from '../../../shared/days.ts'
import { ACHIEVEMENTS } from '../../../shared/economy.ts'
import { afterNumber, commaOf } from '../../../shared/text.ts'
import type { Who } from '../../../shared/types.ts'
import { Bolt, ButtonCoin, Clock, Flame, Star, Target } from '../icons.tsx'
import { sfx } from '../sound.ts'
import { lang, line, state, t } from '../store.ts'
import { haptic, pushBack } from '../tg.ts'
import { Actor, Bar, Btn, Confetti, CountUp, Face, Says, Strength, Word } from '../ui.tsx'
import { AwardBadge, QuestRow } from '../screens/Quests.tsx'
import { SceneView } from '../screens/Scene.tsx'
import { courseOf, StubbornSheet } from '../screens/Stubborn.tsx'

const CAST = ['dog', 'cat', 'fox', 'hedgehog'] as const

/**
 * Two pages at most: how the lesson and its words went, and one for everything else that
 * happened today. The second appears only when there is news.
 */
export function Results({ res, courseId, seconds, onDone }: { res: FinishResponse; courseId: number; seconds: number; onDone: (again: boolean) => void }) {
  const r = res.result
  const finished = r.quests.filter((q) => q.quest.done && q.before < q.quest.target)
  const news = !!r.streak.repaired || r.streak.extended || r.goal.reached || finished.length > 0 || r.awards.length > 0
  const [n, setN] = useState(0)
  const scene = res.result.scene
  const pages = ['score', ...(news ? ['day'] : []), ...(scene ? ['scene'] : [])]
  const page = pages[n]!
  const last = n === pages.length - 1
  const next = () => { if (last) onDone(false); else setN(n + 1) }
  useEffect(() => pushBack(next), [n])
  // The story has the last word, and it ends with a single button.
  if (page === 'scene') return <SceneView scene={scene!} last={t.value.common.done} onDone={() => onDone(false)} />
  return (
    <main class={`results page-${page}`} data-page={page} key={n}>
      {page === 'score' ? <Score res={res} courseId={courseId} seconds={seconds} /> : <Day res={res} />}
      <footer class="lesson-foot">
        {last ? <div class="two-btn"><Btn id="results-next" tone="white" onClick={next}>{t.value.result.home}</Btn><Btn id="one-more" onClick={() => onDone(true)}>{t.value.result.more}</Btn></div>
          : <Btn id="results-next" onClick={next}>{t.value.lesson.goOn}</Btn>}
      </footer>
    </main>
  )
}

function Score({ res, courseId, seconds }: { res: FinishResponse; courseId: number; seconds: number }) {
  const r = res.result
  const x = t.value.result
  const perfect = r.mistakes === 0
  const rough = r.accuracy < 0.6
  const [who] = useState<Who>(() => CAST[Math.floor(Math.random() * 4)]!)
  const [said] = useState(() => line(who, perfect ? 'perfect' : rough ? 'rough' : 'done'))
  const [grown, setGrown] = useState(false)
  const [help, setHelp] = useState(false)
  const up = r.words.some((w) => w.after > w.before)
  useEffect(() => {
    sfx.finish(); haptic.big()
    const timers = [setTimeout(haptic.good, 350), setTimeout(() => { setGrown(true); if (up) sfx.pair() }, 1100)]
    return () => timers.forEach(clearTimeout)
  }, [])
  const others = CAST.filter((w) => w !== who)
  const parts = (Object.entries(r.xp) as [keyof typeof r.xp, number][]).filter(([, v]) => v > 0)
  const course = courseOf(courseId) ?? state.value!.course
  const mood = rough ? 'cheer' as const : 'celebrate' as const
  const actor = (w: Who, size: number) => <Actor who={w} mood={mood} size={w === 'hedgehog' ? size * 0.8 : size} />
  return (
    <>
      {!rough && <Confetti n={perfect ? 110 : 70} />}
      <div class="finale"><div class="side-l">{actor(others[0]!, 92)}</div>{actor(who, 148)}<div class="side-r">{actor(others[1]!, 92)}</div></div>
      <h1 class="finale-title">{r.unitDone ? x.checkpointDone : perfect ? x.perfect : rough ? x.rough : x.title}</h1>
      <p class="said">{said}</p>
      <div class="score-cards">
        <div class="score yellow"><span>{x.xp}</span><b><Bolt size={22} /><CountUp to={r.xpTotal} /></b></div>
        <div class="score green"><span>{x.accuracy}</span><b><Target size={22} /><CountUp to={Math.round(r.accuracy * 100)} show={t.value.percent} /></b></div>
        <div class="score blue"><span>{x.time}</span><b><Clock size={22} />{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</b></div>
      </div>
      <p class="xp-line muted">{parts.map(([k, v], i) => <>{i > 0 && commaOf(lang.value)}<b key={k}>+{v}</b>{afterNumber(lang.value)}{x.parts[k]}</>)}</p>
      {r.tired && <p class="muted small center">{x.tired}</p>}
      {!!r.haggle && <p class="big-number pink won"><ButtonCoin size={26} /> +{r.haggle} <small>{x.haggle}</small></p>}
      {r.stubborn && course && (
        <button id="stubborn" class="card stubborn-card" onClick={() => { haptic.tap(); setHelp(true) }}>
          <Face who="hedgehog" mood="think" size={52} /><span class="text"><b>{x.stubborn.title(r.stubborn.term)}</b><small>{x.stubborn.sub(r.stubborn.lapses)}</small></span>
        </button>
      )}
      {r.words.length > 0 && (
        <div class="card word-list">
          {[...r.words].sort((a, b) => Number(a.ok) - Number(b.ok) || (b.after - b.before) - (a.after - a.before)).map((w) => (
            <div key={w.id} class="word-row"><span class="text"><Word lang={course?.lang ?? 'en'} class="b">{w.term}</Word><small class="muted"><Word lang={course?.base ?? lang.value}>{w.translation}</Word></small></span>
              <span class="change"><Strength level={grown ? w.after : w.before} />{w.due !== null && <small class={w.ok ? 'muted' : 'warn'}>{x.returns(daysUntil(w.due))}</small>}</span></div>
          ))}
        </div>
      )}
      {help && r.stubborn && course && <StubbornSheet word={{ ...r.stubborn, course: course.id, lang: course.lang, base: course.base }} onClose={() => setHelp(false)} />}
    </>
  )
}
/** Whole days from the start of today, the way the schedule counts them. */
const daysUntil = (due: number) => { const day = new Date(); day.setHours(0, 0, 0, 0); return Math.floor((due - day.getTime()) / 86_400_000) }

/** Everything besides the words, on one page, with the biggest event on top. */
function Day({ res }: { res: FinishResponse }) {
  const r = res.result
  const x = t.value.result
  const [moved, setMoved] = useState(false)
  const finished = r.quests.filter((q) => q.quest.done && q.before < q.quest.target)
  const top = r.streak.repaired ? 'streak' as const : r.awards.length ? 'award' as const : r.streak.extended ? 'streak' as const : r.goal.reached ? 'goal' as const : 'quest' as const
  const award = r.awards[0]
  const judge = award && ACHIEVEMENTS.find((a) => a.key === award.key)!.who === 'hedgehog' ? 'hedgehog' as const : 'cat' as const
  const [talk] = useState(() => top === 'award' ? { who: judge, text: line(judge, 'achievement') } : top === 'streak' ? { who: 'dog' as const, text: line('dog', r.streak.repaired ? 'repaired' : 'streakUp') }
    : top === 'goal' ? { who: 'dog' as const, text: line('dog', 'goalMet') } : { who: 'fox' as const, text: line('fox', 'questDone') })
  useEffect(() => {
    const timers = [setTimeout(() => { if (top === 'streak') sfx.flame(); else sfx.combo(); haptic.big() }, 300), setTimeout(() => { setMoved(true); if (r.buttons) { sfx.coin(); haptic.good() } }, 900)]
    return () => timers.forEach(clearTimeout)
  }, [])
  const n = r.streak.count
  return (
    <>
      {top === 'award' && <Confetti n={40} />}
      <div class="day-top">
        {top === 'award' ? <div class="award-pop"><AwardBadge who={ACHIEVEMENTS.find((a) => a.key === award!.key)!.who} tier={award!.tier} size={126} /></div>
          : top === 'streak' ? <div class="streak-pop"><Flame size={132} /><b><CountUp from={n - 1} to={n} ms={900} /></b></div>
            : <div class="award-pop"><Star size={112} class="orange" /></div>}
        <h1 class={top === 'streak' ? 'orange' : ''}>{top === 'award' ? t.value.ach[award!.key]![0] : top === 'streak' ? (r.streak.repaired ? x.repaired : n === 1 ? x.streakFirst : x.streakLabel(n)) : top === 'goal' ? x.goalDone : t.value.quests.finished}</h1>
        <Says who={talk.who} mood="celebrate" size={104}>{talk.text}</Says>
      </div>
      <div class="card day-list">
        {r.awards.slice(top === 'award' ? 0 : 1).map((a) => <AwardRow key={a.key} award={a} />)}
        {top !== 'streak' && r.streak.extended && <div class="day-row"><Flame size={30} /><span class="text"><b>{n === 1 ? x.streakFirst : `${n}${afterNumber(lang.value)}${x.streakLabel(n)}`}</b></span></div>}
        {r.streak.repair && <div class="day-row"><Flame size={30} /><span class="text"><b>{x.repairLeft(REPAIR_LESSONS - r.streak.repair.lessons)}</b><Bar tone="orange" value={r.streak.repair.lessons / REPAIR_LESSONS} /></span></div>}
        <div class="day-row"><Star size={28} class="orange" /><div class="text"><b>{r.goal.reached ? x.goalDone : x.goal}</b><Bar tone="orange" value={(moved ? r.goal.after : r.goal.before) / r.goal.target} /></div><span>{Math.min(r.goal.after, 999)}/{r.goal.target}</span></div>
        {r.quests.filter((q) => q.quest.progress > q.before || !q.quest.done).map(({ quest, before }) => <QuestRow key={quest.kind} q={moved ? quest : { ...quest, done: before >= quest.target }} from={moved ? quest.progress : before} />)}
      </div>
      {r.buttons > 0 && <p class="big-number pink pop" aria-label={t.value.pair(x.earned, String(r.buttons))}><ButtonCoin size={36} /> +{moved ? <CountUp to={r.buttons} /> : 0}</p>}
      {finished.length === 0 && top === 'streak' && n === 1 && <p class="muted center">{x.streakTomorrow}</p>}
    </>
  )
}

function AwardRow({ award }: { award: Award }) {
  const def = ACHIEVEMENTS.find((a) => a.key === award.key)!
  const [name, how] = t.value.ach[award.key]!
  return <div class="day-row"><AwardBadge who={def.who} tier={award.tier} size={44} /><span class="text"><b>{name}</b><small class="muted">{how(def.tiers[award.tier - 1]!)}</small></span><span class="price pink"><ButtonCoin size={20} />{award.reward}</span></div>
}
