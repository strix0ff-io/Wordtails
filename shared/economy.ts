// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { daysBetween } from './days.ts'
import type { LessonKind, NodeKind, Slot, Who } from './types.ts'

// XP, buttons (the currency), quests, achievements and the shop. Each number is tied to
// something that helps memory; see the comment next to it.

export const DAILY_GOALS = [10, 20, 30, 50] as const

export interface XpParts { lesson: number; remembered: number; perfect: number; speed: number }
/** What an idle lesson is worth from the second one on: practising the same five words all day teaches nothing. */
export const IDLE_XP = 3
export function lessonXp(i: { remembered: number; perfect: boolean; speedRight: number; tired?: boolean }): XpParts {
  if (i.tired) return { lesson: IDLE_XP, remembered: 0, perfect: 0, speed: 0 }
  return {
    lesson: 10,
    // Due and new words recalled at the first attempt: reviewing on time is worth the most.
    remembered: Math.min(10, i.remembered),
    perfect: i.perfect ? 3 : 0,
    speed: Math.min(5, Math.floor(i.speedRight / 4)),
  }
}
export const sumXp = (p: XpParts) => p.lesson + p.remembered + p.perfect + p.speed

/** Reaching the daily goal pays for coming back. */
export const GOAL_BUTTONS = 10
/** Path chests pay for keeping up a steady course. */
export const CHEST_BUTTONS = 25
/** A second chest on the same day means racing along the path, not learning. */
export const NEXT_CHEST_BUTTONS = 5
export const WELCOME_BUTTONS = 20

export const MAX_FREEZES = 2
export const FREEZE_PRICE = 60

// ---------------------------------------------------------------- path

/** One unit of the path. Review nodes and the checkpoint keep old words alive between new ones. */
export const UNIT_NODES = ['learn', 'learn', 'review', 'chest', 'learn', 'sprint', 'checkpoint'] as const
export const nodeKind = (pos: number) => UNIT_NODES[pos % UNIT_NODES.length]!
export const unitOf = (pos: number) => Math.floor(pos / UNIT_NODES.length)

/** Once new words run out or reviews pile up, the plan above gives way to what the course needs. */
export function nextKind(pos: number, c: { fresh: number; due: number; known: number }): NodeKind {
  const plan = nodeKind(pos)
  if (plan === 'chest' || plan === 'checkpoint') return plan
  if (c.due >= 12) return 'review'
  if (plan === 'learn') return c.fresh || !c.known ? 'learn' : 'review'
  if (plan === 'review') return c.fresh && c.due < 3 ? 'learn' : 'review'
  return plan
}

/** What the path remembers about itself, next to the position. */
export interface PathLog {
  /** Steps that became something else than planned. */
  nodes?: Record<number, NodeKind>
  /** Words that grew stronger in a unit. */
  grown?: Record<number, number[]>
  names?: Record<number, string>
}

// ---------------------------------------------------------------- quests

export type QuestKind = 'xp' | 'due' | 'accuracy' | 'add' | 'typing' | 'listening' | 'combo' | 'lessons' | 'learn'
export interface Quest { kind: QuestKind; target: number; progress: number; reward: number; done: boolean }

export interface QuestContext { due: number; stock: number; known: number; strong: number; audio: boolean; goal: number; firstDay: boolean }

/** Three quests a day: an easy one, one about active recall, one about the state of the list. */
export function dailyQuests(c: QuestContext, rng: () => number): Quest[] {
  const q = (kind: QuestKind, target: number, reward: number): Quest => ({ kind, target, progress: 0, reward, done: false })
  const any = (list: Quest[]) => list[Math.floor(rng() * list.length)]!
  // Points are what the daily goal counts already, so no quest pays for them a second time.
  const easy = any([q('lessons', 2, 10), q('combo', c.known < 4 ? 5 : 8, 10)])
  const skill: Quest[] = [q('accuracy', 1, 15)]
  if (c.strong >= 2) skill.push(q('typing', 6, 15))
  if (c.audio && c.known >= 2) skill.push(q('listening', 4, 15))
  // Overdue words and an empty stock are the two things worth nudging about.
  const list: Quest[] = []
  if (c.due >= 4) list.push(q('due', Math.min(10, c.due), 20))
  else if (c.stock < 4) list.push(q('add', c.firstDay ? 3 : 5, 20))
  else list.push(q('learn', Math.min(4, c.stock), 20))
  return [easy, any(skill), list[0]!]
}

export type QuestEvent = Partial<Record<QuestKind, number>>
/** `combo` keeps the best value, everything else adds up. Returns the quests finished by this event. */
export function advanceQuests(quests: Quest[], e: QuestEvent): { quests: Quest[]; finished: Quest[] } {
  const finished: Quest[] = []
  const next = quests.map((q) => {
    const v = e[q.kind] ?? 0
    if (q.done || v <= 0) return q
    const progress = Math.min(q.target, q.kind === 'combo' ? Math.max(q.progress, v) : q.progress + v)
    const r = { ...q, progress, done: progress >= q.target }
    if (r.done) finished.push(r)
    return r
  })
  return { quests: next, finished }
}

// ---------------------------------------------------------------- achievements

export interface Stats {
  /** Words that have ever reached strength 3. */
  learned: number
  added: number
  perfect: number
  typed: number
  listened: number
  sprints: number
  rescued: number
  questDays: number
  courses: number
  bestStreak: number
}
export const emptyStats = (): Stats => ({ learned: 0, added: 0, perfect: 0, typed: 0, listened: 0, sprints: 0, rescued: 0, questDays: 0, courses: 0, bestStreak: 0 })

export interface AchievementDef { key: keyof Stats; who: Who; tiers: number[] }
export const ACHIEVEMENTS: AchievementDef[] = [
  { key: 'bestStreak', who: 'dog', tiers: [3, 7, 14, 30, 60, 100, 200, 365] },
  { key: 'learned', who: 'cat', tiers: [5, 20, 50, 100, 250, 500, 1000] },
  { key: 'added', who: 'dog', tiers: [10, 30, 75, 150, 300, 600] },
  { key: 'perfect', who: 'cat', tiers: [1, 5, 15, 40, 100] },
  { key: 'typed', who: 'cat', tiers: [20, 100, 300, 1000] },
  { key: 'listened', who: 'hedgehog', tiers: [10, 50, 200, 600] },
  { key: 'rescued', who: 'hedgehog', tiers: [3, 10, 30, 100] },
  { key: 'sprints', who: 'fox', tiers: [1, 5, 20, 50] },
  { key: 'questDays', who: 'fox', tiers: [1, 7, 30, 100] },
  { key: 'courses', who: 'hedgehog', tiers: [2, 3, 5] },
]
export const tierReached = (def: AchievementDef, value: number) => def.tiers.filter((t) => value >= t).length
/** The first steps come quickly and pay little, so that the stall keeps its meaning after the second week. */
export const achievementReward = (tier: number) => (tier <= 3 ? 5 + tier * 5 : 10 + tier * 10)

// ---------------------------------------------------------------- shop

export type SetId = 'detective' | 'pirate' | 'wizard'
export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export interface ShopItem {
  id: string
  price: number
  /** Clothes have a slot, rooms have an owner. */
  slot?: Slot
  room?: Who
  set?: SetId
  season?: Season
}
/** Cheap things for the first victories. */
const BASICS: ShopItem[] = [
  { id: 'bow', slot: 'neck', price: 60 },
  { id: 'party', slot: 'head', price: 80 },
  { id: 'scarf', slot: 'neck', price: 90 },
  { id: 'flower', slot: 'head', price: 100 },
  { id: 'shades', slot: 'eyes', price: 110 },
  { id: 'beanie', slot: 'head', price: 130 },
  { id: 'medal', slot: 'neck', price: 160 },
  { id: 'crown', slot: 'head', price: 300 },
]
/** One set a week stands in the window, so there is a reason to look in again. */
const SETS: Record<SetId, ShopItem[]> = {
  detective: [{ id: 'deerstalker', slot: 'head', price: 170 }, { id: 'monocle', slot: 'eyes', price: 140 }, { id: 'tie', slot: 'neck', price: 120 }],
  pirate: [{ id: 'tricorn', slot: 'head', price: 170 }, { id: 'patch', slot: 'eyes', price: 120 }, { id: 'compass', slot: 'neck', price: 140 }],
  wizard: [{ id: 'wizard', slot: 'head', price: 190 }, { id: 'stars', slot: 'eyes', price: 140 }, { id: 'cloak', slot: 'neck', price: 150 }],
}
const SEASONAL: Record<Season, ShopItem[]> = {
  winter: [{ id: 'earmuffs', slot: 'head', price: 180 }, { id: 'lights', slot: 'neck', price: 160 }],
  spring: [{ id: 'wreath', slot: 'head', price: 180 }, { id: 'ladybird', slot: 'neck', price: 140 }],
  summer: [{ id: 'straw', slot: 'head', price: 180 }, { id: 'hearts', slot: 'eyes', price: 150 }],
  autumn: [{ id: 'leaves', slot: 'head', price: 180 }, { id: 'acorn', slot: 'neck', price: 140 }],
}
/** Something to save up for: a month for the first, two for the last. */
export const ROOMS: ShopItem[] = [
  { id: 'room-dog', room: 'dog', price: 450 },
  { id: 'room-cat', room: 'cat', price: 600 },
  { id: 'room-fox', room: 'fox', price: 750 },
  { id: 'room-hedgehog', room: 'hedgehog', price: 900 },
]
export const SET_IDS = Object.keys(SETS) as SetId[]
export const OUTFITS: ShopItem[] = [
  ...BASICS, ...SET_IDS.flatMap((s) => SETS[s].map((i) => ({ ...i, set: s }))), ...(Object.keys(SEASONAL) as Season[]).flatMap((s) => SEASONAL[s].map((i) => ({ ...i, season: s }))),
]
export const ITEMS: ShopItem[] = [...OUTFITS, ...ROOMS]

export function seasonOf(day: string): Season {
  const month = Number(day.slice(5, 7))
  return month === 12 || month <= 2 ? 'winter' : month <= 5 ? 'spring' : month <= 8 ? 'summer' : 'autumn'
}
/** Weeks start on Monday. */
const weekOf = (day: string) => Math.floor((daysBetween('2024-01-01', day)) / 7)
export interface Showcase { set: SetId; season: Season; bargain: string; daysLeft: number }
/** What Fira puts into her window this week, and the one thing she sells cheaper. */
export function showcase(day: string): Showcase {
  const week = weekOf(day)
  const set = SET_IDS[week % SET_IDS.length]!
  const season = seasonOf(day)
  const choice = [...SETS[set], ...SEASONAL[season], ...BASICS.slice(3), ...ROOMS]
  return { set, season, bargain: choice[(week * 7) % choice.length]!.id, daysLeft: 7 - (daysBetween('2024-01-01', day) % 7) }
}
export function onSale(item: ShopItem, day: string): boolean {
  const s = showcase(day)
  return (!item.set || item.set === s.set) && (!item.season || item.season === s.season)
}
export const priceOf = (item: ShopItem, day: string): number => (showcase(day).bargain === item.id ? Math.round((item.price * 0.75) / 10) * 10 : item.price)

/** Fira's bets: a confident right answer earns more, a confident wrong one costs. */
export const BETS = { unsure: 1, sure: 3 } as const
export const BET_LOSS = 2
export const BET_LESSON_MAX = 15
export const BET_DAY_MAX = 30

export const lessonKindOfNode = (k: NodeKind): LessonKind | null => (k === 'chest' ? null : k)
