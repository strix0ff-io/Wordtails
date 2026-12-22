# Configuration

## The token

`.env` holds one setting, the token of the bot. Copy `.env.example` to `.env` and put the token after `TELEGRAM_BOT_TOKEN=`. A token comes from [@BotFather](https://t.me/BotFather) in Telegram: send it `/newbot` and answer its questions.

The app also starts without a token. The bot then waits, `npm start` and `npm run status` say so, and a token added later is picked up within seconds. If the app doesn't find the token on Windows, look whether the editor has saved the file as `.env.txt`; the Explorer hides such endings, and `npm run status` names the mistake. To replace a token the app already uses, change `.env` and run `npm run restart`.

If Telegram refuses a token that looks right, or can't be reached, `npm run status` says so. After correcting the token, run `npm run restart`.

Nothing else has to be set up at BotFather: the app sets the menu button, the commands and the description itself.

## Environment variables

These are read from the environment and **not** from `.env`. All of them are optional. How to set one:

| Where | Command |
| --- | --- |
| macOS, Linux | `PORT=8788 npm start` |
| Windows, PowerShell | `$env:PORT=8788; npm start` |
| Windows, command prompt | `set PORT=8788&& npm start` |

On Windows the variable then stays set in this window. `Remove-Item Env:PORT` in PowerShell or `set PORT=` in the command prompt removes it.

| Name | Meaning | Default | Read by |
| --- | --- | --- | --- |
| `PORT` | port of the server, on this computer only; the tunnel leads there | `8787` | `npm start`. `npm run restart` keeps the port of the running app unless another one is given, and `npm run status` finds it by itself |
| `LANG_DATA` | folder of the word lists, dictionaries and phrases | `.cache/wordtails` in the home folder, on Windows `C:\Users\<your name>\.cache\wordtails` | `npm run data`, `npm run dev:server`, `npm run status` and the test scripts. The app started by `npm start` always uses the default folder |
| `VOICE_DATA` | folder of the Piper program and its voices | `data/voice` | `npm run voices`, `npm run dev:server` and the test scripts. The app started by `npm start` always uses the default folder |
| `BASES` | codes of the languages words are translated into, separated by commas, for a language whose texts are still being written, for example `pl` | all languages of the interface | `npm run data` |
| `DEV_PORT` | port of the development server | `8790` | `npm run dev:server` |
| `DEV_DATA` | folder of the development database | `data-dev` | `npm run dev:server` |
| `CHROMIUM` | path of the browser for the browser tests and the scripts that take screenshots. Without a browser these tests are skipped | Chromium, Chrome or Edge in their usual places | `npm test` and the scripts with a browser |
| `LIVES` | how many random lives the test `tests/random.test.ts` plays | `12` | `npm test` |

## What each command needs

| Command | Needs |
| --- | --- |
| all | Node.js 24 or newer |
| `npm start`, `npm run restart` | Linux on x64 or arm64, Windows 10 or 11 on x64, Windows 11 on ARM, or macOS on Apple silicon or Intel in a version Node.js 24 supports; internet access. On Linux systemd with a user service manager is used if there is one |
| `npm run data` | the packages, which `npm start` installs; internet access, up to 2.5 GB of disk space for all languages |
| `npm run voices` | Python 3.12, 3.13 or 3.14 with `venv` (on Debian and Ubuntu the packages `python3` and `python3-venv`), internet access. Apple silicon needs macOS 14 or newer, Windows on ARM needs the x64 version of Python. Not possible on a Mac with an Intel processor: the package `onnxruntime` has no finished version for it |
| `npm run dev:server`, `npm run typecheck`, `npm run build`, `npm test` | the packages, from `npm start` or `npm ci`; `dev:server` also a build |

Each command checks this first and says what is missing. `npm start` and `npm run restart` install the packages again when they are missing, half installed, older than `package-lock.json` asks for, or made for another system.

## When the tunnel doesn't open

Telegram reaches the app through a free tunnel of Cloudflare, without an account. If there is no address after a minute and a half, `npm start` and `npm run status` say that the tunnel is not open. The app keeps trying, at least once a minute or so, and nothing has to be restarted. The usual reasons:

- no internet connection;
- a proxy or VPN that is active on the computer: turn it off, or let `cloudflared` past it. The app has no settings for a proxy;
- a firewall or a company network that blocks `api.trycloudflare.com` or outgoing connections to port 7844.

What `cloudflared` has said is in `data/app.log`, in the lines that begin with `[tunnel]`.

## Windows and macOS

**Tried on Windows on x64, not tried yet on macOS.** The parts that differ are tested on Linux, and the workflow in `.github/workflows/test.yml` tries the whole on GitHub.

- PowerShell may refuse `npm` with the message that running scripts is disabled. `npm.cmd start` works without changing that setting.
- A folder that is synchronised, such as OneDrive or iCloud Drive, is no place for the project: the database is written to all the time. On Windows "Documents" and "Desktop" are often such folders. macOS also guards "Documents", "Desktop" and "Downloads" against programs.
- On Windows the program for the tunnel is called `bin\cloudflared.exe`. There is none for Windows on ARM, so the one for x64 is used, which Windows 11 can run.
- If Linux and Windows use the same project folder, only one of them at a time may run the app from it. `npm start` replaces packages made for the other system.
- Start and stop the app with the same rights. One started as administrator can't be stopped from an ordinary window; the command says so.
- If the supervisor itself is ended, for example in the Task Manager, nothing starts it again. `npm start` does.
- On macOS the project has to lie on a disk formatted for macOS, like the built-in one. A network folder or a USB stick may not know the socket the app is stopped with.
- The computer has to stay awake.

### Moving the data

Stop the app and copy `data` and `.env`. The database, its copies and the recordings work on every system. Don't copy `node_modules`, `bin` and `dist`: they are made for one system, and `npm start` creates them again. The voices in `data/voice` can stay, but they speak only after `npm run voices` on the new system. Never let two computers run the app with the same bot at the same time.

### Who can read the files

| System | What protects `.env` and `data` |
| --- | --- |
| Linux, macOS | `npm start` makes them accessible to their owner only, if the file system allows it |
| Windows | only the permissions of the folder the project lies in. The app doesn't change them and doesn't check them |

On Windows a folder inside `C:\Users\<your name>` can normally be opened only by you and by administrators. A folder elsewhere, such as `C:\wordtails` or one on another drive, is usually readable for every user of the computer and often writable, too. `icacls .env` shows who has access. Whoever can read `.env` can take over the bot, and whoever can change the project folder decides what the app does.

Stopping doesn't need a password: on Windows the app listens on a named pipe, which other users can't write to, elsewhere on a socket in `data/` that belongs to its owner. Web pages can't reach either.

## Two copies on one computer

Every folder has its own data and its own supervisor. The systemd unit on Linux and the pipe on Windows are called `wordtails-` followed by a checksum of the path, so `npm start`, `npm stop` and `npm run restart` only affect the folder they are called in. Two things have to differ:

- **the port:** start the second copy with, for example, `PORT=8788 npm start`, on Windows as shown under "Environment variables";
- **the token:** two copies with the same bot take each other's messages away, so each needs a bot of its own.

The language data in `~/.cache/wordtails` is shared. A folder shouldn't be moved or renamed while its app is running: stop it first.
