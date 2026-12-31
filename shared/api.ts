// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Shapes exchanged between the client and the server.
import type { Quest, Stats, XpParts } from './economy.ts'
import type { Lang } from './i18n/index.ts'
import type { Repair } from './days.ts'
import type { Lesson, NodeKind, Outfits, Scenario } from './types.ts'

export interface CourseSummary { id: number; lang: string; base: Lang; words: number; due: number; audio: boolean }
export interface CourseDetail extends CourseSummary {
  pathPos: number; xp: number
  /** Words waiting for their first lesson. */
  fresh: number
  known: number
  learned: number
  /** Words introduced per unit, newest units last. */
  units: { index: number; words: string[]; grown?: string[]; name?: string }[]
  /** What the current step is going to be, and finished steps that were not as planned. */
  next: NodeKind
  kinds: Record<number, NodeKind>
}
/** What a person who comes back still knows. */
export interface Comeback { known: number; due: number }
export type Notice = { kind: 'freeze'; days: number } | ({ kind: 'lost'; streak: number } & Partial<Comeback>) | ({ kind: 'back'; days: number } & Comeback)
export interface DayMark { day: string; state: 'done' | 'frozen' }

/** The only things friends see of each other. */
export interface Friend { name: string; today: boolean; streak: number; best: number }
/** A scene of the story; `word` is one of the user's own, for the lines that mention one. */
export interface SeenScene { id: string; word: string }

export interface AppState {
  user: {
    name: string; lang: Lang; tz: string; onboarded: boolean; goal: number; theme: 'auto' | 'light' | 'dark'
    sound: boolean; listening: boolean; reminder: boolean; reminderHour: number; chatOk: boolean; goalAsked: boolean
  }
  streak: { count: number; best: number; freezes: number; doneToday: boolean; repair: Repair | null }
  notice: Notice | null
  today: { day: string; xp: number; endsAt: number; quests: Quest[] }
  buttons: number
  xp: number
  accuracy: number | null
  courses: CourseSummary[]
  course: CourseDetail | null
  /** Deleted courses that can still be brought back. */
  deleted: { id: number; lang: string; words: number; daysLeft: number }[]
  stats: Stats
  achievements: Record<string, number>
  owned: string[]
  outfits: Outfits
  calendar: DayMark[]
  bot: string | null
  friend: Friend | null
  scenes: SeenScene[]
}

/** A wrong answer: what was given, in which exercise, how often. */
export interface Mistake { given: string; type: string; n: number; at: number }

export interface WordView {
  id: number; term: string; translations: string[]; alts: string[]; example: string; exampleTr: string; exampleSrc: string; reading: string; nextUp: boolean; note: string; snoozedUntil: number | null; mistakes: Mistake[]; strength: number; due: number | null; isDue: boolean
  reps: number; lapses: number; seen: number; right: number; createdAt: number; audio: boolean
}
/** An example sentence with the meaning it uses, when one was recognised. */
export interface Phrase { text: string; tr: string; meaning: string | null; src: string }
/** What is known about a word before it is added. */
export interface Lookup {
  suggestions: string[]
  /** The word was probably meant to be this one. */
  spelling: string | null
  reading: string | null
  existing: { id: number; term: string; translations: string[] } | null
  /** The text is in the learner's own language: words for it in the language being learned. */
  own?: string[] | null
  /** That text, the way it is saved as the translation. */
  asked?: string
  /** Nothing was found because a service did not answer; another try may help. */
  failed?: boolean
  /** The suggestion comes from one weak source, and nobody confirms it. */
  unsure?: boolean
}
export interface NewWord { term: string; translations: string[]; example?: string; exampleTr?: string; exampleSrc?: string; reading?: string; alts?: string[]; note?: string; /** Its first letter needs no check. */ cased?: boolean }
export interface AddResult { added: number; merged: number; failed: NewWord[]; /** At least one of the words comes up in the next lesson with new words. */ soon: boolean; /** Names this addition, so that it can be taken back as a whole. */ batch: number; ids: number[]; /** The new words as they were saved, in the order of `ids`. */ terms: string[]; finishedQuests: Quest[]; awards: Award[]; state: AppState }

export interface Award { key: string; tier: number; reward: number }
export interface WordChange { id: number; term: string; translation: string; before: number; after: number; ok: boolean; due: number | null }
/** A word that was forgotten again: Hush suggests another way to it. */
export interface StubbornWord { id: number; term: string; translation: string; lapses: number; note: string; hasExample: boolean; confusedWith: { term: string; translation: string } | null }
export interface LessonResult {
  lessonId: string
  kind: Lesson['kind']
  xp: XpParts
  xpTotal: number
  accuracy: number
  mistakes: number
  words: WordChange[]
  stubborn?: StubbornWord | null
  streak: { count: number; extended: boolean; /** The old streak came back. */ repaired?: boolean; repair?: Repair | null }
  /** Won by betting on one's own answers. */
  haggle?: number
  scenario?: Scenario
  /** A scene that opens with this lesson. */
  scene?: SeenScene
  /** Nothing in the lesson was due or new, and it was not the first such lesson today. */
  tired?: boolean
  goal: { target: number; before: number; after: number; reached: boolean; reward: number }
  quests: { quest: Quest; before: number }[]
  awards: Award[]
  buttons: number
  unitDone: number | null
}
export interface FinishResponse { result: LessonResult; state: AppState }
