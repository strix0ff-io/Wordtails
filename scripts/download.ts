// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { createHash } from 'node:crypto'
import { once } from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'
import { removeFile, replaceFile } from '../server/files.ts'
import type { Tunnel } from '../server/platform.ts'

/**
 * Fetches a program or a voice and keeps it only when it is exactly the file that was looked at
 * when its checksum was written down. Until then it stands under another name, so that neither a
 * broken nor a foreign one is ever started.
 */
export async function download(url: string, file: string, sha256: string): Promise<void> {
  const res = await fetch(url, { signal: AbortSignal.timeout(600_000) })
  if (!res.ok || !res.body) throw new Error(`${url}: status ${res.status}`)
  const part = `${file}.tmp`
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const hash = createHash('sha256')
  try {
    const out = fs.createWriteStream(part, { mode: 0o600 })
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      hash.update(chunk)
      if (!out.write(chunk)) await once(out, 'drain')
    }
    // Windows renames a file only after it has been closed.
    await new Promise<void>((go, fail) => { out.once('error', fail).once('close', go).end() })
    const got = hash.digest('hex')
    if (got !== sha256) throw new Error(`${url}: checksum ${got} instead of ${sha256}`)
    replaceFile(part, file)
  } finally { removeFile(part) }
}

/** One file out of a tar archive: every entry is a header of 512 bytes and the contents, filled up to a multiple of 512. */
export function fromTar(tar: Buffer, name: string): Buffer {
  for (let at = 0; at + 512 <= tar.length && tar[at] !== 0;) {
    const field = (from: number, to: number) => tar.toString('latin1', at + from, at + to).replace(/\0.*$/s, '').trim()
    const size = Number.parseInt(field(124, 136), 8) || 0
    if (field(0, 100).replace(/^\.\//, '') === name) return tar.subarray(at + 512, at + 512 + size)
    at += 512 + Math.ceil(size / 512) * 512
  }
  throw new Error(`${name} is not in the archive`)
}

/** Fetches cloudflared, which comes as a program or, for macOS, packed into an archive. */
export async function fetchTunnel({ url, sha256, packed }: Tunnel, file: string): Promise<void> {
  if (!packed) { await download(url, file, sha256); return }
  const archive = `${file}.tgz`
  const part = `${file}.tmp`
  try {
    await download(url, archive, sha256)
    fs.writeFileSync(part, fromTar(gunzipSync(fs.readFileSync(archive)), 'cloudflared'))
    replaceFile(part, file)
  } finally { removeFile(archive); removeFile(part) }
}
