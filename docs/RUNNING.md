# Running Wordtails

The short way is in the [README](../README.md#get-your-own). This page has the details: what the first start does, what happens later, where the data is and how to bring it back.

## Starting

The app is made for Linux (x64, arm64), Windows 10 and 11 (x64; Windows 11 also on ARM) and macOS (Apple silicon, Intel). It has been tried on Linux and on Windows on x64. **macOS is not tried yet.** No administrator rights, WSL or Docker are needed to run it.

1. **Install Node.js 24 or newer** from [nodejs.org](https://nodejs.org/en/download); the version marked LTS is right. The packages of a Linux distribution are often older. `node --version` shows what is installed.
2. **Get the project:** download the archive `wordtails-….zip` from the [latest release](https://github.com/strix0ff-io/Wordtails/releases/latest) and unpack it, or run `git clone https://github.com/strix0ff-io/Wordtails.git`. Open a terminal in the project folder, the one with `package.json`.
3. **Create a bot:** send `/newbot` to [@BotFather](https://t.me/BotFather) in Telegram and answer its questions. It replies with a token and a link to the bot.
4. **Write the token into the file `.env`.** Copy the example, then put the token after the equals sign:

   | Windows (PowerShell) | Windows (command prompt) | macOS, Linux |
   | --- | --- | --- |
   | `Copy-Item .env.example .env`, then `notepad .env` | `copy .env.example .env`, then `notepad .env` | `cp .env.example .env`, then open `.env` in an editor |

   ```
   TELEGRAM_BOT_TOKEN=123456:ABC...
   ```
5. **Start the app:** `npm start`
6. **Open the bot** with the link from BotFather, press "Start" and then the button under the bot's answer.

The first start installs the dependencies, builds the app and downloads `cloudflared` into the folder `bin/` by itself. This takes one to three minutes. When everything is right, the output ends with "Server and bot: working", "Tunnel: working" and an address. That address is for Telegram; opened in a browser it shows no words.

| What to do | Command |
| --- | --- |
| Start the server, the bot and the tunnel | `npm start` |
| See the state and the address | `npm run status` |
| Stop | `npm stop` |
| Restart | `npm run restart` |

The commands are the same in PowerShell, the command prompt and a Unix shell. If PowerShell says that running scripts is disabled, write `npm.cmd` instead of `npm`.

If the tunnel can't be opened, the command says so after a minute and a half and the app keeps trying. Usually a proxy, a VPN or a firewall is in the way.

The version and the checksums of `cloudflared` are written in `server/platform.ts`; a file with another checksum won't be started. Later starts take about 20-30 seconds, sometimes up to two minutes until the new address is known everywhere. The address changes with every start of the tunnel, and the bot updates the menu button and the buttons under old messages itself.

If you add the token to `.env` later, no restart is needed: the bot picks it up by itself.

After the first start it's worth running `npm run data` once: the command downloads dictionaries into `~/.cache/wordtails` in your home folder (more in [Language data, services and voices](LANGUAGE_DATA.md)). Everything works without them, but answers are checked more leniently.

## What happens after the start

- The processes don't depend on the terminal, which can be closed. On Linux they run in the systemd user service manager if there is one. Otherwise, and on Windows and macOS, a supervisor runs in the background, without a window.
- A server, bot or tunnel that has crashed is restarted automatically. If the public address stops answering, a new tunnel is opened.
- If the supervisor itself is ended, only systemd brings it back. On Windows and macOS the server and the tunnel end, too, or are cleared away by the next command, and you have to run `npm start` again: anything else would need changes outside the project folder.
- **After a reboot of the computer you have to run `npm start` again.** On Windows logging out ends the app as well, on macOS it may. On Linux with systemd it ends when you log out everywhere, unless `loginctl enable-linger` has been run once. Starting automatically would require changes outside the project folder.
- The computer has to be awake and the project folder available: the app runs right from it.

## Updating

With git:

```
git pull
npm run restart
```

The restart installs changed packages and rebuilds the app if needed. Without git: `npm stop` in the old folder, unpack the archive of the new release into a new folder, copy `data` and `.env` there and run `npm start` in it.

## Limits

Per person: 5000 words, 400 new voice recordings a day, 1000 automatic translations a day for lists and messages, 30 messages to the bot and 20 new lessons a minute. Deleted courses are kept for 30 days, no more than ten of them and no more than 10,000 words altogether. `npm run status` shows how the translation, speech and phrase services are responding and whether the language data is in place.

## Data

| Where | What |
| --- | --- |
| `data/app.db` (and `app.db-wal`) | users, courses, words, progress |
| `data/backups/` | daily copies of the database for the last seven days and copies made before every update |
| `~/.cache/wordtails/` | dictionaries and phrases from `npm run data`, can be deleted and downloaded again |
| `data/tts/` | downloaded speech, can be deleted, will be loaded again |
| `data/app.log` | the log, the token never gets into it |

To restore a copy: `npm stop`, delete `data/app.db-wal`, put the file you need from `data/backups/` in place of `data/app.db`, `npm start`.

### Access to the files

The token in `.env`, the database and the copies should be accessible only to the person who runs the app. `npm start` sets these permissions silently and doesn't say if that failed. This happens when the project folder is mounted over the network, for example through `sshfs` with the option `allow_other`: then every user of this computer can read and change the files. Mounting without `allow_other`, or with the options `default_permissions,umask=077`, helps.

On Windows the app changes no permissions: the folder decides, and a folder outside `C:\Users\<your name>` is usually open to other users of the computer. More in [Configuration](CONFIGURATION.md#who-can-read-the-files).

