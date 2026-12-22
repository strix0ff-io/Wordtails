// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

/**
 * The languages of the interface, in the order of the list to choose from. To add one, write
 * ../locales/<code>/ and name it here and in ../locales/index.ts; see "Interface languages" in docs/DEVELOPMENT.md.
 *
 * `name` is how it calls itself. `trouble` is all that can be said before its texts have arrived:
 * no connection, try again. `table` are the first two heads of an exported table, so that the table
 * can be pasted back whatever language the app is in by then.
 */
export const INTERFACE = {
  ru: { name: 'Русский', trouble: ['Нет связи', 'Попробовать ещё раз'], table: ['слово', 'перевод'] },
  en: { name: 'English', trouble: ['No connection', 'Try again'], table: ['word', 'translation'] },
  es: { name: 'Español', trouble: ['Sin conexión', 'Reintentar'], table: ['palabra', 'traducción'] },
  de: { name: 'Deutsch', trouble: ['Keine Verbindung', 'Noch mal versuchen'], table: ['Wort', 'Übersetzung'] },
  fr: { name: 'Français', trouble: ['Pas de connexion', 'Réessayer'], table: ['mot', 'traduction'] },
  it: { name: 'Italiano', trouble: ['Nessuna connessione', 'Riprova'], table: ['parola', 'traduzione'] },
  zh: { name: '简体中文', trouble: ['没有网络', '再试一次'], table: ['单词', '翻译'] },
  ja: { name: '日本語', trouble: ['接続できません', 'もう一度'], table: ['単語', '訳'] },
  ar: { name: 'العربية', trouble: ['لا يوجد اتصال', 'إعادة المحاولة'], table: ['الكلمة', 'الترجمة'], rtl: true },
} satisfies Record<string, { name: string; trouble: [string, string]; table: [string, string]; rtl?: true }>
