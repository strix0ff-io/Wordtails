# Security

## Which version gets fixes

Only the latest release. There are no separate fixes for older versions, so please update before you report something.

## Reporting a vulnerability

Please report it privately: open the [Security tab](https://github.com/strix0ff-io/Wordtails/security) of this repository and choose "Report a vulnerability". Don't open a public issue for it, and never send a bot token or other people's data along.

It helps to know the version, the system, what you did and what happened. There is no promised response time.

## How this project was made

The whole project was made with AI: the code, the texts, the pictures and the translations. It has been tested, debugged and checked for vulnerabilities several times, but these checks were done with AI, too. No independent person has audited it.

So vulnerabilities may remain that nobody knows about. You use Wordtails at your own risk, and as far as the law allows, the author takes no responsibility for damage caused by such vulnerabilities. What counts are sections 6 (Disclaimer of Warranty) and 7 (Limitation of Liability) of the [Mozilla Public License 2.0](LICENSE). This page explains them and changes nothing about them.

## What matters when you run it

**The token.** Whoever has it controls your bot. It is stored as plain text in the file `.env`. Never publish that file or a screenshot of it. If the token has leaked, get a new one from BotFather with `/revoke`, write it into `.env` and run `npm run restart`.

**Access to the files.** `.env` and the folder `data` are not encrypted. On Linux and macOS `npm start` makes them accessible to your user only, if the file system allows it, and it doesn't say so if that fails. On Windows the app changes no permissions: the folder decides. Whoever can change the project folder decides what the app does. See [Who can read the files](docs/CONFIGURATION.md#who-can-read-the-files).

**Who can use the bot.** There is no list of permitted people. Everybody who finds the bot in Telegram can use it, and their name and words are then stored in your database, where you can read them. Tell the people you invite.

**The public address.** The server itself listens only on your own computer. A free tunnel of Cloudflare gives it a public address, which changes with every start of the tunnel. Anybody who knows the address can load the empty page of the app. Words and progress are given out only for requests with a signature from Telegram, which is accepted for a day. The traffic passes through Cloudflare, which can technically read it.

**Outside services.** Messages to the bot pass through Telegram. The words that are added, and sometimes sentences, are sent to Google Translate, MyMemory and Tatoeba for translations, examples and speech. Don't add anything confidential. See [Language data, services and voices](docs/LANGUAGE_DATA.md#external-services).

**Updates.** The app doesn't update itself. New versions, including those that fix vulnerabilities, have to be installed by hand, and so do new versions of Node.js. The versions of the packages and of `cloudflared` are fixed in this project and change only with a new version of it. See [Updating](docs/RUNNING.md#updating).
