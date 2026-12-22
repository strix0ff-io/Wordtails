# Language data, services and voices

Where the words, translations, examples and sounds come from, and under which licences. A complete list of third-party software and data is in [THIRD_PARTY.md](../THIRD_PARTY.md).

## Language data

`npm run data` downloads open dictionaries and phrases into `~/.cache/wordtails`. This is the only thing the app keeps outside its folder: it uses these files all the time, and the project folder may be mounted over the network, where a single search would take a second. Another place can be set with the variable `LANG_DATA`, but the running app reads only the default folder. For all languages this is about 1.4 GB and half an hour, for a few noticeably less: `npm run data en ru es`. For the Arabic dictionary another 2.4 GB of Wiktionary are looked through, but only what's needed stays on the disk, about 15 MB. While downloading, up to 1 GB more is needed: the downloaded sentences are kept alongside and deleted at the end. What has been downloaded already isn't loaded again. The command needs the packages, so `npm start` has to come first; after the download, `npm run restart` is needed. If the folder doesn't exist, the app works without it: it can't tell a typo from another real word, suggests fewer meanings, and looks for phrases on the Tatoeba site.

| What | What for | Source and licence |
| --- | --- | --- |
| Frequency lists | which words exist at all | [FrequencyWords](https://github.com/hermitdave/FrequencyWords), CC BY-SA 4.0, code MIT |
| Word forms | «кошки» is a form of the word «кошка» | [Lemmatization lists](https://github.com/michmech/lemmatization-lists), ODbL 1.0 |
| Spelling dictionaries | to sort out mistakes in the frequency lists | [wooorm/dictionaries](https://github.com/wooorm/dictionaries), each language has its own open licence (GPL, LGPL, MPL, BSD, MIT), stated next to the dictionary in its repository |
| Translations by meaning | "bank" is both a bank and a shore | [WikDict](https://www.wikdict.com), CC BY-SA 3.0, based on Wiktionary data |
| Arabic dictionary and word forms | translations into and from Arabic, «كتب» is a form of the word «يكتب» | [Wiktionary](https://www.wiktionary.org) as processed by [kaikki.org](https://kaikki.org), CC BY-SA 4.0 and GFDL |
| Phrases with translations | examples for words | [Tatoeba](https://tatoeba.org), CC BY 2.0 FR, the author is named in the word's card |
| Readings of Chinese words, simplified characters | pinyin, conversion of traditional characters into simplified ones | [CC-CEDICT](https://cc-cedict.org), CC BY-SA 4.0 |
| Readings of Japanese words | kana | [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) through [jmdict-simplified](https://github.com/scriptin/jmdict-simplified), CC BY-SA 4.0 |

The spelling dictionaries are read by the library [nspell](https://github.com/wooorm/nspell) (MIT), and only during the download.

## External services

No keys or accounts are needed. Google Translate and MyMemory suggest translations, Google Translate provides the speech. These are free but unofficial endpoints: they may refuse. Then the downloaded dictionary remains, a translation can be entered by hand, and speech that has already been downloaded keeps working.

If only Google knows a translation into one of the seven newer languages, the app checks it: whether it leads back to the word, and what the dictionaries say by way of English. The form shows an unconfirmed variant with a note and doesn't fill it in by itself, and the bot and lists don't take it: it's better to admit that no translation was found than to teach a wrong one.

Without speech (and without listening exercises): Georgian, Armenian, Kazakh, Uzbek, Azerbaijani, Irish, Esperanto, Macedonian, Belarusian, Mongolian. Slovenian and Persian speak with voices on this computer, if they are installed.

## Voices on this computer

`npm run voices` installs the synthesiser [Piper](https://github.com/OHF-Voice/piper1-gpl) (GPL 3.0) and voices into `data/voice`; Python 3.12, 3.13 or 3.14 is needed. They can't be installed on a Mac with an Intel processor, because a package has no finished version for it. This is about 330 MB. Without them the app works as before. A separate process starts when a new word has to be recorded, takes about 280 MB of memory and ends after two idle minutes. Finished recordings are in `data/tts`.

| Language | Voice | Source and licence |
| --- | --- | --- |
| Slovenian | `sl_SI-artur-medium` | [ARTUR Studio](https://huggingface.co/datasets/ppisljar/artur_studio_tts/), CC BY 4.0 |
| Persian | `fa_IR-reza_ibrahim-medium` | [recordings by Hedayatfar and Ibrahim Walk](https://huggingface.co/datasets/mah92/Hedayatfar-Persian-Quran-Audio-Dataset), CC0 |

The list of voices is set in `server/voice.ts`, the checksums in `scripts/fetch-voices.ts`. It contains languages without any other speech in which a speech recognition program understands the voice about as well as it understands real people. Native speakers haven't listened to these voices. The numbers are in [DECISIONS.md](DECISIONS.md#voices-on-this-machine).

