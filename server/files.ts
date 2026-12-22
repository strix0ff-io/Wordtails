// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import fs from 'node:fs'

const BUSY = new Set(['EPERM', 'EACCES', 'EBUSY'])

/**
 * Windows refuses to rename or delete a file for the moment in which another program, such as a
 * virus scanner, has it open. Elsewhere the same errors mean something lasting and are not retried.
 */
export function patiently<T>(act: () => T, platform: string = process.platform): T {
  for (let wait = 10; ; wait *= 2) {
    try { return act() } catch (e) {
      if (platform !== 'win32' || wait > 700 || !BUSY.has((e as NodeJS.ErrnoException).code ?? '')) throw e
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, wait)
    }
  }
}
/** Puts a finished file in the place of an older one, so that nobody ever reads half of it. */
export const replaceFile = (from: string, to: string): void => patiently(() => fs.renameSync(from, to))
export const removeFile = (file: string): void => patiently(() => fs.rmSync(file, { force: true }))
