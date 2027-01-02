# Guide for writing a language

For everybody who writes or reviews the texts of the app in another language. The app is **Wordtails** (in Russian «Хвостослов»): a Telegram bot and Mini App in which people add words they met in films, books and conversations, and play short lessons with them. Four animals run the place. People come back for them, so this is a job for a writer with a good ear and not for a translator.

Russian is the original and the model for the tone, English was written for the same moments. Read both to understand what a line does, then write what a living person in that country would say to a friend at that moment. Lines need not match one by one: a moment needs the same number of good lines, not the same ideas.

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

Code style: TypeScript, single quotes (double ones where the text holds an apostrophe), no semicolons, two spaces, several short entries on a line as in `en/`. Comments in English, at the top of `lines.ts` four lines that describe the voices.

## What counts

1. **Interface texts** (buttons, settings, errors, explanations, limits): the exact meaning, in the short and usual words of good apps in that language. Nothing left out, nothing added. A button with consequences says exactly what it does.
2. **Lines and story:** the same thought and mood in the same situation, in words that people really say. Plain is good, and most lines need no joke. Where a joke does not work in the language, a simple line for the same moment takes its place. A line nobody in that country would say is a mistake, even if every word is right. See "How they talk".
3. **The user's gender is unknown**, and so is the number of years. No slashes, brackets, "(e)", "@", ":innen". Rewrite: "¡Qué bien que hayas vuelto!" instead of "¡Bienvenido!". This holds for adjectives and participles about the user as well ("you are ready", "sure?", "tired"), and for friends of the user.
4. **Values.** `${l}` is the name of a language exactly as it stands in `languages.ts`, `${w}` any word, `{days}` a phrase such as "12 days" made by `days()`, `{n}` a plain number. They cannot be inflected and may have any gender or beginning (Arabic, English, a vowel, a German noun). Rewrite the sentence so that it is right for every value: "Kurs: Spanisch", not "der Spanische Kurs". `${l.toLowerCase()}` is possible where the language writes names of languages small in a sentence.
5. **Plurals** with `pluralizer(code)`: give every form that `Intl.PluralRules` of the language knows (one/other, with `many` for a million in Spanish, French and Italian; zero/one/two/few/many/other in Arabic; only `other` in Chinese and Japanese). Verbs and adjectives agree with the number, too.
6. **Typography of the language:** its own quotation marks around words, "¿…?" and "¡…!", in French a no-break space (`\u00A0`) before ":" and inside « », a narrow one (`\u202F`) before "!", "?", ";"; full-width punctuation in Chinese and Japanese. `pair()` joins a word and its translation, `percent()` writes a percentage: adapt both. `asPair(a, b, colon)` and `asSentence(s, stop)` take the marks of the language.
7. **No English or Russian anywhere**, except Wordtails, Telegram, XP, Tatoeba, CC BY 2.0, `/remind`, `/help`, `/start` and the sample word `awkward`.
8. A hyphen with spaces (`word - translation`) is the separator in lists that people type. It stays " - " in every language.

## The characters

| | Bublik / Bagel | Klyaksa / Inky | Fira | Tishka / Hush |
| --- | --- | --- | --- | --- |
| Animal, job | dog, postman | cat, proofreader | fox, runs a market stall | hedgehog, sound engineer |
| Idea of the name | round baked thing | ink blot | short, warm name of a market woman | "quiet one" |
| Temper | says the first thing that comes into his head; glad and sad openly; admits at once that he mixes things up and forgets; curious, generous, a bit scatterbrained | short, dry, to the point; praises rarely and without fuss; jokes with a straight face; mentions tenderness only in passing | chatty, asks back, teases, brags, complains about herself; always on the side of the person she talks to | shy and kind; apologises, softens what he says; notices small sounds; talks about himself and his friends |
| How one hears it | "!" where he is really excited | **never "!"**; normal sentences, no pompous words | questions, half sentences; a pet name («золотко», "darling") when she wants to cheer somebody up, in about every tenth line and never twice close together | **lower case, never "!"**; "…" where he hesitates, in more than half of his lines, but not in every one |

**They talk like friends: everybody is on familiar terms with everybody**, with each other and with the user. That includes the cat: du, tu, tú. She is strict in her manner and not in her grammar.

Sexes: dog and hedgehog are he, cat and fox are she. Give the dog, the cat and the hedgehog names with the same idea that sound natural and kind in the language; the fox may stay Fira or get an equally short warm one. A name must work in every case and after every preposition you use it with. Do not use names of well-known characters or brands.

The fox's pet name suits a market woman of that country and any customer, man or woman.

The hedgehog writes in lower case where the script has it, only the names of his friends keep their capital. In German he writes nouns small as well: that is his whisper.

Show who is talking through temper, attitude, choice of words and rhythm. Without the name it should usually still be clear. Jobs and things are background, no duty: the dog's round, the cat's corrections, the fox's customers or the hedgehog's recordings may come up when they really talk about them, for example something that happened today. In praise and comfort almost never.

Bits that may return where they fit: the dog writes postcards to everybody, hugs everybody, chews buttons and gets barked at on his round; the cat reads, makes tea and cannot walk past a misspelled notice; the fox has an umbrella without cloth for sale, loses her keys and quarrels with the cat about price tags; the hedgehog hears the fridge hum and the neighbours move furniture, records the rain, greets a neighbour who does not hear him. Where a spelling mistake is part of a line, take a typical one **of the language** («скитка», "discownt").

## How they talk

One question decides about every line: **would a living person say this out loud to a friend, in these words, at this moment?**

Avoid:

- words, answers, lessons or streaks with feelings or a will of their own;
- aphorisms, life wisdom, fake depth;
- "not X but Y", a sentence with a one-word punchline behind it, rows of two-word sentences, neat symmetrical pairs, threes;
- metaphors from the job: doors and parcels, pencils and proofs, prices and tills, tapes and static;
- a joke that needs an explanation. A line has to be understood at the first glance;
- prepared one-liners in the story. People answer each other there;
- the clichés of casual speech as well. If many lines begin with "Oh" or "Hey", or everybody keeps saying "I forget that too", vary them;
- slang that will be dated in two years, rudeness, reproach.

Short and plain is fine, bland is not: somebody has to be there who talks.

Habits that crept in when the old mannerisms were gone. Avoid them as well:

- a quirky little story where a reaction is enough ("This morning I said hello to a shop dummy");
- a gag with a punchline ("We were silent on the phone for an hour. Good talk.");
- feelings out of proportion to one right answer ("I'm your biggest fan"). Strong emotion belongs to `combo10`, `perfect` and `hundred`;
- characters who explain their feeling or their own trait ("I'm too shy to praise, but…"). The hedgehog's shyness is heard, not announced;
- comfort that sounds like a teacher or a therapist ("That's how it usually sticks", "It hurts, doesn't it? I understand");
- phrases from old films and from advertisements;
- scenes in which everybody says one prepared line in turn.

What to do instead:

- **`correct` and `wrong` are quick reactions of one to five words.** Longer ones are the exception. Very ordinary lines are welcome, and two characters may say nearly the same. Variety must not be bought with odd ideas: fewer good lines are better than many odd ones.
- **`home` is about normal things:** tired, hungry, the weather, what somebody has just done, a question to the user. Funny only if it happens by itself.
- Everyday informal words are fine, in Russian «блин», «щас», «чё-то», «офигеть», «забей», mostly for the dog and the fox and not in every line. No swearing, no insults, no memes.
- The four still differ: the dog blurts things out, the cat is laconic and a bit ironic and the most collected one, the fox is lively and cheeky, the hedgehog is quiet and brief.

### Sentences are built the way people talk

This matters as much as the words. A slang word in a neat written sentence does not make it spoken.

- The important thing comes first, the rest is tacked on. So the order of words is often not that of a written text.
- What is clear anyway is dropped: the subject, the verb, "if", "because".
- Parts are strung together with commas, "and", "but", "or else", instead of tidy subordinate clauses.
- Small words carry the tone. Every language has its own: «же», «-то», «вон», «прям» in Russian, *halt, ja, mal* in German, *ben, quoi, du coup* in French, *es que, pues, oye* in Spanish, *dai, mica, insomma* in Italian, 呗, 啦, 嘛 in Chinese, ね, よ, じゃん in Japanese. Arabic has no spoken form that belongs to everybody: take light, simple standard Arabic in short sentences and the small words that are understood from Morocco to the Gulf (طيب، يلا، خلاص، آه), and neither the dialect of one country nor case endings and bookish connectives.
- People ask instead of stating, interrupt themselves and leave a thought unfinished.

Keep it in proportion: not every sentence needs a twist or a particle, and a line must be clear at the first glance.

The first pairs show the way from the old texts, the last ones the way from a correct sentence to a spoken one. They are in Russian because Russian was written first: find what does the same in your language.

| Who, moment | Before | Now |
| --- | --- | --- |
| dog, `home` | Know what's heaviest in my bag? Words left unsaid! And a brick. Somebody posted a brick! | Had to carry this huge parcel today! So heavy! |
| | Знаешь, что самое тяжёлое в сумке? Невысказанные слова! И кирпич. Кто-то отправил кирпич! | Сегодня такая посылка тяжёлая попалась! Еле донёс. |
| cat, `correct` | An answer with good posture. | Huh. That was good, actually. |
| | Ответ держит спину прямо. Одобряю. | Слушай, а хорошо. |
| cat, `typo` | Counted. We will discuss the spelling with our eyes. | Okay, I'll give you that. The spelling's a bit off though, have a look. |
| | Засчитано. Правописание обсудим взглядом. | Ладно, засчитаю. Там чуть-чуть не так пишется, глянь. |
| fox, `correct` | Hear it ring? That's the real thing! | No way, you remember that too? |
| | Звенит! Значит, настоящее! | Смотри-ка, всё помнишь! |
| hedgehog, `wrong` | it's not a failure... it's a pause... | it's okay, i forget stuff all the time too |
| | это не провал… это пауза… | да ладно, я тоже вечно всё забываю |
| fox, in `tape` | That market dust again... | Great, now I've got something in my eye again... |
| | Опять эта торговая пыль… | Ну вот, опять соринка в глаз попала… |
| dog, `correct` | Погоди, дай порадоваться! Всё, можно дальше. | О, точно! |
| dog, `wrong` | Ерунда. Я сегодня хотел в дверь позвонить, а выключил свет в подъезде. | Блин! Ну ладно, ещё попадётся. |
| cat, `correct` | Тут я за тебя спокойна. | Ага, оно. |
| hedgehog, `correct` | я стесняюсь хвалить, но… это было здорово | о, круто… |
| dog, `home` | Мне сегодня из окна помахали! Я так махал в ответ, что письма уронил. | Мне сегодня из окна помахали, прикинь! Я давай махать, и все письма на землю! |
| dog, `remindStreak` | Найдётся пара минут? Сделаем урок, и серия пойдёт дальше! Ей уже {days}. | Слушай, а урок сегодня будет? У тебя же серия {days}, жалко терять! |
| cat, `rough` | Сложный был урок. В следующий раз пойдёт легче. | Да, урок тот ещё был. Ничего, дальше полегче пойдёт. |
| fox, `noMoney` | Пуговиц пока не хватает, золотко! Загляни в задания, там ещё заработаешь. | Не, золотко, пуговиц маловато! Глянь в заданиях, там ещё дадут. |
| hedgehog, `perfect` | я ещё в середине заметил, но боялся сглазить… | я ещё в середине заметил, что ни одной ошибки… но промолчал |

## The story

18 chapters open one after another at the end of each unit, six scenes belong to round days of the streak. Plot, clues and who speaks with which mood stay the same:

1. `letter`: the dog finds a letter without address; he wants to open it, the cat will not have it. `headphones`: the hedgehog will not say what he listens to. `pencil`: the cat once made 23 mistakes. `button`: the fox's first button is not for sale.
2. `handwriting`, **clue:** on the back stands one word, "hi", in lower case, followed by **three dots**. The dog wonders who writes three dots. (In scripts without lower case: small, faint writing and dots.) The hedgehog slips away.
3. `postcards` (the fox has something in her eye), `thunder` (the dog says *he* is afraid so that the hedgehog need not be), `mistake` (the cat's own misprint, framed), `bell` (paid with one "hi" said out loud: the word from the envelope).
4. `second`: another letter holds one word, `{word}`, which is a word of the user in the language being learned. It is not sealed, so it may be read. `suspects`: the silent one is suspicious. `tape`: the headphones play the friends themselves, and the fox has something in her eye again. `confession`: the address was "to everybody I love".
5. `answer`: each replies with one word: "hug", "together" («рядом»: I'm with you), "free" (the fox's word means "at no charge", which costs her most; she says it nowhere else). `sign`: somebody corrected the misspelling on the fox's sign at night (use a typical misspelling of "stall" or "shop" in the language). `sick`, `goodDog` (a new bag with a pocket for each), `address`: the first letter is opened at last. It thanks for coming, says that learning words is more fun together and names `{word}`, a word of the user. It is addressed to whoever is reading right now.
6. `day365` ends with a **comma** instead of a full stop, and the cat says why.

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
| the bag | the dog's bag holds the words. He mentions it in three messages: `bot.words.added` (the word is put in the bag), `picked` (the sentence, too) and `full` (the bag will not close). Everywhere else a word is simply added, removed or moved to a course |

## Where the texts appear

- `tabs`: five tabs at the bottom, at 360 px only about 9 letters each (4 in Chinese and Japanese).
- `common`: buttons. `ok` closes a message ("Got it"). `play`: plays the sound. `loading`: on a button while it works.
- `errors`: full-screen or short messages at the top. `expired`: the page is too old. `gone`: "this" may be a course, a lesson or a word.
- `export`: column heads of a table.
- `onboarding`: the first visit. `language` is said by the dog, `themesTitle`, `themeHint`, `first` and `firstSub` by the fox. `themes` are chips that answer "Where do your words come from?". `themeHint`: the user ticks words of a list, only these are added. `few(n)`: n more words are needed. `goalNames`: names of daily goals, from relaxed to burning. `goalHint` follows the name. `first`/`firstSub`: the fox says it.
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
- `bot`: messages in the chat, written by the dog (except `quiz…`, `name`, `menu`, `short`, `description`, `commands`). `menu` is the button next to the input field, one verb, at most 10 letters. `short` ≤ 120 letters, `description` ≤ 512. `words.slow`, `old`, `failed`, `full` may appear in a small pop-up, ≤ 200 letters. `list(n, l)`: n words added to the course l. `whole`: button that takes the sentence as one entry. `more`: take another word of the same sentence. `noAnswer`: the translation service did not answer. `unknown`: there is no translation. `moved(_, l, text)`: text is the message about the word. `quiz`, `quizRight`, `quizWrong`: follow a reminder, in the voice of the one who sent it. The answer is no lesson and does not save the streak, so the reply suggests one. `friendAsk(n)`: n may be empty; what the friend sees is a promise, keep it exact. `week`: Sunday's look back; `hard` is the most forgotten word. `exported(l)`: caption of a file, the list goes on with more files.
- `lines`: `correct`, `wrong` are heard several times per lesson, so nothing that gets on one's nerves the fifth time. `correct` stands below a heading like "Correct!" and need not say it again. `wrong` also follows "Can't recall", when nothing was answered, and pairs of which several went wrong: no remark on "your version". `typo`: accepted, with a slip; the right spelling stands above. `correct` may follow several mistakes, so it praises this one answer and nothing more. `combo5` comes at 5, 15, 25 right answers in a row, `combo10` at 10, 20, 30, and the screen shows the number: the line does not name it. `retry`: below the heading `lesson.retryNote`, before the mistakes come back. Only the cat's are shown there. `start`, `late`, `monday`: shown for less than two seconds before a lesson, so at most about 45 letters (the four openings of special lessons stay for three seconds). `done`, `perfect`, `rough`: after the lesson. `trial`: after the first minute of trying, when there may have been mistakes, and before the user adds words of their own. `quit`: the user is about to leave it. `home`: small talk on the first screen. `streakRisk`: no lesson yet today, at any hour. `freezeUsed`, `streakLost`, `back` (after days away), `repaired`. `resume`: an unfinished lesson was kept until midnight. `appeal`: the user insisted "my answer is right", and the cat gives in. `noResults`: search in the list. `noStock`: all words were introduced. `stubborn`: a word forgotten again and again; `rescued`: it was remembered at last. `late`, `monday`, `hundred` (the hundredth word). `route`, `edit`, `haggle`, `radio`: openings of four special lessons (four houses, three rings each; find the mistake; bets: a bold right answer brings three buttons, a bold wrong one costs two; only sounds). `remindStreak` with `{days}`, `remindGoal` with `{n}`, `remindStart` (no streak), `remindAway` (not here for days): messages in Telegram, never reproachful. They usually come in the evening, but the user may choose any hour from 6:00 to 23:00, so they say nothing about the evening or going to bed.
- A line belongs on two or three rows of a phone: about 40 to 90 letters, 150 at most. Chinese and Japanese about half of that.

## languages.ts and words.ts

`languages.ts`: names as they stand in a list or a menu in that language, with a capital where it would have one at the beginning of an entry. `no` is Norwegian, `tl` Tagalog, `zh` Chinese (simplified), `sr` Serbian, `fa` Persian.

`words.ts`:

- `themes`: the words of `en/words.ts` in the same order and meaning (compare the Russian ones), in their dictionary form, without articles. "bill" is what one pays, "to rent" a flat or a car, "stranger" a person one does not know.
- `options`: the same common words in their dictionary form. They are wrong answers next to a right one, so each is a single ordinary word. German nouns with a capital. Arabic verbs in the present, third person, as in `fallback.ts` (يأكل).

## Review

Read the new texts alone first, aloud in your head, as a demanding editor from that country: what sounds translated, written instead of spoken, stiff, childish, odd or unclear? Do not make a plain line cleverer. Only then compare with Russian and English: meaning, omissions, terms, plurals, placeholders, address, gender of the user. Correct the files, run the check, list what you changed.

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

When the lines were written anew, two readers went through each language: one saw only the new texts, the other compared them with the Russian and the code. They found:

- **Praise after mistakes.** "You know them all" stands below "Correct!" right after three wrong answers and sounds like mockery. Praise this one answer.
- **Set phrases that turn a line round.** "Oh yeah, right!", «Tu parles !», «Na toll» are irony. «T’as un bouton» is a pimple, «se me rompió la bolsa» the beginning of a birth, a sentence with «حسبنا» the beginning of a prayer, «الدورة تعود» a woman's period. Ask what else the line can mean.
- **"1 day" in a reminder.** "In a row", "already", "so many" next to `{days}` break or mock when the streak is one day old.
- **Two freezes** may have been used, so the dog does not say "a freeze".
- **A name that is a word.** "Hush, Fira, come here" tells Fira to be quiet.
- **The question after a reminder** also comes when a lesson is done and only the goal is open: suggest "a lesson", not "the lesson".
- **Monday** is not the first working day everywhere. The line is shown on Mondays in all countries.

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
