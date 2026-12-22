// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Hints } from './check.ts'
import type { Lang } from './i18n/index.ts'

export type Who = 'dog' | 'cat' | 'fox' | 'hedgehog'
export type Mood = 'idle' | 'happy' | 'celebrate' | 'sad' | 'think' | 'cheer' | 'worry'

export interface WordSource {
  id: number
  term: string
  translations: string[]
  /** Other answers the user vouched for with "my answer is also right". */
  alts?: string[]
  example: string
  exampleTr?: string
  reading?: string
  /** The user's own way of remembering the word. */
  note?: string
  /** Normalised answers once given instead of this word or its translation. */
  confused?: string[]
  /** Forgotten again and again; it needs another approach instead of more of the same. */
  stubborn?: boolean
  /** 0 new … 5 known by heart */
  strength: number
  /** Pronunciation is available right now. */
  audio: boolean
}

interface Base {
  id: string
  wordIds: number[]
  who: Who
  /** Stop on the postman's route. */
  house?: number
}
export interface IntroEx extends Base { type: 'intro'; term: string; translations: string[]; example: string; exampleTr?: string; reading?: string; note?: string; audio: boolean; /** A known word that is hard to keep. */ again?: boolean; /** Asked when the user says they know the word. */ check?: TypeTermEx }
export interface ChooseTrEx extends Base { type: 'chooseTr'; term: string; audio: boolean; options: string[]; correct: number }
export interface ChooseTermEx extends Base { type: 'chooseTerm'; translation: string; audio: boolean; options: string[]; correct: number; term: string }
export interface TrueFalseEx extends Base { type: 'trueFalse'; term: string; shown: string; truth: boolean; translation: string; audio: boolean }
export interface MatchEx extends Base { type: 'match'; pairs: { wordId: number; term: string; translation: string; audio: boolean }[]; /** The terms are heard and not shown. */ byEar?: boolean }
export interface TilesEx extends Base { type: 'tiles'; translation: string; term: string; accept: string[]; tiles: string[]; joiner: '' | ' '; audio: boolean; /** For those who write it with a keyboard. Missing in lessons of older versions. */ others?: string[]; hints?: Hints }
export interface TypeTermEx extends Base { type: 'typeTerm'; translation: string; term: string; accept: string[]; others: string[]; hints?: Hints; keys: string[]; audio: boolean }
export interface TypeTrEx extends Base { type: 'typeTr'; term: string; accept: string[]; others: string[]; hints?: Hints; audio: boolean }
export interface ListenChooseEx extends Base { type: 'listenChoose'; term: string; translation: string; options: string[]; correct: number }
export interface ListenTypeEx extends Base { type: 'listenType'; term: string; translation: string; accept: string[]; others: string[]; hints?: Hints; keys: string[] }
export interface GapEx extends Base {
  type: 'gap'; before: string; answer: string; after: string; translation: string; term: string
  options: string[]; correct: number; audio: boolean
}
export interface SpeedEx extends Base {
  type: 'speed'; seconds: number
  items: { wordId: number; prompt: string; promptIsTerm: boolean; options: [string, string]; correct: 0 | 1 }[]
}
/** A sentence with one wrong word: find it and write it correctly. */
export interface FixEx extends Base { type: 'fix'; words: string[]; wrong: number; answer: string; term: string; translation: string; accept: string[]; others: string[]; hints?: Hints; keys: string[]; audio: boolean }
export type Exercise =
  | IntroEx | ChooseTrEx | ChooseTermEx | TrueFalseEx | MatchEx | TilesEx | TypeTermEx | TypeTrEx
  | ListenChooseEx | ListenTypeEx | GapEx | SpeedEx | FixEx
export type ExType = Exercise['type']
export const GRADED_TYPES: ExType[] = [
  'chooseTr', 'chooseTerm', 'trueFalse', 'match', 'tiles', 'typeTerm', 'typeTr', 'listenChoose', 'listenType', 'gap', 'speed', 'fix',
]

/** How sure the user was, in a lesson with bets. */
export type Bet = 'unsure' | 'sure'
/** What the client sends back for one exercise. */
export type Response =
  | { choice: number; bet?: Bet }
  /** `appeal`: the user insists that a rejected answer is right as well. */
  | { text: string; appeal?: boolean; bet?: Bet; /** Written with the keyboard where letters were given. */ typed?: true }
  /** Which word of the sentence was corrected, and into what. */
  | { index: number; text: string; bet?: Bet }
  | { bool: boolean }
  /** Words that were mismatched at least once. */
  | { missed: number[] }
  /** Picked option per item, -1 when time ran out. */
  | { picks: number[] }
  /** "I can't recall" where there is nothing to type. */
  | { gaveUp: true }
  | { seen: true }
  | { skipped: true }
export interface Answer { id: string; response: Response; attempt: number }

export type LessonKind = 'learn' | 'review' | 'sprint' | 'checkpoint' | 'practice' | 'welcome' | 'trial'
/** A lesson with a story: the postman's route, Inky's proofs, Fira's bets, Hush on air. */
export type Scenario = 'route' | 'edit' | 'haggle' | 'radio'
export const SCENARIOS: Scenario[] = ['route', 'radio', 'haggle', 'edit']
export const SCENARIO_HOST: Record<Scenario, Who> = { route: 'dog', edit: 'cat', haggle: 'fox', radio: 'hedgehog' }
export type NodeKind = 'learn' | 'review' | 'sprint' | 'checkpoint' | 'chest'

/** What the feedback sheet and the introduction show about a word. */
export interface WordNote { term: string; translation: string; example: string; exampleTr: string; reading: string; audio: boolean; note?: string; /** How often it was answered wrongly so far. */ missed?: number }

export interface Lesson {
  id: string
  courseId: number
  lang: string
  base: Lang
  kind: LessonKind
  /** Path position this lesson completes, or null for practice outside the path. */
  node: number | null
  exercises: Exercise[]
  scenario?: Scenario
  /** By word id. Lessons made by an older release have none. */
  notes?: Record<number, WordNote>
}

export type Slot = 'head' | 'eyes' | 'neck'
export type Outfit = Partial<Record<Slot, string>>
export type Outfits = Partial<Record<Who, Outfit>>
