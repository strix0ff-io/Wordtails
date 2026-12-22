// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import '@fontsource-variable/nunito'
import { render } from 'preact'
import { App } from './app.tsx'
import './characters/characters.css'
import './styles.css'
import { recallTyping } from './lesson/typing.ts'
import { announceLang, guess, loadLocale } from './locale.ts'
import { boot, watchViewport } from './tg.ts'

boot()
announceLang(guess)
watchViewport()
void recallTyping()
// The greeting would otherwise appear in another font and change a moment later. A slow or missing
// font holds the app up for a second at most.
const font = Promise.all(['Привет', 'Hello'].map((s) => document.fonts.load('800 17px "Nunito Variable"', s))).catch(() => undefined)
const ready = Promise.race([font, new Promise((r) => setTimeout(r, 1000))])
// Without its texts the app can still say that there is no connection, see Trouble.
const texts = loadLocale(guess).catch(() => undefined)
void Promise.all([ready, texts]).then(() => render(<App />, document.getElementById('app')!))
