// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

type Forms = Partial<Record<Intl.LDMLPluralRule, string>>

/** Only the word in the right form, for layouts that show the number separately. */
export const formOnly = (locale: string) => {
  const rules = new Intl.PluralRules(locale)
  return (n: number, forms: Forms): string => forms[rules.select(n)] ?? forms.other ?? forms.many ?? ''
}

/** "5 слов", "1 word": the number together with the right plural form. */
export function pluralizer(locale: string) {
  const rules = new Intl.PluralRules(locale)
  const fmt = new Intl.NumberFormat(`${locale}-u-nu-latn`)
  return (n: number, forms: Forms): string => `${fmt.format(n)} ${forms[rules.select(n)] ?? forms.other ?? forms.many ?? ''}`
}
