# Decisions

Why the app is built the way it is, and the measurements behind it. Rules that belong to one place in the code are explained there; this file holds what spans several of them.

## Foundation

- **One process, one database.** SQLite runs with an exclusive lock and WAL inside the only server process. This also works when the project folder is a network mount, and it is fast there.
- **Few dependencies.** Node 24 runs TypeScript by stripping the types and brings `node:sqlite` and `node:http`. The client is Preact, built with Vite. `shared/` is used by both sides.
- **The app and the tunnel run under a supervisor**, started with `systemd-run --user` or, without a user service manager, as a detached process. Nothing outside the project folder is changed, so there is no autostart after a reboot, and on Windows and macOS nothing brings back a supervisor that was killed. The unit is named after the folder, so that two copies don't control each other.
- **The address changes with every start of the tunnel.** Whatever has to survive on the phone therefore goes to Telegram's DeviceStorage as well as to `localStorage`, which belongs to the address.
- **Language data lives in `~/.cache/wordtails`** on the local disk and not in the project, because it is read all the time and the project may be a network mount.
- **Downloaded programs and voices are pinned** by version and checksum. The word lists, dictionaries and phrases come from the current state of their projects and have no checksums: they are read as data and never run.

## Linux, macOS and Windows

- **What differs is in `server/platform.ts`**, as functions that get the system as a value. So the choices for all three are tested on any of them.
- **Stopping goes over a named pipe on Windows and a socket in `data/` elsewhere** (`scripts/control.ts`). Windows ends a process at once instead of sending it a signal, and process numbers are given out again. Whoever answers there is the supervisor of this folder. A port with a password was the other choice: web pages can reach a port, and the password would be readable wherever the folder is. The default rights of a pipe let other users read at most, and they get to read only a greeting.
- **On Linux systemd, `/proc` and SIGTERM stay.** `npm stop` tries the socket before the signal. Some mounts, such as `sshfs`, know no sockets, and the signal also stops older versions.
- **The server stops when a pipe from the supervisor closes.** That works without signals, and also when the supervisor dies. Requests that have begun get up to three seconds. On Windows Node ties children to their parent, so they end with it at once; the database survives that like a power cut. A tunnel left behind on macOS is ended by the next `npm start` or `npm stop`, after a look at its command line.
- **Children get a short list of environment variables**, the ones their system needs. The token is in none of them.
- **Renaming is tried again on Windows** for about a second, because a virus scanner may have the file open.
- **.bz2 is unpacked by the app itself** (`scripts/bunzip2.ts`, 170 lines). Windows has no program for it, and the npm packages for it are no longer maintained. It checks the checksums, and with 98 MB of sentences it took 2.6 s, the program `bzip2` 1.9 s.
- **The Python environment of the voices has a folder for each system**, so that a copied `data` never leads to programs of another one.
- **For macOS the release page of cloudflared shows two checksums**: next to the file that of the archive, in the text that of the program inside. The first one is checked, before anything is unpacked.

## Judging answers

- The phone judges answers without the network. With each exercise the server sends the real words a typo could land on and the other forms of the same word.
- A word counts as real only when a frequency list and a dictionary both know it: frequency lists alone contain "recieve".
- In words of up to four letters (five without a word list) only swapped neighbours are forgiven. A different word is never a typo.
- A form of the same word passes with a note; in the language being learned it brings the word back sooner. British and American spellings, contractions and usage remarks count as the same answer.
- "My answer is also right" adds to `translations`, or to `alts` for the language being learned.
- An answer written with the keyboard instead of letter tiles (`typed: true`) is graded like the writing exercises, but its weight in the schedule stays that of tiles.
- Known gap: traditional Chinese characters typed as an answer count as wrong.

## Schedule and lessons

- FSRS plans the reviews. A forgotten word always returns the next day.
- Recalling, choosing and guessing weigh differently, see `lessonGrade` in `shared/grade.ts`. After right answers the intervals are 1, 7, 32 and 118 days. In a simulation of 90 days (`scripts/simulate.ts`) about 210 words were introduced and nothing overdue piled up.
- "I know this one" counts only after the word has been written, and the word returns after 14 days.
- A word is stubborn after four lapses. It is shown again with an example and a hint before it is asked. A pause is stored in `snoozed_until`.
- An interrupted lesson is kept on the phone. Giving up sends the answers with the time they were given; words settled that way are skipped if the lesson is finished after all.
- The four special lessons take turns on every second lesson from the fifth step of the path on (`Store.scenarioFor`). Words and schedule are chosen before the story.
- The trial lesson of the first visit uses words with negative ids and never reaches the database.
- An answer to the word of the day in the chat is weighed as a choice, moves the schedule by half and gives neither XP nor a streak day.
- Repairing a streak is possible for two days after the missed one and takes three lessons (`offerRepair`). The comeback lesson takes the strongest words.
- What the path became, and which words grew in a unit, is kept in `courses.path_log`.

## Rewards

- Prices: basics cost 1030 buttons, three sets 1340, seasonal things 1310, rooms 2700. One set a week and one season are on sale, and one item is 25% cheaper.
- In the simulation 20 XP a day bring about 1070 buttons by day 14 and 5100 by day 90, against 6380 for everything.
- No farming: a lesson without due or new words is idle. From the second one a day it pays 3 XP and counts for no awards. A second chest on one day holds 5 buttons.
- Friends see a first name and whether there was a lesson today, nothing else. The shared streak is computed from `days`.

## Suggested translations

- The first translation may come from one source, every other one needs two of Google's dictionary, WikDict and MyMemory.
- Into Spanish, German, French, Italian, Chinese, Japanese and Arabic, a translation that only Google's sentence engine knows has to lead back to the word, or the dictionaries have to reach it through English. Otherwise it is a guess: the form shows it with a note and never fills it in, and the bot and lists don't save it. A description of several words that nobody confirms is dropped. Pairs into Russian and English are judged without this rule.
- For the learner's own language a translation that leads back in the dictionary counts as confirmed.
- When the rules change, the version in the cache key changes too, so that old answers are asked for again. Words people have saved are not touched.
- Phrases come from the offline copy of Tatoeba, with the site as a fallback. Which meaning a phrase shows is recognised by the dictionary forms in its translation.
- A new word loses the capital a phone put there only when Google's dictionary answer writes the word small (`server/capitals.ts`). The answer that brings the translation says so too, so every installation behaves the same, with or without the language data. Only a word with a capital and no evidence yet costs a request more, counted among the translations of the day; between two languages other than English a second one goes into English. German nouns have a capital and nearly every verb can become a noun, so there the small word is asked for and the translation decides: "Essen" for "еда", "essen" for "есть". When unsure, or when nothing comes within 1.2 s, what was typed stays: a needless capital only looks untidy, "american" teaches a wrong spelling, and answers are judged without regard to case. In the chat, where Telegram capitalises every message, a word without evidence follows the case of its translation. The other way round, a single word typed small gets a capital when the answer for exactly this word writes it only so: "american", German "hund". Most words are typed small, so this never asks: without an answer in the cache the word stays.
- Words that arrive without an example or a reading get one in the background (`Store.enrich`), only with a matching meaning and never over what the user wrote.
- Who wrote which part of the form is kept with the draft (`shared/draft.ts`): everything the app put there leaves with the word.
- Look-alike letters of another alphabet are repaired wherever words enter (`shared/lookalikes.ts`): a Cyrillic "с" in "completely" is read aloud by its name, and the right answer counts as wrong. The whole word has to fit one alphabet afterwards, so "USB-кабель" stays. In a pasted line a word that changes its alphabet once, with two or more letters on both sides, is taken for a word glued to its translation. Answers are not repaired.
- Which language a text is in is decided in one place for the form and the bot (`server/fit.ts`). A lowercase "hand" counts as English rather than German, because German nouns have a capital; "Hand" is a tie and goes to the open course.
- WikDict has no Arabic. `scripts/fetch-arabic.ts` builds the dictionary from Wiktionary through kaikki.org: about 22,600 English and 16,400 French words into Arabic, 38,400 Arabic ones into English, and 113,000 forms.
- Known gap: between two languages other than English, an English word with many meanings can mislead when the way back goes through the same word. "echar de menos" into Chinese gives 错过.

## Bot

- What a button refers to is stored in `bot_cards`, because the data of a button is limited to 64 bytes. Messages of one person are handled in order.
- A message being handled is noted in `bot_updates`, so a crash doesn't lose it. After two crashes it is given up.
- Buttons show words as they stand in the sentence, and the dictionary form is added: "changed" adds "change".
- On Sundays a look back replaces the reminder, and both come only while the daily goal is open.

## Safety and limits

- Ids of deleted courses and words are never used again (table `ids`).
- Deleted courses are kept as JSON in `deleted_courses` for 30 days. Restoring merges with a course of the same language started meanwhile.
- One person can't use up the shared services: 1000 automatic translations and 6000 suggestions for the form a day. A list stops waiting for translations after 12 s, and what is left stays in the field.
- Upper limits: 20 open and 300 finished lessons a person, 500 cards a chat, 150,000 recordings, 100,000 cached answers.
- Text of other people is never read as HTML. In the bot, links, @names, line breaks and signs for the writing direction in names and lists are made harmless.
- Exported tables can't carry formulas.
- Idle connections stay open longer than the tunnel uses them (100 s against 90 s). Otherwise one closed a moment too early swallows a request.
- New files are readable by their owner only, where the file system allows it.
- Tests never reach the internet (`tests/offline.ts`).

## Interface languages

- A language is one folder, `shared/locales/<code>/`, and one entry in `shared/i18n/list.ts`. The server loads all of them, the phone only the one in use. A script in the page, allowed by its hash, asks for it together with the program.
- A change of language is shown, and saved, only after its texts have arrived.
- Words of the other writing direction are wrapped in invisible isolating signs wherever a text takes a value, in the app and in the bot.
- Lists shared between people with different languages keep the words and look the translations up anew.
- What the texts have to fulfil is in `shared/i18n/GUIDE.md` and `tests/locale-rules.ts`.
- No native speaker has read English (rewritten in January 2027), Spanish, German, French, Italian, Chinese, Japanese and Arabic. The open questions are in `shared/i18n/NATIVE_CHECK.md`.

## Searching phrases beside the server

`node scripts/measure.ts <folder for the test database>`, with the database on a network mount: eight common words in each of en, es, de and fr; then one person adds 30 Spanish words with translations while another one asks for their state every 40 ms for 30 s.

| | Search in the server process | Search in a worker |
| --- | --- | --- |
| Phrases for a word | median 372 ms, p95 912 ms, longest 1034 ms (including the article) | median 14 ms, p95 50 ms, longest 71 ms |
| Somebody else meanwhile | p95 17 ms, longest 238 ms warm, 1356 ms cold | p95 3 ms, longest 8 ms |
| Memory with five languages | about 1100 MB | 240 MB |

What it took:

- language data on the local disk;
- the search in a worker thread (`server/phrase-search.ts`), limited to the id range of the language pair;
- word lists as one buffer with number tables instead of hundreds of thousands of strings, read in small steps;
- prepared statements and date formatters are reused. Forgotten ones are native objects, and freeing thousands of them stopped the server for 0.1-0.2 s at a time;
- the article comes with a request of its own, because it waits for a service.

## Voices on this machine

Share of wrong characters (0 is perfect) when the speech recogniser faster-whisper large-v3-turbo writes down what it hears. Sentences: four from FLEURS, read by people and by the Piper voice. Words: 24 common ones in three rows with pauses.

| Language, voice | Sentences, people | Sentences, Piper | Words, Piper | Words, Google | Decision |
| --- | --- | --- | --- | --- | --- |
| sl artur | 0.05 | 0.04 | 0.05 | no voice | adopted |
| fa reza_ibrahim | 0.22 | 0.25 | 0.12 | no voice | adopted, close to people |
| kk issai | 0.22 | 0.30 | 0.15 | no voice | not adopted, clearly behind people |
| hy gor | 0.51 | 0.59 | 0.40 | no voice | not adopted, and the recogniser is too weak to judge |
| uz cv30fd02 | 0.73 | 0.69 | 0.45 | no voice | not adopted, can't be judged this way |
| ka natia | 0.90 | 0.91 | 0.88 | no voice | not adopted, can't be judged this way |
| es claude | 0.00 | 0.00 | 0.03 | 0.00 | not adopted as a stand-in |

The sample is small, and the line between fa and kk was drawn after seeing the numbers. No speaker of Slovenian or Persian has listened to the two voices. No common language got a local stand-in for Google: Spanish is good, but Google is better on single words, and the others were not measured. A recording that was played once stays on the disk anyway.

With the program on a network mount, the first word after a pause took 10-20 s, 5 s after a change of language, and the next one 0.1 s. The process takes 280 MB and leaves after two idle minutes. Recordings are made when a word is added, so lessons rarely wait.
