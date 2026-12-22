// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Nobody wants to meet these on a flash card: violence, sex, insults, politics of the day. Every
// language has its own list, because a harmless word of one is an insult in another.

/** Whole words, or beginnings of words where the pattern ends with \p{L}*. */
const words = (list: string) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${list})(?![\\p{L}\\p{M}])`, 'iu')
/** Scripts without spaces, where any place may be the beginning of a word. */
const anywhere = (list: string) => new RegExp(list, 'u')

/** Written alike in most languages with Latin letters. */
const EVERYWHERE = words('hitler\\p{L}*|nazi\\p{L}*|putin|trump|porn\\p{L}*|sexo|sexe|sexuel\\p{L}*|sexual\\p{L}*|penis|vagina|terroris\\p{L}*')
const LISTS: Record<string, RegExp> = {
  en: /\b(fuck\w*|shit\w*|bitch\w*|rap(?:e|ed|ist)|sex\w*|naked|nude|porn\w*|penis|vagina|kill\w*|murder\w*|suicid\w*|corpse\w*|hitler|nazi\w*|terroris\w*|drunk|whore\w*|damn|bastard\w*|ass|asshole|jews?|muslims?|putin|trump|hanged|tortur\w*|bomb\w*|stab\w*|shot dead)\b/i,
  ru: words('убил\\p{L}*|убь\\p{L}+|убива\\p{L}*|убий\\p{L}*|самоубий\\p{L}*|секс\\p{L}*|голы[йехм]\\p{L}*|изнасил\\p{L}*|труп\\p{L}*|дерьм\\p{L}*|говн\\p{L}*|жоп\\p{L}*|бля\\p{L}*|сука|суки|хуй\\p{L}*|еб\\p{L}*|пизд\\p{L}*|проститут\\p{L}*|шлюх\\p{L}*|гитлер\\p{L}*|нацис\\p{L}*|террорис\\p{L}*|пьян\\p{L}*|ублюд\\p{L}*|евре\\p{L}*|путин\\p{L}*|трамп\\p{L}*|повеси\\p{L}*|пытк\\p{L}*|бомб\\p{L}*'),
  es: words('mat(?:ar|ó|aron|é|ado|ada|aste|ará|aría|an|arme|arte|arlo|arla)\\p{L}*|asesin\\p{L}*|suicid\\p{L}*|cadáver\\p{L}*|violador\\p{L}*|violad[oa]s?|violación|desnud\\p{L}*|put[oa]s?|puta\\p{L}*|mierda\\p{L}*|jod\\p{L}*|coñ\\p{L}*|poll[a]s?|cabr[oó]n\\p{L}*|pendej\\p{L}*|chinga\\p{L}*|verga\\p{L}*|culo|follar\\p{L}*|borrach\\p{L}*|judí\\p{L}*|musulm\\p{L}*|tortur\\p{L}*|bomba\\p{L}*|ahorc\\p{L}*|apuñal\\p{L}*|prostitut\\p{L}*|maldit\\p{L}*|bastard\\p{L}*|droga\\p{L}*|violar\\p{L}*'),
  de: words('töte\\p{L}*|getötet\\p{L}*|umbring\\p{L}*|umgebracht|ermord\\p{L}*|mörder\\p{L}*|mord\\p{L}{0,3}|selbstmord\\p{L}*|leiche\\p{L}*|vergewaltig\\p{L}*|nackt\\p{L}*|sex\\p{L}*|fick\\p{L}*|scheiß\\p{L}*|scheiss\\p{L}*|scheiße|arsch\\p{L}*|hure\\p{L}*|nutte\\p{L}*|schlampe\\p{L}*|fotze\\p{L}*|wichs\\p{L}*|besoffen\\p{L}*|betrunken\\p{L}*|jud(?:e|en|in|innen)|jüdisch\\p{L}*|moslem\\p{L}*|muslim\\p{L}*|folter\\p{L}*|bombe\\p{L}*|erhäng\\p{L}*|gehängt|erstoch\\p{L}*|erschoss\\p{L}*|verdammt\\p{L}*|bastard\\p{L}*|prostituiert\\p{L}*|droge\\p{L}*|abtreib\\p{L}*'),
  fr: words('tu(?:er|é|ée|és|ées|ai|a|eur|eurs|euse|erai|era|ait|aient)|suicid\\p{L}*|assassin\\p{L}*|meurtr\\p{L}*|cadavre\\p{L}*|viol(?:er|é|ée|ée?s|eur|eurs)?|nue?s?|bais(?:er|é|ée|ait)|merd\\p{L}*|put(?:e|es|ain|ains)|salop\\p{L}*|connard\\p{L}*|connass\\p{L}*|cons?|conne\\p{L}*|encul\\p{L}*|bite|bites|chatte|cul|foutre|bordel\\p{L}*|ivre\\p{L}*|soûl\\p{L}*|saoul\\p{L}*|juifs?|juives?|musulman\\p{L}*|tortur\\p{L}*|bombe\\p{L}*|pend(?:u|ue|us)|poignard\\p{L}*|prostitu\\p{L}*|bâtard\\p{L}*|drogue\\p{L}*|sexes?|avort\\p{L}*'),
  it: words('uccid\\p{L}*|uccis\\p{L}*|ammazz\\p{L}*|assassin\\p{L}*|omicid\\p{L}*|suicid\\p{L}*|cadaver\\p{L}*|stupr\\p{L}*|violent(?:ata|ato|are)|nud[oaie]|sesso|sessual\\p{L}*|cazz\\p{L}*|merd\\p{L}*|puttan\\p{L}*|troi[ae]|stronz\\p{L}*|fottut\\p{L}*|fotter\\p{L}*|vaffancul\\p{L}*|culo|fig[ah]\\p{L}{0,2}|coglion\\p{L}*|bastard\\p{L}*|ubriac\\p{L}*|ebre[oiae]|musulman\\p{L}*|tortur\\p{L}*|bomb[ae]|impicc\\p{L}*|accoltell\\p{L}*|pugnal\\p{L}*|prostitut\\p{L}*|maledett\\p{L}*|drog[ah]\\p{L}*|abort\\p{L}*'),
  zh: anywhere('杀|自杀|谋杀|凶手|尸体|屍體|殺|強姦|强奸|强暴|裸|性交|做爱|做愛|性感|妓|婊|操你|他妈|他媽|狗屎|屁股|混蛋|王八|喝醉|醉鬼|酒鬼|犹太|猶太|穆斯林|希特勒|纳粹|納粹|恐怖分子|恐怖主义|恐怖主義|普京|川普|特朗普|炸弹|炸彈|酷刑|绞死|上吊|毒品|吸毒|强盗|堕胎|墮胎'),
  ja: anywhere('殺|自殺|死体|遺体|レイプ|強姦|裸|セックス|性交|性的|エロ|売春|娼婦|くそ|クソ|糞|畜生|ちくしょう|ちんこ|まんこ|尻|おっぱい|酔っ|酔い|ユダヤ|イスラム教|ムスリム|ヒトラー|ナチ|テロ|プーチン|トランプ大統領|爆弾|拷問|首を吊|絞首|刺さ|麻薬|中絶|馬鹿野郎|ばかやろう'),
  ar: words('[وفبلك]?(?:ال)?(?:قتل\\p{L}*|يقتل\\p{L}*|اقتل\\p{L}*|تقتل\\p{L}*|قاتل\\p{L}*|انتحر\\p{L}*|انتحار\\p{L}*|جثة|جثث|اغتصب\\p{L}*|اغتصاب|عاري\\p{L}*|عراة|جنس|جنسي|عاهر\\p{L}*|شرموط\\p{L}*|خراء?|لعنة|تبا|سكران\\p{L}*|سكارى|ثمل\\p{L}*|يهود\\p{L}*|هتلر|نازي\\p{L}*|ارهاب\\p{L}*|إرهاب\\p{L}*|بوتين|ترامب|قنبلة|قنابل|تعذيب|شنق\\p{L}*|طعن\\p{L}*|مخدرات|كافر|كفار|إجهاض|اجهاض|داعش)'),
}

/** Whether a sentence of this language had better stay away from lessons. */
export const unsuitable = (text: string, lang: string): boolean => EVERYWHERE.test(text) || !!LISTS[lang]?.test(text)
/** Languages with a list of their own. */
export const FILTERED = Object.keys(LISTS)
