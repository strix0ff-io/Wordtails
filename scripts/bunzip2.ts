// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Unpacks .bz2, the format of the Tatoeba exports. Node brings no such thing, Windows has no
// program for it, and the packages that could do it are no longer looked after.

const CRC = Uint32Array.from({ length: 256 }, (_, i) => { let c = i << 24; for (let k = 0; k < 8; k++) c = c & 0x80000000 ? (c << 1) ^ 0x04c11db7 : c << 1; return c >>> 0 })
const BLOCK = 0x314159265359
const END = 0x177245385090
const MAX_CODE = 20

/** Reads bits, the highest first. Asks for more bytes only between two blocks. */
class Bits {
  data: Buffer = Buffer.alloc(0)
  at = 0
  private held = 0
  private count = 0
  bits(n: number): number {
    while (this.count < n) {
      if (this.at >= this.data.length) throw new Error('bzip2: the file ends too early')
      this.held = (this.held << 8 | this.data[this.at++]!) >>> 0
      this.count += 8
    }
    this.count -= n
    const v = this.held >>> this.count & (1 << n) - 1
    this.held &= (1 << this.count) - 1
    return v
  }
  long(n: number): number { let v = 0; for (; n > 0; n -= 8) v = v * 256 + this.bits(8); return v }
  align() { this.count = 0; this.held = 0 }
  get left() { return this.data.length - this.at }
  add(more: Buffer) { this.data = Buffer.concat([this.data.subarray(this.at), more]); this.at = 0 }
}

/** A code table: where each length ends, what to subtract, and the symbols in order. */
interface Table { limit: Int32Array; base: Int32Array; symbols: Uint16Array }
function table(lengths: Uint8Array): Table {
  const limit = new Int32Array(MAX_CODE + 2).fill(-1)
  const base = new Int32Array(MAX_CODE + 2)
  const symbols = new Uint16Array(lengths.length)
  let code = 0
  let n = 0
  for (let len = 1; len <= MAX_CODE; len++) {
    base[len] = code - n
    for (let s = 0; s < lengths.length; s++) if (lengths[s] === len) { symbols[n++] = s; code++ }
    limit[len] = code - 1
    code <<= 1
  }
  return { limit, base, symbols }
}

function block(r: Bits, size: number, tt: Uint32Array): Buffer {
  const expected = r.long(32)
  if (r.bits(1)) throw new Error('bzip2: randomised blocks are not supported')
  const start = r.bits(24)
  const used: number[] = []
  const groups = r.bits(16)
  for (let i = 0; i < 16; i++) if (groups & 0x8000 >> i) { const m = r.bits(16); for (let k = 0; k < 16; k++) if (m & 0x8000 >> k) used.push(i * 16 + k) }
  const tables = r.bits(3)
  const count = r.bits(15)
  if (!used.length || tables < 2 || tables > 6 || !count) throw new Error('bzip2: damaged file')
  const order = Array.from({ length: tables }, (_, i) => i)
  const selectors = new Uint8Array(count)
  for (let i = 0; i < count; i++) {
    let j = 0
    while (r.bits(1)) if (++j >= tables) throw new Error('bzip2: damaged file')
    order.unshift(...order.splice(j, 1))
    selectors[i] = order[0]!
  }
  const symbols = used.length + 2
  const codes = Array.from({ length: tables }, () => {
    const lengths = new Uint8Array(symbols)
    let len = r.bits(5)
    for (let i = 0; i < symbols; i++) {
      while (r.bits(1)) len += r.bits(1) ? -1 : 1
      if (len < 1 || len > MAX_CODE) throw new Error('bzip2: damaged file')
      lengths[i] = len
    }
    return table(lengths)
  })

  // Numbers of recently used bytes and lengths of runs, turned back into the shuffled text.
  const front = Uint8Array.from(used)
  const freq = new Uint32Array(256)
  let n = 0
  let run = 0
  let weight = 1
  for (let g = 0, left = 0, t = codes[0]!; ; left--) {
    if (!left) { if (g >= count) throw new Error('bzip2: damaged file'); t = codes[selectors[g++]!]!; left = 50 }
    let len = 1
    let code = r.bits(1)
    while (code > t.limit[len]!) { if (++len > MAX_CODE) throw new Error('bzip2: damaged file'); code = code << 1 | r.bits(1) }
    const s = t.symbols[code - t.base[len]!]!
    if (s < 2) { run += weight << s; weight <<= 1; if (run > size) throw new Error('bzip2: damaged file'); continue }
    if (run) {
      if (n + run > size) throw new Error('bzip2: damaged file')
      tt.fill(front[0]!, n, n + run)
      freq[front[0]!]! += run
      n += run
      run = 0
      weight = 1
    }
    if (s === symbols - 1) break
    if (n >= size) throw new Error('bzip2: damaged file')
    const b = front[s - 1]!
    front.copyWithin(1, 0, s - 1)
    front[0] = b
    freq[b]!++
    tt[n++] = b
  }
  if (start >= n) throw new Error('bzip2: damaged file')

  // The upper bits of each number say where the next byte stands.
  const from = new Uint32Array(256)
  for (let i = 1; i < 256; i++) from[i] = from[i - 1]! + freq[i - 1]!
  for (let i = 0; i < n; i++) tt[from[tt[i]! & 255]!++]! |= i << 8

  let out = Buffer.allocUnsafe(n * 2)
  let length = 0
  let crc = 0xffffffff
  let same = 0
  let last = -1
  for (let i = 0, p = tt[start]! >>> 8; i < n; i++) {
    const b = tt[p]! & 255
    p = tt[p]! >>> 8
    // Four equal bytes are followed by the number of further ones.
    const times = same === 4 ? b : 1
    const byte = same === 4 ? last : b
    if (length + times > out.length) out = Buffer.concat([out], out.length * 2 + 256)
    for (let k = 0; k < times; k++) { out[length++] = byte; crc = crc << 8 ^ CRC[(crc >>> 24 ^ byte) & 255]! }
    same = same === 4 ? 0 : b === last ? same + 1 : 1
    last = same ? b : -1
  }
  if ((~crc >>> 0) !== expected) throw new Error('bzip2: wrong checksum')
  return out.subarray(0, length)
}

/** Gives the contents piece by piece, for files that would not fit into memory. */
export async function* bunzip2(source: AsyncIterable<Buffer>): AsyncGenerator<Buffer> {
  const r = new Bits()
  const input = source[Symbol.asyncIterator]()
  let over = false
  // A packed block is hardly ever larger than its contents.
  const fill = async () => { const parts: Buffer[] = []; let have = r.left; while (!over && have < 1_200_000) { const x = await input.next(); if (x.done) over = true; else { parts.push(x.value); have += x.value.length } } if (parts.length) r.add(Buffer.concat(parts)) }
  await fill()
  // Several packed files in a row are one text.
  do {
    if (r.bits(16) !== 0x425a || r.bits(8) !== 0x68) throw new Error('bzip2: not a .bz2 file')
    const size = (r.bits(8) - 48) * 100_000
    if (size < 100_000 || size > 900_000) throw new Error('bzip2: not a .bz2 file')
    const tt = new Uint32Array(size)
    for (;;) {
      await fill()
      const kind = r.long(48)
      if (kind === END) { r.long(32); r.align(); break }
      if (kind !== BLOCK) throw new Error('bzip2: damaged file')
      yield block(r, size, tt)
    }
    await fill()
  } while (r.left)
}
