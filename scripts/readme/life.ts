// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// What the person in the README pictures has done so far: a course, a week of lessons, some buttons.
import path from 'node:path'
import { createStore } from '../../server/setup.ts'
import { nodeKind } from '../../shared/economy.ts'
import type { Lang } from '../../shared/i18n/index.ts'
import type { Exercise, Response as Given } from '../../shared/types.ts'
import { START } from './clock.ts'

const LANGS = ['en', 'es', 'ru', 'fr', 'zh', 'ja', 'de', 'it', 'ar']
/** The same words in the order of LANGS, with a sentence in English and in Spanish. */
const WORDS = `
letter|carta|письмо|lettre|信|手紙|Brief|lettera|رسالة|There was a letter under the door.|Había una carta debajo de la puerta.
button|botón|пуговица|bouton|纽扣|ボタン|Knopf|bottone|زر|My coat has lost a button.|A mi abrigo le falta un botón.
pencil|lápiz|карандаш|crayon|铅笔|鉛筆|Bleistift|matita|قلم رصاص|She always writes with a pencil.|Siempre escribe con lápiz.
silence|silencio|тишина|silence|寂静|静けさ|Stille|silenzio|صمت|He listened to the silence.|Escuchó el silencio.
butterfly|mariposa|бабочка|papillon|蝴蝶|蝶|Schmetterling|farfalla|فراشة|A butterfly landed on my book.|Una mariposa se posó en mi libro.
rain|lluvia|дождь|pluie|雨|雨|Regen|pioggia|مطر|I like the sound of the rain.|Me gusta el sonido de la lluvia.
window|ventana|окно|fenêtre|窗户|窓|Fenster|finestra|نافذة|Please open the window.|Abre la ventana, por favor.
bridge|puente|мост|pont|桥|橋|Brücke|ponte|جسر|We met on the old bridge.|Nos vimos en el puente viejo.
lighthouse|faro|маяк|phare|灯塔|灯台|Leuchtturm|faro|منارة|You can see the lighthouse from here.|Desde aquí se ve el faro.
shadow|sombra|тень|ombre|影子|影|Schatten|ombra|ظل|The cat is afraid of its own shadow.|El gato tiene miedo de su propia sombra.
cheese|queso|сыр|fromage|奶酪|チーズ|Käse|formaggio|جبن|Who has eaten all the cheese?|¿Quién se ha comido todo el queso?
suitcase|maleta|чемодан|valise|行李箱|スーツケース|Koffer|valigia|حقيبة سفر|My suitcase is too heavy.|Mi maleta pesa demasiado.
star|estrella|звезда|étoile|星星|星|Stern|stella|نجمة|Every hotel wants one more star.|Todos los hoteles quieren una estrella más.
hug|abrazo|объятие|câlin|拥抱|ハグ|Umarmung|abbraccio|عناق|She gave me a big hug.|Me dio un gran abrazo.
`.trim().split('\n').map((l) => l.split('|'))

/** Everybody learns English, and who reads English learns Spanish. */
export const courseOf = (ui: Lang) => (ui === 'en' ? 'es' : 'en')

const right = (ex: Exercise): Given => {
  switch (ex.type) {
    case 'intro': return { seen: true }
    case 'fix': return { index: ex.wrong, text: ex.answer }
    case 'trueFalse': return { bool: ex.truth }
    case 'match': return { missed: [] }
    case 'speed': return { picks: ex.items.map((i) => i.correct) }
    case 'tiles': case 'typeTerm': case 'typeTr': case 'listenType': return { text: ex.accept[0]! }
    default: return { choice: ex.correct }
  }
}

/** Plays `days` days without a screen and leaves the database in `data`. */
export async function live(data: string, ui: Lang, o: { days?: number; /** More lessons on the first day. */ extra?: number; buttons?: number; owned?: string[]; words?: number } = {}): Promise<void> {
  const { days = 6, extra = 0, buttons = 415, owned = [], words = WORDS.length } = o
  // No sounds are needed for days that nobody hears.
  const real = globalThis.fetch
  globalThis.fetch = (async () => new Response(null, { status: 404 })) as typeof fetch
  const clock = { now: START - days * 86_400_000 }
  const store = createStore(data, path.join(data, 'tts'), () => clock.now)
  store.ensureUser(1, 'Dev', ui, 'Europe/Berlin')
  const lang = courseOf(ui)
  const course = store.createCourse(1, lang, ui)
  await store.addWords(1, course, WORDS.slice(0, words).map((w) => ({ term: w[LANGS.indexOf(lang)]!, translations: [w[LANGS.indexOf(ui)]!], example: w[lang === 'en' ? 9 : 10]! })))
  store.updateSettings(1, { onboarded: true, goal: 20, listening: false })
  for (let day = 0; day < days; day++) {
    for (let n = 0; n < (day ? 2 : 2 + extra); n++) {
      if (nodeKind(store.state(1).course!.pathPos) === 'chest') store.openChest(1, course)
      const l = await store.startLesson(1, course, 'path')
      store.finishLesson(1, l.id, l.exercises.map((ex) => ({ id: ex.id, response: right(ex), attempt: 1 })))
      clock.now += 600_000
    }
    clock.now = START - (days - 1 - day) * 86_400_000
  }
  store.db.prepare('UPDATE users SET buttons = ?, owned = ? WHERE id = 1').run(buttons, JSON.stringify(owned))
  await new Promise((r) => setTimeout(r, 1500))
  store.db.close()
  globalThis.fetch = real
}
