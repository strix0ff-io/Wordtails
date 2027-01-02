# Development

## Commands

```
npm test              # all checks, without internet access
npm run typecheck
npm run build
npm run dev:server    # http://localhost:8790/?dev=1
```

These commands need the packages: `npm start` installs them, `npm ci` does it without starting the app. `dev:server` also needs a build.

`dev:server` lets you open the app in an ordinary browser without Telegram. It's a separate file, a separate port on this computer only and a separate database, `data-dev/`. The production server doesn't contain this way in.

Useful scripts:

- `node scripts/measure.ts` measures how long phrases take and whether somebody else's list gets in the way of the others;
- `node scripts/tour.ts ru` goes through the first visit and takes screenshots into `shots/`;
- `node scripts/screens.ts de 360 700 dark` opens all screens in one language and looks for text that doesn't fit;
- `node scripts/full.ts ru ar` plays several days in two courses and compares the numbers;
- `node scripts/corners.ts ru` checks the keyboard, a lost connection, the stall, editing words;
- `node scripts/form.ts ru dark` enters several words in a row, restores a draft, breaks off requests and writes words with the keyboard instead of letters;
- `node scripts/chat.ts ru de "I'm here"` shows what the bot will answer to a message (with the course `de` open), without the real Telegram;
- `node scripts/check-public.ts` checks the public address with a real signature;
- `node scripts/render-art.ts` draws the bot's pictures again;
- the scripts in `scripts/readme/` make the pictures of the README again, see below.

## Structure

- `shared/`: rules common to the server and the client. Checking answers, the schedule (FSRS), the streak, building lessons, rewards, the common parts of the texts, the texts themselves in `shared/locales/`.
- `server/`: HTTP, the SQLite database, speech, suggestions, the bot.
- `client/`: the interface in Preact, the characters in `client/src/characters/`.
- `scripts/`: the supervisor, the start commands, checks.

## Interface languages

All texts of one language are in one folder, `shared/locales/<code>/`:

| File | What's in it |
| --- | --- |
| `ui.ts` | the interface and the bot's messages |
| `lines.ts` | what the characters say |
| `story.ts` | the scenes of the story |
| `languages.ts` | the names of the languages one can learn |
| `words.ts` | words for the first lists and wrong options for translations into this language |
| `index.ts` | puts them together |

The server knows all languages, the phone loads only the one it needs: it's a separate file of about 30 KB, and the page requests it right along with the program.

To add a new language, for example Polish:

1. Read [`shared/i18n/GUIDE.md`](../shared/i18n/GUIDE.md): it has the characters and how they talk, the clues of the story, terms and the places where the texts appear.
2. Create the folder `shared/locales/pl/` with the same files as in `es/`. The command `node scripts/check-locale.ts pl` shows what's missing and which rules are broken, with `--plurals` it prints all phrases with numbers, with `--read` the whole interface in a row.
3. Add the language to `shared/i18n/list.ts` and `shared/locales/index.ts`.
4. Give the language rules where they are needed: parts of speech in `shared/fallback.ts`, explanatory words and prefixes in `shared/check.ts`, unsuitable words in `server/unsuitable.ts`, a font in `client/src/styles.css` if Nunito lacks its letters.
5. Run `npm run data`: dictionaries and phrases with translations into this language are downloaded. While the language isn't in the list yet, `BASES=pl npm run data` helps.
6. `npm test` and `npm run typecheck` tell what's still missing. `node scripts/screens.ts pl` opens all screens at a width of 360 px and reports text that doesn't fit.

WikDict has no Arabic, so its dictionary and list of forms are put together by `scripts/fetch-arabic.ts` from eight editions of Wiktionary. Verbs are stored in the present tense (يكتب), the way they are taught at school; the past tense counts as a form of the same word.

The texts of all languages except Russian were read by two independent editor programs, but not by native speakers. That includes English, which was rewritten in January 2027. The questions to native speakers are collected in [`shared/i18n/NATIVE_CHECK.md`](../shared/i18n/NATIVE_CHECK.md), the glossary of fixed terms is at the end of `GUIDE.md`.

### Pictures of the README

They show the real app and the real answers of the bot, in each language. After a change of the interface:

```
npm run build
node scripts/readme/app.ts frames            # films the app into the folder frames
node scripts/readme/chat.ts frames           # draws the talk with the bot, needs internet access
python3 scripts/readme/encode.py frames      # makes animated WebP pictures of both, needs Pillow
node scripts/readme/art.ts                   # draws the scenes with the characters as SVG
```

`app.ts` and `chat.ts` also take languages (`app.ts frames en ar`), and `app.ts` takes scenes (`only=lesson,path`). The folder `frames` can be deleted afterwards. Every run starts from the same made-up person, on the same day and with the same chance (`life.ts`, `clock.ts`), so the pictures change only where the app has changed. The fonts of the computer are used for Chinese, Japanese and Arabic: for Arabic a font such as Noto Sans Arabic should be there. The pictures land in `docs/media/`. Every version of a picture stays in the history of the repository, so commit them only when they are final.
