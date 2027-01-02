// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Who } from '../types.ts'

/** Moments at which any character may speak. */
export type CommonMoment =
  | 'start' | 'correct' | 'wrong' | 'typo' | 'combo5' | 'combo10' | 'retry' | 'done' | 'perfect' | 'rough' | 'quit' | 'home'
/** Moments that are the job of particular characters. */
export type JobMoment =
  | 'welcome' | 'trial' | 'streakUp' | 'streakRisk' | 'streakLost' | 'freezeUsed' | 'goalMet' | 'questDone' | 'achievement'
  | 'emptyWords' | 'noResults' | 'noStock' | 'shop' | 'bought' | 'noMoney' | 'chest' | 'wordsAdded' | 'newCourse' | 'offline'
  | 'appeal' | 'resume' | 'stubborn' | 'rescued' | 'late' | 'monday' | 'hundred' | 'back' | 'repaired' | 'route' | 'edit' | 'haggle' | 'radio'
  | 'remindStreak' | 'remindGoal' | 'remindStart' | 'remindAway'
export type Moment = CommonMoment | JobMoment

/** Additions to the main file. */
export type Extra = Record<Who, Partial<Record<Moment, string[]>>>
export type Lines = Record<Who, Record<CommonMoment, string[]> & Partial<Record<JobMoment, string[]>>>
// {days} is a ready phrase such as "12 дней" or "12 days"; {n} is a plain number.
