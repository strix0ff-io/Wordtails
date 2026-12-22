// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Walks through the API behind the public address with initData signed by the real token,
// the way Telegram would do it. The test user is removed afterwards, also when a step has failed.
import type { AddResult, AppState, FinishResponse } from '../shared/api.ts'
import type { Exercise, Lesson, Response as Answer } from '../shared/types.ts'
import { removeUser, signIn, stopped, url } from './public.ts'

const init = signIn('ru')
const call = async <T>(method: string, p: string, body?: unknown, auth = `tma ${init}`): Promise<{ status: number; data: T }> => {
  const r = await fetch(`${url}/api/${p}`, { method, headers: { authorization: auth, 'x-timezone': 'Europe/Moscow', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: stopped })
  return { status: r.status, data: (r.headers.get('content-type')?.includes('json') ? await r.json() : await r.arrayBuffer()) as T }
}
const right = (ex: Exercise): Answer =>
  ex.type === 'fix' ? { index: ex.wrong, text: ex.answer } : ex.type === 'intro' ? { seen: true } : ex.type === 'trueFalse' ? { bool: ex.truth } : ex.type === 'match' ? { missed: [] }
    : ex.type === 'speed' ? { picks: ex.items.map((i) => i.correct) } : ex.type === 'tiles' || ex.type === 'typeTerm' || ex.type === 'typeTr' || ex.type === 'listenType' ? { text: ex.accept[0]! } : { choice: ex.correct }

try {
  const page = await fetch(url, { signal: stopped })
  console.log('page', page.status, (await page.text()).includes('<div id="app">'))
  console.log('no auth', (await call('GET', 'state', undefined, '')).status, '| dev login', (await call('GET', 'state', undefined, 'dev 1 ru')).status, '| tampered', (await call('GET', 'state', undefined, `tma ${init.replace('Check', 'Other')}`)).status)
  const st = (await call<AppState>('POST', 'courses', { lang: 'es', base: 'ru' })).data
  const c = st.course!.id
  console.log('suggest', (await call('GET', `courses/${c}/suggest?q=${encodeURIComponent('ventana')}`)).data)
  const added = (await call<AddResult>('POST', `courses/${c}/words`, { words: [{ term: 'ventana', translations: ['окно'] }, { term: 'perro', translations: ['собака'] }, { term: 'lluvia', translations: [] }] })).data
  console.log('added', added.added, 'failed', added.failed.length)
  const { lesson } = (await call<{ lesson: Lesson }>('POST', `courses/${c}/lesson`, { source: 'path' })).data
  console.log('lesson', lesson.exercises.map((e) => e.type).join(' '))
  const audio = await call<ArrayBuffer>('GET', `words/${lesson.exercises[0]!.wordIds[0]}/audio`)
  console.log('audio', audio.status, audio.data.byteLength)
  const fin = (await call<FinishResponse>('POST', 'finish', { lessonId: lesson.id, answers: lesson.exercises.map((e) => ({ id: e.id, attempt: 1, response: right(e) })) })).data
  console.log('result', fin.result.xpTotal, 'XP, streak', fin.state.streak.count, ', path', fin.state.course!.pathPos, ', quests', fin.state.today.quests.map((q) => `${q.kind} ${q.progress}/${q.target}`).join(', '))
} finally {
  await removeUser()
}
