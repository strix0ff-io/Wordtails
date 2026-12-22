// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Every language a course can be created for. `tts` is the code of the speech service,
// or null when that service has no voice for the language (listening exercises are then left out).

export type Script =
  | 'latin' | 'cyrillic' | 'greek' | 'arabic' | 'hebrew' | 'devanagari' | 'bengali' | 'tamil'
  | 'thai' | 'georgian' | 'armenian' | 'hangul' | 'japanese' | 'han'

export interface Language {
  code: string
  native: string
  /** The English name, for files and for searching. Names in other languages are in locales/<code>/languages.ts. */
  en: string
  script: Script
  rtl?: boolean
  tts: string | null
  /** Code used by translation services when it differs from `code`. */
  mt?: string
  /** Letters that are hard to find on a foreign keyboard. */
  extra?: string
  /** Leading articles; `gendered` ones are part of what is being learned. */
  articles?: string[]
  genderedArticles?: boolean
  /** Genders an article can stand for: "un perro" is as good as "el perro", "una perro" is not. */
  genders?: Record<string, string>
  /** Articles that melt into the next word, as in "l'eau". */
  elided?: string[]
}

const L = (
  code: string, native: string, en: string, script: Script, tts: string | null,
  rest: Partial<Language> = {},
): Language => ({ code, native, en, script, tts, ...rest })

export const LANGUAGES: Language[] = [
  L('en', 'English', 'English', 'latin', 'en', { articles: ['the', 'a', 'an', 'to'] }),
  L('es', 'Español', 'Spanish', 'latin', 'es', { extra: 'áéíñóúü', articles: ['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas'], genderedArticles: true, genders: { el: 'm', un: 'm', la: 'f', una: 'f', los: 'M', unos: 'M', las: 'F', unas: 'F' } }),
  L('de', 'Deutsch', 'German', 'latin', 'de', { extra: 'äöüß', articles: ['der', 'die', 'das', 'ein', 'eine'], genderedArticles: true, genders: { der: 'm', die: 'fP', das: 'n', ein: 'mn', eine: 'f' } }),
  L('fr', 'Français', 'French', 'latin', 'fr', { extra: 'àâçéèêëîïôùûœ', articles: ['le', 'la', 'les', 'un', 'une', 'des', 'l'], genderedArticles: true, genders: { le: 'm', la: 'f', l: 'mf', les: 'P', des: 'P', un: 'm', une: 'f' }, elided: ['l'] }),
  L('it', 'Italiano', 'Italian', 'latin', 'it', { extra: 'àèéìòù', articles: ['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'l'], genderedArticles: true, genders: { il: 'm', lo: 'm', l: 'mf', un: 'mf', uno: 'm', la: 'f', una: 'f', i: 'M', gli: 'M', le: 'F' }, elided: ['l', 'un'] }),
  L('pt', 'Português', 'Portuguese', 'latin', 'pt', { extra: 'áâãàçéêíóôõú', articles: ['o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas'], genderedArticles: true, genders: { o: 'm', um: 'm', a: 'f', uma: 'f', os: 'M', uns: 'M', as: 'F', umas: 'F' } }),
  L('ja', '日本語', 'Japanese', 'japanese', 'ja'),
  L('ko', '한국어', 'Korean', 'hangul', 'ko'),
  L('zh', '中文', 'Chinese', 'han', 'zh-CN', { mt: 'zh-CN' }),
  L('tr', 'Türkçe', 'Turkish', 'latin', 'tr', { extra: 'çğıöşü' }),
  L('pl', 'Polski', 'Polish', 'latin', 'pl', { extra: 'ąćęłńóśźż' }),
  L('ar', 'العربية', 'Arabic', 'arabic', 'ar', { rtl: true }),
  L('he', 'עברית', 'Hebrew', 'hebrew', 'he', { rtl: true }),
  L('ru', 'Русский', 'Russian', 'cyrillic', 'ru'),
  L('uk', 'Українська', 'Ukrainian', 'cyrillic', 'uk', { extra: 'ґєії' }),
  L('ka', 'ქართული', 'Georgian', 'georgian', null),
  L('hy', 'Հայերեն', 'Armenian', 'armenian', null),
  L('kk', 'Қазақша', 'Kazakh', 'cyrillic', null, { extra: 'әғқңөұүһі' }),
  L('sr', 'Српски', 'Serbian', 'cyrillic', 'sr', { extra: 'ђјљњћџ' }),
  L('nl', 'Nederlands', 'Dutch', 'latin', 'nl', { extra: 'éëï', articles: ['de', 'het', 'een'], genderedArticles: true, genders: { de: 'cP', het: 'n', een: 'cn' } }),
  L('sv', 'Svenska', 'Swedish', 'latin', 'sv', { extra: 'åäö', articles: ['en', 'ett'], genderedArticles: true, genders: { en: 'c', ett: 'n' } }),
  L('no', 'Norsk', 'Norwegian', 'latin', 'no', { extra: 'æøå', articles: ['en', 'ei', 'et'], genderedArticles: true, genders: { en: 'c', ei: 'c', et: 'n' } }),
  L('da', 'Dansk', 'Danish', 'latin', 'da', { extra: 'æøå', articles: ['en', 'et'], genderedArticles: true, genders: { en: 'c', et: 'n' } }),
  L('fi', 'Suomi', 'Finnish', 'latin', 'fi', { extra: 'äö' }),
  L('is', 'Íslenska', 'Icelandic', 'latin', 'is', { extra: 'áðéíóúýþæö' }),
  L('cs', 'Čeština', 'Czech', 'latin', 'cs', { extra: 'áčďéěíňóřšťúůýž' }),
  L('sk', 'Slovenčina', 'Slovak', 'latin', 'sk', { extra: 'áäčďéíľňóôŕšťúýž' }),
  L('bg', 'Български', 'Bulgarian', 'cyrillic', 'bg'),
  L('hr', 'Hrvatski', 'Croatian', 'latin', 'hr', { extra: 'čćđšž' }),
  L('sl', 'Slovenščina', 'Slovenian', 'latin', null, { extra: 'čšž' }),
  L('mk', 'Македонски', 'Macedonian', 'cyrillic', null, { extra: 'ѓѕјљњќџ' }),
  L('be', 'Беларуская', 'Belarusian', 'cyrillic', null, { extra: 'іў' }),
  L('ro', 'Română', 'Romanian', 'latin', 'ro', { extra: 'ăâîșț' }),
  L('hu', 'Magyar', 'Hungarian', 'latin', 'hu', { extra: 'áéíóöőúüű', articles: ['a', 'az', 'egy'] }),
  L('el', 'Ελληνικά', 'Greek', 'greek', 'el', { articles: ['ο', 'η', 'το', 'οι', 'τα', 'ένας', 'μια', 'μία', 'ένα'], genderedArticles: true, genders: { ο: 'm', ένας: 'm', η: 'f', μια: 'f', μία: 'f', το: 'n', ένα: 'n', οι: 'P', τα: 'N' } }),
  L('lt', 'Lietuvių', 'Lithuanian', 'latin', 'lt', { extra: 'ąčęėįšųūž' }),
  L('lv', 'Latviešu', 'Latvian', 'latin', 'lv', { extra: 'āčēģīķļņšūž' }),
  L('et', 'Eesti', 'Estonian', 'latin', 'et', { extra: 'äõöü' }),
  L('az', 'Azərbaycanca', 'Azerbaijani', 'latin', null, { extra: 'çəğıöşü' }),
  L('uz', 'Oʻzbekcha', 'Uzbek', 'latin', null),
  L('mn', 'Монгол', 'Mongolian', 'cyrillic', null, { extra: 'өү' }),
  L('fa', 'فارسی', 'Persian', 'arabic', null, { rtl: true, extra: 'پچژگ' }),
  L('ur', 'اردو', 'Urdu', 'arabic', 'ur', { rtl: true, extra: 'ٹڈڑںے' }),
  L('hi', 'हिन्दी', 'Hindi', 'devanagari', 'hi'),
  L('bn', 'বাংলা', 'Bengali', 'bengali', 'bn'),
  L('ta', 'தமிழ்', 'Tamil', 'tamil', 'ta'),
  L('th', 'ไทย', 'Thai', 'thai', 'th'),
  L('vi', 'Tiếng Việt', 'Vietnamese', 'latin', 'vi', { extra: 'ăâđêôơư' }),
  L('id', 'Bahasa Indonesia', 'Indonesian', 'latin', 'id'),
  L('ms', 'Bahasa Melayu', 'Malay', 'latin', 'ms'),
  L('tl', 'Tagalog', 'Tagalog', 'latin', 'tl'),
  L('ca', 'Català', 'Catalan', 'latin', 'ca', { extra: 'àçèéíïòóúü', articles: ['el', 'la', 'els', 'les', 'un', 'una', 'uns', 'unes', 'l'], genderedArticles: true, genders: { el: 'm', un: 'm', l: 'mf', la: 'f', una: 'f', els: 'M', uns: 'M', les: 'F', unes: 'F' }, elided: ['l'] }),
  L('gl', 'Galego', 'Galician', 'latin', 'gl', { extra: 'áéíñóú', articles: ['o', 'a', 'os', 'as', 'un', 'unha'], genderedArticles: true, genders: { o: 'm', un: 'm', a: 'f', unha: 'f', os: 'M', as: 'F' } }),
  L('eu', 'Euskara', 'Basque', 'latin', 'eu', { extra: 'ñ' }),
  L('ga', 'Gaeilge', 'Irish', 'latin', null, { extra: 'áéíóú' }),
  L('cy', 'Cymraeg', 'Welsh', 'latin', 'cy', { extra: 'âêîôûŵŷ' }),
  L('sq', 'Shqip', 'Albanian', 'latin', 'sq', { extra: 'çë' }),
  L('sw', 'Kiswahili', 'Swahili', 'latin', 'sw'),
  L('la', 'Latina', 'Latin', 'latin', 'la', { extra: 'āēīōū' }),
  L('eo', 'Esperanto', 'Esperanto', 'latin', null, { extra: 'ĉĝĥĵŝŭ', articles: ['la'] }),
]

const byCode = new Map(LANGUAGES.map((l) => [l.code, l]))

export function getLanguage(code: string): Language {
  const l = byCode.get(code)
  if (!l) throw new Error(`Unknown language: ${code}`)
  return l
}
export const isLanguage = (code: unknown): code is string => typeof code === 'string' && byCode.has(code)
export const isRtl = (code: string) => !!byCode.get(code)?.rtl
