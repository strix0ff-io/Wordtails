# Third-party software and data

Nothing listed here is part of this repository. Libraries are installed by npm, programs, voices and language data are downloaded by the scripts, and all of it keeps its own licence. The Mozilla Public License 2.0 covers only the files of this repository, see [NOTICE](NOTICE).

The word lists in `tests/fixtures` were written for this project.

## Libraries in the app

| Package | Licence |
| --- | --- |
| [preact](https://github.com/preactjs/preact) | MIT |
| [@preact/signals](https://github.com/preactjs/signals), with @preact/signals-core | MIT |
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) | MIT |
| [@open-spaced-repetition/srs-kit](https://github.com/open-spaced-repetition/ts-fsrs), used by ts-fsrs | BSD-3-Clause |
| [@fontsource-variable/nunito](https://github.com/fontsource/font-files) | OFL-1.1 |

The font [Nunito](https://github.com/googlefonts/nunito) is copyright 2014 The Nunito Project Authors and is licensed under the SIL Open Font License 1.1.

The page also loads `telegram-web-app.js` from telegram.org, Telegram's own script for Mini Apps.

## Development tools

| Package | Licence |
| --- | --- |
| [vite](https://github.com/vitejs/vite) | MIT |
| [@preact/preset-vite](https://github.com/preactjs/preset-vite) | MIT |
| [typescript](https://github.com/microsoft/TypeScript) | Apache-2.0 |
| [@types/node](https://github.com/DefinitelyTyped/DefinitelyTyped) | MIT |
| [puppeteer-core](https://github.com/puppeteer/puppeteer) | Apache-2.0 |
| [nspell](https://github.com/wooorm/nspell), reads the spelling dictionaries during `npm run data` | MIT |

The packages these depend on are listed with their licences in `package-lock.json`: MIT, ISC, Apache-2.0, BSD-2-Clause, BSD-3-Clause, MPL-2.0 and CC-BY-4.0.

## Downloaded by `npm start`

| Program | Licence |
| --- | --- |
| [cloudflared](https://github.com/cloudflare/cloudflared) | Apache-2.0 |

## Downloaded by `npm run data`

| Data | Licence |
| --- | --- |
| [FrequencyWords](https://github.com/hermitdave/FrequencyWords): frequency lists | CC BY-SA 4.0, code MIT |
| [Lemmatization lists](https://github.com/michmech/lemmatization-lists): word forms | ODbL 1.0 |
| [wooorm/dictionaries](https://github.com/wooorm/dictionaries): spelling dictionaries | one per language (GPL, LGPL, MPL, BSD, MIT), stated next to each dictionary |
| [WikDict](https://www.wikdict.com): translations, from Wiktionary | CC BY-SA 3.0 |
| [Wiktionary](https://www.wiktionary.org) through [kaikki.org](https://kaikki.org): Arabic dictionary and word forms | CC BY-SA 4.0 and GFDL |
| [Tatoeba](https://tatoeba.org): sentences with translations | CC BY 2.0 FR, the author is named in the word's card |
| [CC-CEDICT](https://cc-cedict.org): Chinese readings, simplified characters | CC BY-SA 4.0 |
| [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) through [jmdict-simplified](https://github.com/scriptin/jmdict-simplified): Japanese readings | CC BY-SA 4.0 |

## Installed by `npm run voices`

| Program or voice | Licence |
| --- | --- |
| [Piper](https://github.com/OHF-Voice/piper1-gpl) (`piper-tts`), run as a separate process | GPL-3.0-or-later |
| onnxruntime | MIT |
| numpy | BSD-3-Clause, with parts under other permissive licences |
| protobuf | BSD-3-Clause |
| flatbuffers | Apache-2.0 |
| packaging | Apache-2.0 or BSD-2-Clause |
| pathvalidate | MIT |
| Slovenian voice `sl_SI-artur-medium`, from [ARTUR Studio](https://huggingface.co/datasets/ppisljar/artur_studio_tts/) | CC BY 4.0 |
| Persian voice `fa_IR-reza_ibrahim-medium`, from [recordings by Hedayatfar and Ibrahim Walk](https://huggingface.co/datasets/mah92/Hedayatfar-Persian-Quran-Audio-Dataset) | CC0 |

## Services

Google Translate, MyMemory and the Tatoeba site are asked over the internet while the app runs. Their terms apply to whoever runs it.
