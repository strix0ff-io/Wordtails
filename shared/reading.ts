// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// How a word in a foreign script is read. Georgian, Armenian and kana follow fixed rules; other
// scripts need a dictionary or a service, see server/lookup.ts.

const GEORGIAN: Record<string, string> = {
  ა: 'a', ბ: 'b', გ: 'g', დ: 'd', ე: 'e', ვ: 'v', ზ: 'z', თ: 't', ი: 'i', კ: "k'", ლ: 'l', მ: 'm', ნ: 'n', ო: 'o', პ: "p'", ჟ: 'zh', რ: 'r', ს: 's', ტ: "t'", უ: 'u', ფ: 'p', ქ: 'k',
  ღ: 'gh', ყ: "q'", შ: 'sh', ჩ: 'ch', ც: 'ts', ძ: 'dz', წ: "ts'", ჭ: "ch'", ხ: 'kh', ჯ: 'j', ჰ: 'h',
}
const ARMENIAN: Record<string, string> = {
  ա: 'a', բ: 'b', գ: 'g', դ: 'd', ե: 'e', զ: 'z', է: 'e', ը: 'ə', թ: 't', ժ: 'zh', ի: 'i', լ: 'l', խ: 'kh', ծ: 'ts', կ: 'k', հ: 'h', ձ: 'dz', ղ: 'gh', ճ: 'ch', մ: 'm', յ: 'y', ն: 'n', շ: 'sh',
  ո: 'o', չ: 'ch', պ: 'p', ջ: 'j', ռ: 'r', ս: 's', վ: 'v', տ: 't', ր: 'r', ց: 'ts', ւ: 'v', փ: 'p', ք: 'k', օ: 'o', ֆ: 'f', և: 'ev',
}
/** Languages whose words come with a reading when nothing else is known about the learner. */
export const NEEDS_READING = ['ja', 'zh', 'ko', 'ar', 'he', 'fa', 'ur', 'ka', 'hy', 'hi', 'bn', 'ta', 'th', 'el']
/** The reading itself is a way of writing the word. */
export const READING_IS_ANSWER = ['ja', 'zh']

export function transliterate(term: string, lang: string): string | null {
  const word = term.toLowerCase()
  if (lang === 'ka') return [...word].map((c) => GEORGIAN[c] ?? c).join('')
  if (lang === 'hy') return word.replace(/ու/g, 'u').replace(/(^|\s)ո/g, '$1vo').replace(/(^|\s)ե/g, '$1ye').replace(/[ա-և]/g, (c) => ARMENIAN[c] ?? c)
  return null
}
