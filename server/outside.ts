// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Answers of services that belong to others. They are free and unofficial, so nothing about them
// is promised: not the size, not the form, not even that it is the service that answers.

/** Reads a body, but no more of it than such an answer can reasonably have. */
export async function readBytes(res: Response, max: number): Promise<Buffer> {
  const parts: Uint8Array[] = []
  let size = 0
  for await (const part of (res.body ?? []) as AsyncIterable<Uint8Array>) {
    size += part.length
    if (size > max) throw new Error('answer too long')
    parts.push(part)
  }
  return Buffer.concat(parts)
}
/** An answer with a few dozen translations or sentences stays far below this. */
export const readAnswer = async (res: Response): Promise<unknown> => JSON.parse((await readBytes(res, 2_000_000)).toString('utf8'))

export const text = (x: unknown): string => (typeof x === 'string' ? x : '')
export const list = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.filter((y) => y && typeof y === 'object') as Record<string, unknown>[] : [])
