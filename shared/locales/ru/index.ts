// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Locale } from '../../i18n/types.ts'
import { withMore } from '../../lines/index.ts'
import { languages } from './languages.ts'
import { lines } from './lines.ts'
import { more } from './lines-more.ts'
import { story } from './story.ts'
import { ui } from './ui.ts'

export const locale: Locale = { ui, lines: withMore(lines, more), story, languages }
