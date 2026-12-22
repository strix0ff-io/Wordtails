// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { useState } from 'preact/hooks'
import { ACHIEVEMENTS, type Quest } from '../../../shared/economy.ts'
import { Bolt, Check, Flame, Plus, Repeat, Speaker, Star, Target, Pencil } from '../icons.tsx'
import { line, sheet, state, t } from '../store.ts'
import { Bar, Btn, Face, Price, Says } from '../ui.tsx'

const ICON = { xp: Bolt, due: Repeat, accuracy: Target, add: Plus, typing: Pencil, listening: Speaker, combo: Flame, lessons: Star, learn: Star }
const TONE = { xp: 'yellow', due: 'blue', accuracy: 'red', add: 'teal', typing: 'pink', listening: 'blue', combo: 'orange', lessons: 'orange', learn: 'green' }

export const QuestRow = ({ q, from, why }: { q: Quest; from?: number; why?: boolean }) => {
  const Icon = ICON[q.kind]
  return (
    <div class={`quest ${q.done ? 'done' : ''}`}>
      <span class={`badge-icon ${TONE[q.kind]}`}><Icon size={26} /></span>
      <div class="text">
        <b>{t.value.quests.names[q.kind](q.target)}</b>
        {why && <small class="muted">{t.value.quests.why[q.kind]}</small>}
        <div class="quest-bar"><Bar tone="yellow" value={(from ?? q.progress) / q.target} /><span>{q.progress}/{q.target}</span></div>
      </div>
      {q.done ? <span class="tick"><Check size={22} /></span> : <Price n={q.reward} />}
    </div>
  )
}

export function Quests() {
  const s = state.value!
  const list = s.today.quests
  const left = Math.max(0, s.today.endsAt - Date.now())
  const h = Math.floor(left / 3_600_000)
  const all = list.length > 0 && list.every((q) => q.done)
  const [said] = useState(() => (all ? line('fox', 'questDone') : line('fox', 'home')))
  return (
    <div class="page">
      <Says who="fox" mood={all ? 'celebrate' : 'cheer'} size={120}>{said}</Says>
      <div class="page-head"><h1>{t.value.quests.title}</h1><span class="muted">{t.value.quests.sub(t.value.quests.hm(h, Math.floor((left % 3_600_000) / 60_000)))}</span></div>
      {list.length ? <div class="card quests">{list.map((q) => <QuestRow key={q.kind} q={q} why />)}</div>
        : <div class="card cta"><b>{t.value.list.emptyTitle}</b><Btn onClick={() => { sheet.value = { kind: 'add' } }}>{t.value.list.add}</Btn></div>}
      {list.length > 0 && <p class="muted small center">{t.value.quests.all}</p>}
      <div class="page-head"><h2>{t.value.quests.achievements}</h2></div>
      <div class="card awards">
        {ACHIEVEMENTS.map((a) => {
          const tier = s.achievements[a.key] ?? 0
          const next = a.tiers[tier]
          const value = s.stats[a.key]
          const [name, how] = t.value.ach[a.key]!
          return (
            <div key={a.key} class={`award ${tier ? '' : 'none'}`}>
              <AwardBadge who={a.who} tier={tier} />
              <div class="text">
                <div class="split"><b>{name}</b><small class="muted">{t.value.achLevel(tier, a.tiers.length)}</small></div>
                <small class="muted">{next ? how(next) : t.value.achMax}</small>
                {next && <div class="quest-bar"><Bar tone="yellow" value={value / next} /><span>{Math.min(value, next)}/{next}</span></div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
const METAL = ['var(--line)', '#E39A5B', '#B9C6D3', '#FFC800', '#22C3F3', '#FF5C8D', '#14B8A6', '#FF7A1A', '#4CC22B']
export const AwardBadge = ({ who, tier, size = 62 }: { who: 'dog' | 'cat' | 'fox' | 'hedgehog'; tier: number; size?: number }) => (
  <span class="award-badge" style={{ background: METAL[Math.min(tier, METAL.length - 1)], width: `${size}px`, height: `${size}px` }}><Face who={who} size={size - 12} mood={tier ? 'happy' : 'idle'} /></span>
)
