// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// All languages at once, for the server and the tests. The phone must not import this file.
import { register, UI_LANGS, type Lang, type Locale, type Teaching } from '../i18n/index.ts'
import { setTeaching } from '../fallback.ts'
import { locale as en } from './en/index.ts'
import { teaching as teachEn } from './en/words.ts'
import { locale as de } from './de/index.ts'
import { teaching as teachDe } from './de/words.ts'
import { locale as es } from './es/index.ts'
import { teaching as teachEs } from './es/words.ts'
import { locale as fr } from './fr/index.ts'
import { teaching as teachFr } from './fr/words.ts'
import { locale as it } from './it/index.ts'
import { teaching as teachIt } from './it/words.ts'
import { locale as zh } from './zh/index.ts'
import { teaching as teachZh } from './zh/words.ts'
import { locale as ja } from './ja/index.ts'
import { teaching as teachJa } from './ja/words.ts'
import { locale as ar } from './ar/index.ts'
import { teaching as teachAr } from './ar/words.ts'
import { locale as ru } from './ru/index.ts'
import { teaching as teachRu } from './ru/words.ts'

export const LOCALES: Record<Lang, Locale> = { ru, en, es, de, fr, it, zh, ja, ar }
export const TEACHING: Record<Lang, Teaching> = { ru: teachRu, en: teachEn, es: teachEs, de: teachDe, fr: teachFr, it: teachIt, zh: teachZh, ja: teachJa, ar: teachAr }

for (const lang of UI_LANGS) { register(lang, LOCALES[lang]); setTeaching(lang, TEACHING[lang]) }
