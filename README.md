<div align="center">
  <img src="docs/media/icon.svg" alt="Bagel the dog in his postman's cap, waving" width="160" height="160">
  <h1>Wordtails</h1>
  <p><sub><strong>🇬🇧 English</strong> · <a href="docs/readme/README_RU.md">🇷🇺 Русский</a> · <a href="docs/readme/README_ES.md">🇪🇸 Español</a> · <a href="docs/readme/README_FR.md">🇫🇷 Français</a> · <a href="docs/readme/README_ZH.md">🇨🇳 简体中文</a><br><a href="docs/readme/README_JA.md">🇯🇵 日本語</a> · <a href="docs/readme/README_DE.md">🇩🇪 Deutsch</a> · <a href="docs/readme/README_IT.md">🇮🇹 Italiano</a> · <a href="docs/readme/README_AR.md">🇸🇦 العربية</a></sub></p>
  <p>
    <a href="https://github.com/strix0ff-io/Wordtails/releases"><img src="https://img.shields.io/github/downloads/strix0ff-io/Wordtails/total?label=downloads&color=0FA394" alt="Number of downloads"></a>
    <a href="https://strix0ff.com"><img src="https://img.shields.io/badge/website-strix0ff.com-EE5F00" alt="Website: strix0ff.com"></a>
  </p>
  <p><strong>A little game in Telegram that helps you keep the words you meet in films, books and conversations.</strong></p>
</div>

You know the feeling: you look up a word, you nod wisely, and by Thursday it's gone. Wordtails is a Telegram bot with a small app inside, and it's made for exactly that word. You hand it over, four animals turn it into lessons of two or three minutes, and it comes back on the day you'd start to forget it.

You can learn 60 languages with it. The app itself speaks nine.

<p align="center">
  <img src="docs/media/en/lesson.webp" alt="Recording of the app: the Spanish word “paraguas” is typed in and gets the translation “umbrella”, then comes a lesson with pairs to match, and at the end confetti and a flame for six days in a row" width="320"><br>
  <sub>A new word moves in, plays its first lesson and brings home the reward.</sub>
</p>

## How a word moves in

You type the word. The app looks up what it means and finds a few sentences it lives in. If you like them, the word joins your next lesson.

There you match pairs, build words from letters, fill gaps, hunt for mistakes and finally write the word from memory. If you know it, it stays away longer each time: first a day, then about a week, then a month. If you don't, it's back tomorrow, and nobody scolds you. Inky may raise an eyebrow.

Your list is yours. Nobody sends you off to learn “the giraffe wears trousers” first, unless that's the kind of film you watch.

## Meet the team

<p align="center">
  <img src="docs/media/team.svg" alt="The team side by side: Bagel the dog waves, Inky the cat looks strict, Fira the fox winks, Hush the hedgehog waves shyly" width="720">
</p>

**Bagel** is the postman, so he delivers the words. He blurts out whatever comes into his head and is forever mixing things up. Once he took a wedding cake to the wrong house!

**Inky** is the proofreader. She doesn't say much, and what she says is dry. She has never used an exclamation mark in her life. She also claims she doesn't purr, but everybody has heard it.

**Fira** runs the stall. She never stops talking, teases everybody and still hopes to sell an umbrella that's just the frame. But when something goes wrong, she's always on your side.

**Hush** is the sound engineer… he's shy, so he whispers… and he once spent a whole evening recording snow…

The four of them have a story, too. It begins with a letter that has no address, and a new scene opens at the end of every unit.

## A path, a stall and too many hats

<p align="center">
  <img src="docs/media/en/path.webp" alt="Recording of the app: the characters talk in their rooms at the top of the path, below them wait the next steps, a chest and the hedgehog" width="300">
  <img src="docs/media/en/stall.webp" alt="Recording of the app: at Fira's stall all four animals try on a detective's hat, and the hedgehog gets to keep it" width="300">
</p>

The lessons lie along a path with chests, sprints against the clock and a finale at the end of each unit. At the top lives whoever has moved in with you.

For goals, quests and awards you earn buttons. The kind you sew on, not the kind you press. Fira takes them for hats, glasses, scarves and whole rooms. None of it makes you learn faster. All of it looks very good on a hedgehog.

Practise every day and your streak grows. A streak freeze saves it when life gets in the way, and with one friend you can keep a second streak together.

## Or just write to the dog

<img src="docs/media/mail.svg" alt="Bagel waves while letters in many scripts fly into his bag" width="38%" align="right">

You don't even have to open the app. Send Bagel a word, a pair like `word - translation` or a whole list, or forward him a message. He finds the translation and puts the word into the right bag.

If you send a whole sentence, he asks which word you'd like and packs the sentence as its example. If you made a typo, he delivers to the right door anyway and tells you so.

If you haven't reached your goal for the day, he reminds you in the evening. Once, that's all. `/remind` turns it off.

<br clear="both">

<p align="center">
  <img src="docs/media/en/chat.webp" alt="Drawing of a chat with Bagel: he translates “susurro”, then asks which word of the sentence “¡Qué café tan acogedor!” to keep, and saves “acogedor”" width="300"><br>
  <sub>The chat is drawn, but Bagel's answers are the real ones.</sub>
</p>

More about words in the chat, shared lists and the streak for two is in [Using Wordtails](docs/USING.md).

## Before you fall in love

<img src="docs/media/cat.svg" alt="Inky the cat points at the paragraph beside her" width="30%" align="left">

**There is no public bot.** Everybody runs their own, on their own computer, for themselves and the people they give the link to. So your words, your progress and your most embarrassing typos live in a folder at your place. It also means that the app answers only while that computer is switched on and awake.

**Some of your words travel.** Translations, example sentences and speech come from outside services: Google Translate, MyMemory and Tatoeba. The words you add are sent there. You need no account and no key for them, but they may be slow or say no.

*“I'd have put that on page one, in bold.” (Inky)*

<br clear="both">

## Get your own

<p align="center">
  <img src="docs/media/start.svg" alt="Fira the fox points at the board of her stall, where the command npm start is being typed. The price tag says zero buttons" width="600">
</p>

You need a computer with Linux, Windows 10 or 11, or macOS, and a Telegram account. No server, no administrator rights, no money. We've tried it on Linux and on Windows (x64). **Nobody has tried it on macOS yet**, so you'd be the first.

1. **Install Node.js 24 or newer** from [nodejs.org](https://nodejs.org/en/download). The version marked LTS is right.

2. **Get Wordtails.** Download the file `wordtails-….zip` from the [latest release](https://github.com/strix0ff-io/Wordtails/releases/latest) and unpack it. Then open a terminal in the folder that holds `package.json`.

   If you prefer git: `git clone https://github.com/strix0ff-io/Wordtails.git`

3. **Create your bot.** Write `/newbot` to [@BotFather](https://t.me/BotFather) in Telegram and answer its questions. You get a token, which is the key to your bot, and a link.

4. **Give the token to the app.** Copy the example file and open the copy.

   Windows (PowerShell):

   ```
   Copy-Item .env.example .env
   notepad .env
   ```

   macOS and Linux:

   ```
   cp .env.example .env
   nano .env
   ```

   Put your token after the equals sign, without spaces, and save:

   ```
   TELEGRAM_BOT_TOKEN=123456:ABC...
   ```

5. **Start it:**

   ```
   npm start
   ```

   The first time takes one to three minutes, because the app fetches what it needs. All is well when you read “Server and bot: working” and “Tunnel: working”.

6. **Open your bot** with the link from BotFather, press “Start” and then the button under Bagel's answer. He's been waiting at the door.

*“Zero buttons, darling! At that price I'd take two!” (Fira)*

<details>
<summary><b>Stop, restart and look how it's doing</b></summary>

<br>

| What to do | Command |
| --- | --- |
| Start | `npm start` |
| See the state and the address | `npm run status` |
| Stop | `npm stop` |
| Restart | `npm run restart` |

You can close the terminal, the app goes on without it. After a reboot of the computer, run `npm start` again.

</details>

<details>
<summary><b>It doesn't start?</b></summary>

<br>

- **PowerShell says that running scripts is disabled:** write `npm.cmd start` instead of `npm start`.
- **“Tunnel” isn't working:** Telegram reaches your computer through a free tunnel of Cloudflare. A VPN, a proxy or a firewall may be in the way. The app keeps trying by itself.
- **The bot says nothing:** `npm run status` tells you whether the token is missing or refused. On Windows, check that the file isn't called `.env.txt`.
- **You see a page that asks you to open it in Telegram:** that's right, the address is only for Telegram. Go through the bot.

More answers are in [Configuration](docs/CONFIGURATION.md) and [Running Wordtails](docs/RUNNING.md).

</details>

<details>
<summary><b>Make it smarter with dictionaries (worth it)</b></summary>

<br>

```
npm run data en es
npm run restart
```

This downloads open dictionaries and example sentences for the languages you name: the one you learn and the one you translate into. With them the app tells a typo from another real word and suggests more meanings. Without names it takes all languages, which is about 1.4 GB and half an hour. More in [Language data, services and voices](docs/LANGUAGE_DATA.md).

</details>

<details>
<summary><b>Update to a new version</b></summary>

<br>

Run `npm stop` in the old folder, unpack the new archive into a new folder, copy `data` and `.env` there and run `npm start` in it. With git, `git pull` and `npm run restart` are enough. Your words move along.

</details>

## Is it safe?

<img src="docs/media/lock.svg" alt="Hush the hedgehog trembles beside a big padlock and looks around" width="30%" align="left">

Keep the token to yourself: whoever has it has your bot. Your words are in the folder `data`, with a copy for each of the last seven days. And whoever finds your bot can use it, so give the link only to people you'd share an umbrella with.

This project was made with the help of AI, from the first line of code to the last spine on the hedgehog. It has been tested a lot, but no independent person has audited it. What that means and how to report a hole in the fence is in [SECURITY.md](SECURITY.md).

*“just don't leave the key in the door, okay…? i can hear it jingling” (Hush)*

<br clear="both">

## For people with a screwdriver

Wordtails is TypeScript on Node.js, with SQLite, Preact and four animals made entirely of code.

```
npm ci
npm test
npm run build
npm run dev:server
```

The last command opens the app in an ordinary browser, without Telegram and with a database of its own, at `http://localhost:8790/?dev=1`.

| Read this | when you want to know |
| --- | --- |
| [Running Wordtails](docs/RUNNING.md) | what happens after the start, where the data is, backups, limits |
| [Configuration](docs/CONFIGURATION.md) | ports, folders, Windows and macOS, moving to another computer |
| [Language data, services and voices](docs/LANGUAGE_DATA.md) | where words and sounds come from, and their licences |
| [Development](docs/DEVELOPMENT.md) | the structure, the scripts and how to add a language |
| [Decisions](docs/DECISIONS.md) | why it's built the way it is |

Are you at home in one of the nine languages? Except for Russian and English, no native speaker has read the texts yet. If Inky says something that nobody in your country would say, please [open an issue](https://github.com/strix0ff-io/Wordtails/issues). She will deny it, and then she will correct it.

## Licence

Wordtails is free software under the [Mozilla Public License 2.0](LICENSE). The libraries, dictionaries and voices it uses have their own licences, all listed in [THIRD_PARTY.md](THIRD_PARTY.md).

<p align="center">
  <img src="docs/media/bye.svg" alt="All four look over the edge one after the other to say goodbye" width="720">
</p>
