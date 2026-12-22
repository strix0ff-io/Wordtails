// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Locale } from '../../i18n/types.ts'
import { languages } from './languages.ts'
import { lines } from './lines.ts'
import { story } from './story.ts'
import { ui } from './ui.ts'

export const locale: Locale = { ui, lines, story, languages }
