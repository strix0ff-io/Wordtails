// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Says in one sentence what this computer lacks, before anything else is started:
// node scripts/requirements.js start | data | dev | packages | voices | node
// Plain JavaScript, because an older Node cannot even read the TypeScript of the other scripts.
// What the systems need is in server/platform.ts, which is loaded only when Node is new enough.
import { spawnSync } from 'child_process'
import fs from 'fs'
import { fileURLToPath } from 'url'

/** What is wrong with this version of Node.js, or null. */
export function oldNode(version) {
  return Number(version.split('.')[0]) < 24 ? `Node.js 24 or newer is needed, this is ${version}: https://nodejs.org` : null
}

async function check(command) {
  const old = oldNode(process.versions.node)
  if (old) return old
  const { missing, packagesReady } = await import('../server/platform.ts')
  return missing(command, {
    platform: process.platform, arch: process.arch, env: process.env,
    runs: (program, args) => spawnSync(program, args, { stdio: 'ignore', windowsHide: true }).status === 0,
    has: (file) => fs.existsSync(new URL(`../${file.replace(/\\/g, '/')}`, import.meta.url)),
    packaged: () => packagesReady(fileURLToPath(new URL('..', import.meta.url))),
  })
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  check(process.argv[2]).then((problem) => { if (problem) { console.error(problem); process.exitCode = 1 } })
}
