// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Words can be built from letters or written with the phone's own keyboard. Whoever has chosen once
// is not asked again, so the choice is kept on the phone.
import { signal } from '@preact/signals'
import { keep, recall, recallAnywhere } from '../vault.ts'

const KEY = 'tiles-keyboard'
export const typing = signal(recall<boolean>(KEY) ?? false)
let chosen = false
export function setTyping(on: boolean): void { chosen = true; typing.value = on; keep(KEY, on) }
/** The app's address changes now and then, and its own storage with it; Telegram keeps a second copy. */
export async function recallTyping(): Promise<void> { const v = await recallAnywhere<boolean>(KEY); if (v !== null && !chosen) typing.value = v }

/**
 * Enter, unless it belongs to the keyboard: in Japanese and Chinese it takes the characters that are
 * offered, and the answer is not finished yet. Safari reports that press only by its old number.
 */
export const isEnter = (e: KeyboardEvent): boolean => e.key === 'Enter' && !e.isComposing && e.keyCode !== 229
