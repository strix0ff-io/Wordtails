// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { LANGUAGES } from '../../languages.ts'

/** The list of all languages holds the English names already. */
export const languages: Record<string, string> = Object.fromEntries(LANGUAGES.map((l) => [l.code, l.en]))
