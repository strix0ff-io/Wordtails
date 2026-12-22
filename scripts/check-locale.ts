// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// While a language is being written: node scripts/check-locale.ts es [--plurals | --read]
// Lists what is missing or breaks a rule. --plurals prints every text with a number, --read all texts as the app shows them.
import { everyText, problems } from '../tests/locale-rules.ts'
import type { Locale, Teaching } from '../shared/i18n/types.ts'

const [code = '', mode] = process.argv.slice(2)
const { locale } = (await import(`../shared/locales/${code}/index.ts`)) as { locale: Locale }
const { teaching } = (await import(`../shared/locales/${code}/words.ts`)) as { teaching: Teaching }
if (mode) {
  for (const x of everyText(locale.ui, locale.languages.es)) if (mode === '--read' || x.args.some((a) => typeof a === 'number')) console.log(`${x.path}(${x.args.map((a) => (typeof a === 'object' ? '…' : a)).join(', ')})  ${x.text.replace(/\n/g, ' ⏎ ')}`)
}
const list = problems(code, locale, teaching)
for (const p of list) console.log(p)
console.log(list.length ? `${list.length} problems` : `${code}: complete, no rule broken`)
process.exitCode = list.length ? 1 : 0
