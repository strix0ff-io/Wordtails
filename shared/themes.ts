// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Small sets for people who open the app without a word in mind. The words are in
// locales/<code>/words.ts, the same ones in the same order in every language; a course language
// without a file of its own is looked up when somebody asks for it.
export const THEME_IDS = ['film', 'trip', 'work', 'book'] as const
export type Theme = (typeof THEME_IDS)[number]
