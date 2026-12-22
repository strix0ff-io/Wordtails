// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// The time and the chance of the README pictures: every run and every language gets the same ones.
// Loaded into the development server with `node --import`, and written into the page by film.ts.

/** A Thursday morning in spring, so that nobody in the app talks about Mondays or late hours. */
export const START = new Date(2026, 4, 14, 10, 30).getTime()

export const chance = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

if (process.env.README_CLOCK) {
  const Real = Date
  const shift = START - Real.now()
  globalThis.Date = class extends Real {
    constructor(...a: unknown[]) { if (a.length) super(...(a as [number])); else super(Real.now() + shift) }
    static override now() { return Real.now() + shift }
  } as DateConstructor
  Math.random = chance(Number(process.env.README_CLOCK))
}
