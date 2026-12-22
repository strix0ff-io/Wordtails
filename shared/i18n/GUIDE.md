# Guide for writing a language

For everybody who writes or reviews the texts of the app in another language. The app is **Wordtails** (in Russian «Хвостослов»): a Telegram bot and Mini App in which people add words they met in films, books and conversations, and play short lessons with them. Four animals run the place. Their charm is what people come back for, so this is a job for a writer and not for a translator.

Russian is the original, English was written by the same author. Read both to understand what a line does, then write what a witty native author would write for that moment.

## Files of a language

`shared/locales/<code>/`, with the same exports as in `ru/` and `en/`:

| File | Content | Type |
| --- | --- | --- |
| `ui.ts` | interface, bot messages | `export const ui: Dict` (see `en/ui.ts`, `i18n/types.ts`) |
| `lines.ts` | what the characters say | `export const lines: Lines`. One file is enough: it holds what `ru/lines.ts` and `ru/lines-more.ts` hold together |
| `story.ts` | 24 scenes | `export const story: Story` |
| `languages.ts` | names of the 60 course languages | `export const languages: Record<string, string>` |
| `words.ts` | words for teaching into this language | `export const teaching: Teaching` |
| `index.ts` | puts them together | exists already |

`node scripts/check-locale.ts <code>` lists missing strings, lost values, broken rules of voice and limits. `--plurals` prints every text with the numbers 0, 1, 2, 3, 5, 11, 21, 100 and 1000: read all of it. `--read` prints all texts of the interface as people see them.

Code style: TypeScript, single quotes (double ones where the text holds an apostrophe), no semicolons, two spaces, several short entries on a line as in `en/`. Comments in English, at the top of `lines.ts` four lines that describe the voices, with the form of address of each.

## What counts

1. **Interface texts** (buttons, settings, errors, explanations, limits): the exact meaning, in the short and usual words of good apps in that language. Nothing left out, nothing added. A button with consequences says exactly what it does.
2. **Lines and story:** the same thought and effect in the same situation. Keep a joke if it works; replace a pun or an idiom that does not by one that fits the character and the moment. Merely correct is not good enough. A line nobody in that country would say is a mistake, even if every word is right.
3. **The user's gender is unknown**, and so is the number of years. No slashes, brackets, "(e)", "@", ":innen". Rewrite: "¡Qué bien que hayas vuelto!" instead of "¡Bienvenido!". This holds for adjectives and participles about the user as well ("you are ready", "sure?", "tired"), and for friends of the user.
4. **Values.** `${l}` is the name of a language exactly as it stands in `languages.ts`, `${w}` any word, `{days}` a phrase such as "12 days" made by `days()`, `{n}` a plain number. They cannot be inflected and may have any gender or beginning (Arabic, English, a vowel, a German noun). Rewrite the sentence so that it is right for every value: "Kurs: Spanisch", not "der Spanische Kurs". `${l.toLowerCase()}` is possible where the language writes names of languages small in a sentence.
5. **Plurals** with `pluralizer(code)`: give every form that `Intl.PluralRules` of the language knows (one/other, with `many` for a million in Spanish, French and Italian; zero/one/two/few/many/other in Arabic; only `other` in Chinese and Japanese). Verbs and adjectives agree with the number, too.
6. **Typography of the language:** its own quotation marks around words, "¿…?" and "¡…!", in French a no-break space (`\u00A0`) before ":" and inside « », a narrow one (`\u202F`) before "!", "?", ";"; full-width punctuation in Chinese and Japanese. `pair()` joins a word and its translation, `percent()` writes a percentage: adapt both. `asPair(a, b, colon)` and `asSentence(s, stop)` take the marks of the language.
7. **No English or Russian anywhere**, except Wordtails, Telegram, XP, Tatoeba, CC BY 2.0, `/remind`, `/help`, `/start` and the sample word `awkward`.
8. A hyphen with spaces (`word - translation`) is the separator in lists that people type. It stays " - " in every language.

## The characters

| | Bublik / Bagel | Klyaksa / Inky | Fira | Tishka / Hush |
| --- | --- | --- | --- | --- |
| Animal, job | dog, postman, "delivers the words" | cat, proofreader, "catches mistakes" | fox, runs a market stall | hedgehog, sound engineer, "only whispers" |
| Idea of the name | round baked thing; he smells of it | ink blot (she hunts blots) | short, warm name of a market woman | "quiet one" |
| Temper | overjoyed, measures life in parcels, doors, stamps, paws | dry, formal, precise; tenderness only by accident | haggles, pities, boasts, flatters; generous beneath it | shy, kind, hears what nobody hears |
| Talks | short cries, nearly every line with "!" | complete short sentences. **Never "!"** | lively, rhetorical questions, "!" often; **a pet name for everybody** («золотко», "darling") | whispers: **begins in lower case, trails off with "…", never "!"** |
| To the user | informal | **formal** where the language has it, otherwise by tone | informal | informal, small |
| Props | bag, cap, stamps, tail, biscuits | red pencil behind the ear, glasses, tea, dictionary, bookmark | till, buttons, awning, price tags | headphones, tape, mixing desk, plant, fridge humming in A flat |

Sexes: dog and hedgehog are he, cat and fox are she. Give the dog, the cat and the hedgehog names with the same idea that sound natural and kind in the language; the fox may stay Fira or get an equally short warm one. A name must work in every case and after every preposition you use it with. Do not use names of well-known characters or brands.

The fox's pet name suits a market woman of that country and any customer, man or woman. One main one, perhaps a second for variety.

The hedgehog writes in lower case where the script has it, names of friends excepted if it looks wrong. In German he writes nouns small as well: that is his whisper.

The cat treats user and friends with the same distance ("vous", "usted", "Sie", "Lei") from the first line to the last, also in the story. The others are on familiar terms with everybody.

### Running jokes

- The dog ate or chews buttons; was bitten by a word; once delivered a cake to the wrong address; writes postcards to everybody.
- The cat lies down on misspelled texts; claims not to be moved; a purr that "nobody heard". Her jokes about spelling need a typical misspelling and a letter or sign **of the language** («извените», "definately"; the soft sign, the silent "k"). Find the ones that people of that country smile about.
- The fox sells an umbrella without cloth, a left mitten twice; the next stall said you would never make it; she cries "because of onions" or "market dust".
- The hedgehog records silence, snow, the dog yawning; greets a letterbox.
- "It is a secret and a record." "Not for sale." "Change is not given."

## The story

18 chapters open one after another at the end of each unit, six scenes belong to round days of the streak. Plot, clues and who speaks with which mood stay the same:

1. `letter`: the dog finds a letter without address. `headphones`: the hedgehog will not say what he listens to. `pencil`: the cat once made 23 mistakes. `button`: the fox's first button is not for sale.
2. `handwriting`, **clue:** on the back stands one word, "hi", in lower case, followed by **three dots**. The dog wonders who writes three dots. (In scripts without lower case: small, faint writing and dots.) The hedgehog slips away.
3. `postcards`, `thunder` (the dog says *he* is afraid so that the hedgehog need not be), `mistake` (the cat's own misprint, framed), `bell` (paid with one "good morning" said out loud).
4. `second`: another letter holds one word, `{word}`, which is a word of the user in the language being learned. `suspects`: the silent one is suspicious. `tape`: the headphones play the friends themselves. `confession`: the address was "to everybody I am fond of".
5. `answer`: each replies with one word: "hug", "here", "free" (the fox's word means "at no charge", which costs her most). `sign`: somebody corrected the misspelling on the fox's sign at night (use a typical misspelling of "stall" or "shop" in the language). `sick`, `goodDog` (a new bag with a pocket for each), `address`: the first letter is opened at last: it is addressed to whoever is reading right now.
6. `day365` ends with a **comma** instead of a full stop. That is the joke of the cat's last line.

A line of the story has fewer than 170 letters, a title at most about 24.

## Words that must be the same everywhere

Decide them first and write them down in a comment at the top of `ui.ts`.

| English | Meaning |
| --- | --- |
| course | all words of one language with their progress |
| unit | a stretch of the path, seven steps |
| path | the winding way of round steps on the first tab |
| lesson, review, sprint, unit finale, chest | the kinds of steps. "Sprint" is against the clock |
| streak | days in a row with a lesson. Use the word known from Duolingo in that language |
| streak freeze | bought in the stall, saves the streak on a missed day. Duolingo's word, too |
| buttons | the currency, **buttons of clothes**, never push buttons. The same word may also mean a push button in the language: then take care where both meet (`shop`, `bot.words.pick` speaks of push buttons) |
| stall | the fox's market stall, a tab |
| wardrobe | clothes for the four |
| quests | daily tasks, a tab. "Quest" is fine only if good apps of that country say so |
| awards | achievements with levels |
| XP | stays XP; `result.xp` is the heading of a tile and may be the local word |
| exercise | one question of a lesson |
| strength | `list.strength`, six steps from "new" to "by heart"; "Holding" is quoted in `ach.learned` |
| the bag | the dog's bag = the word list, in all bot messages |

## Where the texts appear

- `tabs`: five tabs at the bottom, at 360 px only about 9 letters each (4 in Chinese and Japanese).
- `common`: buttons. `ok` closes a message ("Got it"). `play`: plays the sound. `loading`: on a button while it works.
- `errors`: full-screen or short messages at the top. `expired`: the page is too old. `gone`: "this" may be a course, a lesson or a word.
- `export`: column heads of a table.
- `onboarding`: the first visit. `themes` are chips that answer "Where do your words come from?". `themeHint`: the user ticks words of a list, only these are added. `few(n)`: n more words are needed. `goalNames`: names of daily goals, from relaxed to burning. `goalHint` follows the name. `first`/`firstSub`: the fox says it.
- `course.base` is a label before the name of a language: "Translations into: Deutsch". `baseTitle` heads the list to choose from. `due(n)`: after the number of words, "12 to review".
- `path.start`/`open`: the tag above the current step, at most 12 letters. `nodes`: names of steps. `grown`: a label before words that became stronger. `dueTitle(n)`: next to a button "Review" (`practise`), n words are due. `consolidation`: name of a unit without new words. `rename…`: the user may call a unit "Holiday". `resumeGo(n)`: continue with exercise n. `settled`: answers of an abandoned lesson were counted. `passed`: a finished step may be repeated, without rewards.
- `list.term(l)`: label of the input field for the word. `withArticle`: before "der Hund". `known`: asks whether to add another meaning. `soon`: after adding. `asked(n, r)`: n times asked, r times right. `lapses`: times forgotten. `mistakes`: label before wrong answers given. `sort.az`: alphabetical order. `snooze`: no lessons with this word for a month. `unseen`: has not been in a lesson yet. `listHint`: two lines, format of the list. `noTr`: stands in place of a missing translation. `alts`: other accepted answers.
- `lesson.prompts`: headings of exercises, imperative. `trueFalse` has the buttons `yes`/`no` = the translation is right/wrong. `gap`: insert the word into the sentence. `speed`: "before the bell rings". `gotIt`: after reading a new word. `rightShort`: four or more exclamations. `wrong`: heading after a mistake, kind. `answer`, `typo`, `accent` and the like are followed by the right word on the same line. `sure`/`unsure`: two buttons for bets ("You bet!" costs more when wrong); `haggle` in the fox's lines quotes `sure`. `house(n, m)`: in the round of the postman. `onAir`: a small red sign. `pot`: buttons won so far. `quitText` explains that answers are kept until midnight. `again`: a stubborn word is introduced once more. `remember`: heading after "can't recall". `knowIt`: button under a new word. `cantListen`: button "no sound right now".
- `result`: after a lesson. `parts`: follow "+10", in small letters. `xp`, `accuracy`, `time`: heads of three narrow tiles, about 10 letters. `returns(n)`: in how many days the word comes back; 0 today, 1 tomorrow. `home`/`more`: two buttons side by side, 15 letters each, may wrap. `rough`: the lesson was hard. `tired`: only words that were practised today already, so there are few XP. `streakLabel(n)` stands **without** its number below a big one. `compare`: label before words that look alike.
- `quests.sub(t)`: t is made by `hm`, "5 h 20 min left". `finished`: is followed by a number of buttons. `all` quotes the name of an award from `ach.questDays`. `ach`: name and what to do for it.
- `shop.items`: clothes, two or three in a row, short. `party` is a party hat, `wizard` a wizard's hat, `stars`/`hearts` glasses of that shape, `lights` fairy lights as an ornament, `patch` an eye patch. `seasons` describes goods ("winter things"). `windowLeft`: until the window changes. `off`: take off. `need(n)`: n buttons are missing.
- `me`: `streakDays(n)`, `learned(n)`, `friendDays(n)` stand **without** their number next to a big one. `best`: longest streak. `weekdays`: Monday to Sunday, two or three letters.
- `settings`: `themes` are three buttons side by side, about 12 letters each. `reminderText` and `needStart` explain. "Start" is the button that opens a bot in Telegram. Its name in every language stands on Telegram's own platform: translations.telegram.org/<code>/ios/private_chats/Bot.Start. Where there is none, describe the button instead of guessing.
- `streak.stillKnow(n, m)`: of m words, n are still remembered. `waiting(n)`: n words are due. `lost`: below the number of days. `freezes(n)`: in stock.
- `bot`: messages in the chat, written by the dog (except `name`, `menu`, `short`, `description`, `commands`). `menu` is the button next to the input field, one verb, at most 10 letters. `short` ≤ 120 letters, `description` ≤ 512. `words.slow`, `old`, `failed`, `full` may appear in a small pop-up, ≤ 200 letters. `list(n, l)`: n words added to the course l. `whole`: button that takes the sentence as one entry. `more`: take another word of the same sentence. `noAnswer`: the translation service did not answer. `unknown`: there is no translation. `moved(_, l, text)`: text is the message about the word. `quiz`: follows a reminder. `friendAsk(n)`: n may be empty; what the friend sees is a promise, keep it exact. `week`: Sunday's look back; `hard` is the most forgotten word. `exported(l)`: caption of a file, the list goes on with more files.
- `lines`: `correct`, `wrong` are heard several times per lesson, so nothing that gets on one's nerves the fifth time. `typo`: accepted, with a slip. `combo5`, `combo10`: so many right in a row. `retry`: mistakes come back at the end of the lesson. `done`, `perfect`, `rough`: after the lesson. `quit`: the user is about to leave it. `home`: small talk on the first screen. `streakRisk`: no lesson yet today, in the evening. `freezeUsed`, `streakLost`, `back` (after days away), `repaired`. `resume`: an unfinished lesson was kept until midnight. `appeal`: the user insisted "my answer is right", and the cat gives in. `noResults`: search in the list. `noStock`: all words were introduced. `stubborn`: a word forgotten again and again; `rescued`: it was remembered at last. `late`, `monday`, `hundred` (the hundredth word). `route`, `edit`, `haggle`, `radio`: openings of four special lessons (four houses, three rings each; find the mistake; bets: a bold right answer brings three buttons, a bold wrong one costs two; only sounds). `remindStreak` with `{days}`, `remindGoal` with `{n}`, `remindStart` (no streak), `remindAway` (not here for days): evening messages in Telegram, never reproachful.
- A line belongs on two or three rows of a phone: about 40 to 90 letters, 150 at most. Chinese and Japanese about half of that.

## languages.ts and words.ts

`languages.ts`: names as they stand in a list or a menu in that language, with a capital where it would have one at the beginning of an entry. `no` is Norwegian, `tl` Tagalog, `zh` Chinese (simplified), `sr` Serbian, `fa` Persian.

`words.ts`:

- `themes`: the words of `en/words.ts` in the same order and meaning (compare the Russian ones), in their dictionary form, without articles. "bill" is what one pays, "to rent" a flat or a car, "stranger" a person one does not know.
- `options`: the same common words in their dictionary form. They are wrong answers next to a right one, so each is a single ordinary word. German nouns with a capital. Arabic verbs in the present, third person, as in `fallback.ts` (يأكل).

## Review

Read the translation alone first, aloud in your head, as a demanding editor from that country: what sounds translated, stiff, childish, wrong or not funny? Only then compare with Russian and English: meaning, omissions, terms, plurals, placeholders, address, gender of the user. Correct the files, run the check, list what you changed.

## What the check of the seven languages taught

Each language was read by a native-style editor with the originals and by a blind reader who had only the translation and wrote down in English what every text says. The blind reading found what the others had missed. No human native speaker has read the texts; open questions are in `NATIVE_CHECK.md`.

- **Read a text without its key.** "Aperçu" (glimpsed) is "Preview" in every app, تثبيت is "Install", "Enough for today" said as "today suffices" is no button. Write the word in the meaning it has on a phone.
- **A neighbour changes a word.** الأحاديث beside "books" are the sayings of the Prophet, "una serie" beside "films" is a TV series, おたがいさま after an absence is a reproach.
- **Who acts?** "Let us try again", "one can send it again" and "it was not loaded" leave people waiting. If the user has to do something, tell the user.
- **Gender-neutral is no excuse for stiff.** Arabic instructions use the short imperative that WhatsApp and Google use.
- **A condition is not a result.** "A day counts when both have practised" must not be readable as "every day with a lesson counts for each".
- **The number 1.** Read every text with 1: "all 1 of them", "the first ones come up" and "in a row" break. A number with a full stop is an ordinal in German ("2. Die ersten").
- **One message for two situations** has to be true in both: `friendBusy` is sent when either of the two has a partner.
- **Links live two weeks from their creation**, not from now.
- **Evening** is 19:00 or later: 夜, not 夕方. Midnight is "twelve o'clock at night", 夜里十二点, not 半夜.
- No betting words in Arabic, no dog meat near a dog, no "fox spirit", no "do it quietly" at night.

### Fixed terms

| | es | de | fr | it | zh | ja | ar |
| --- | --- | --- | --- | --- | --- | --- | --- |
| streak | racha | Streak | série (de jours) | serie (di giorni) | 连胜 | 連続記録 | السلسلة |
| streak freeze | protector de racha | Streak auf Eis, Eistag | gel de série | salvaserie | 连胜激冻 | 連続記録フリーズ | تجميد السلسلة |
| daily goal | meta diaria | Tagesziel | objectif du jour | obiettivo del giorno | 每日目标 | 今日の目標 | هدف اليوم |
| course, unit | curso, unidad | Kurs, Etappe | cours, unité | corso, unità | 课程, 单元 | コース, ユニット | دورة, وحدة |
| quests | retos | Aufträge | quêtes | missioni | 任务 | クエスト | المهام |
| stall | puesto | Bude | échoppe | bottega | 小摊 | 屋台 | الدكان |
| buttons (money) | botones | Knöpfe | boutons | bottoni | 纽扣 | ボタン | أزرار |
| points | XP | XP | XP | XP | XP | XP | XP |
| strength, six levels | Nueva, Conocida, En proceso, Afianzada, Sólida, De memoria | Neu, Bekannt, Prägt sich ein, Sitzt, Felsenfest, Auswendig | Nouveau, Déjà vu, S’installe, Tient bon, Solide, Par cœur | Nuova, Già vista, Si ambienta, Salda, Fortissima, A memoria | 新词, 面熟, 渐熟, 站稳, 牢固, 烂熟于心 | 新顔, 顔見知り, 覚えかけ, 定着, しっかり定着, 完璧 | جديدة، مألوفة، تترسّخ، ثابتة، قوية، عن ظهر قلب |
| "Start" in Telegram | Iniciar | Starten | Démarrer | Avvia | 开始 | 開始 | بدء |
| instructions | tú imperative | du imperative | tu imperative | tu imperative | bare verb | 〜ましょう, です・ます | short imperative (اكتب) |
| buttons | infinitive | infinitive | infinitive | imperative | bare verb | noun, dictionary form | verbal noun (حذف) |
