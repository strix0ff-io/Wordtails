// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { parentPort, workerData } from 'node:worker_threads'
import nspell from 'nspell'

const { aff, dic, words } = workerData as { aff: Uint8Array; dic: Uint8Array; words: string[] }
const s = nspell(Buffer.from(aff), Buffer.from(dic))
parentPort!.postMessage(words.filter((w) => s.correct(w) || s.correct(w.charAt(0).toUpperCase() + w.slice(1))))
