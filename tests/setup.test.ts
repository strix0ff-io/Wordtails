// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// What somebody meets who sets the app up for the first time and something is not as it should be:
// every time one or two sentences that say what to do, and never the inside of the program.
import './offline.ts'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { after, describe, test } from 'node:test'
import { tunnelFile } from '../server/platform.ts'
import { Project, until } from './project.ts'

const PROGRAM = /\n\s+at |ERR_|Node\.js v/
const project = async (o?: { packages: boolean }) => { const p = await Project.copy(o); after(() => p.clean()); return p }

describe('setting up', { concurrency: true }, () => {
  test('before the first start, commands that need packages say what comes first', async () => {
    const p = await project({ packages: false })
    for (const args of [['run', 'data', 'en'], ['run', 'dev:server'], ['run', 'typecheck'], ['run', 'build'], ['test']]) {
      const r = await p.npm(...args)
      assert.equal(r.code, 1, args.join(' '))
      assert.match(r.said, /Run "npm start" first/)
      assert.doesNotMatch(r.said, PROGRAM)
    }
    assert.match((await p.npm('run', 'status')).said, /Not running\. Start command: npm start/)
  })

  test('packages that were only half installed are installed again, and a failure is explained', async () => {
    const p = await project({ packages: false })
    fs.mkdirSync(p.file('node_modules', 'vite'), { recursive: true })
    p.extra = { npm_config_offline: 'true' } // the home folder is empty, so npm finds nothing
    const r = await p.npm('start')
    assert.equal(r.code, 1)
    assert.match(r.said, /Dependency installation[\s\S]*The packages could not be installed.*proxy, VPN or firewall/)
    assert.doesNotMatch(r.said, /\n\s+at |Application build/)
    assert.equal(p.state(), null)
  })

  test('a cloudflared from another system is fetched again, and a failed download is explained', async () => {
    const p = await project()
    const file = p.file(tunnelFile(process.platform))
    fs.rmSync(file)
    fs.writeFileSync(file, 'made for another system', { mode: 0o755 })
    const r = await p.npm('start')
    assert.equal(r.code, 1)
    assert.match(r.said, /cloudflared could not be downloaded from github\.com.*proxy, VPN or firewall.*npm start/)
    assert.doesNotMatch(r.said, PROGRAM)
  })

  test('without a connection the language data is not tried for hours', async () => {
    const p = await project()
    const r = await p.npm('run', 'data', 'en')
    assert.equal(r.code, 1)
    assert.match(r.said, /cannot be reached.*proxy, VPN or firewall.*npm run data/)
    assert.doesNotMatch(r.said, PROGRAM)
  })

  test('a tunnel that does not open and a refused token are named, while the app keeps trying', async () => {
    const p = await project()
    fs.writeFileSync(p.file('tunnel.js'), "console.error('failed to request quick Tunnel')\nprocess.exitCode = 1\n")
    fs.writeFileSync(p.file('.env.txt'), '')
    const start = p.npm('start')
    await until('two attempts', async () => p.state()?.restarts.tunnel === 2 && await p.healthy(), 60)
    assert.match((await p.npm('run', 'status')).said, /called \.env\.txt\. Rename it to \.env/)
    fs.writeFileSync(p.file('.env'), `TELEGRAM_BOT_TOKEN=123456789:${'A'.repeat(35)}\n`)
    let said = ''
    await until('the refusal is known', async () => { said = (await p.npm('run', 'status')).said; return /refuses/.test(said) }, 30)
    assert.match(said, /Tunnel: +not open/)
    assert.match(said, /could not be opened so far.*proxy, VPN or firewall.*keeps trying/)
    assert.match(said, /Bot: +Telegram refuses the token in \.env.*@BotFather.*npm run restart/)
    assert.ok(!said.includes('A'.repeat(35)) && !p.log().includes('A'.repeat(35)))
    // It keeps trying, and opens as soon as whatever was in the way is gone.
    fs.writeFileSync(p.file('tunnel.js'), "console.log('https://stand-in.trycloudflare.com')\nsetInterval(() => {}, 1000)\n")
    await start
    const now = (await p.npm('run', 'status')).said
    assert.match(now, /Tunnel: +working/)
    assert.doesNotMatch(now, /so far/)
  })
})
