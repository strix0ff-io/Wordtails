// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Starting, crashing, stopping and restarting with real processes, the same on every system.
import './offline.ts'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import { DatabaseSync } from 'node:sqlite'
import { after, describe, test } from 'node:test'
import { alive, Project, sleep, until } from './project.ts'

/** The database of a stopped app: whole, and complete in one file unless the server was killed. */
function whole(p: Project, closed = true): void {
  if (closed) assert.ok(!fs.existsSync(p.file('data', 'app.db-wal')), 'closed in order, so nothing is left to be merged')
  const db = new DatabaseSync(p.file('data', 'app.db'))
  assert.equal((db.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check, 'ok')
  assert.equal((db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }).n, 0)
  db.close()
}
const pids = (p: Project) => { const s = p.state(); return s ? [s.supervisor, s.app!, s.tunnel!] : [] }
const gone = (list: number[]) => until('every process is gone', () => !list.some(alive), 10)

describe('real processes', { concurrency: true }, () => {
  test('start, status, a crash of each part, restart and stop', async () => {
    const p = await Project.copy()
    const other = await Project.copy()
    after(async () => { await p.clean(); await other.clean() })
    const [begun] = await Promise.all([p.npm('start'), other.npm('start')])
    assert.equal(begun.code, 0, begun.said + p.log())
    assert.match(begun.said, /Server: +working/)
    assert.match(begun.said, /no token in \.env/)
    const neighbours = pids(other)
    assert.equal(neighbours.length, 3)

    const first = p.state()!
    assert.ok([first.supervisor, first.app!, first.tunnel!].every(alive))
    assert.match((await p.npm('start')).said, /Already running/)
    assert.equal(p.state()!.supervisor, first.supervisor)

    process.kill(first.app!, 'SIGKILL')
    process.kill(first.tunnel!, 'SIGKILL')
    await until('server and tunnel come back', async () => { const s = p.state(); return !!s?.app && !!s.tunnel && s.app !== first.app && s.tunnel !== first.tunnel && await p.healthy() })
    assert.equal(p.state()!.supervisor, first.supervisor)
    assert.deepEqual(p.state()!.restarts, { app: 1, tunnel: 1 })

    const before = pids(p)
    const again = await p.npm('run', 'restart')
    assert.equal(again.code, 0, again.said + p.log())
    await gone(before)
    assert.ok(await p.healthy())
    const status = await p.npm('run', 'status')
    assert.equal(status.code, 0, status.said)
    assert.match(status.said, /Tunnel: +working/)

    const last = pids(p)
    const stopped = await p.npm('stop')
    assert.equal(stopped.code, 0, stopped.said)
    assert.match(stopped.said, /Stopped\./)
    await gone(last)
    assert.equal(p.state(), null)
    assert.ok(!fs.existsSync(p.file('data', 'control.sock')))
    whole(p)
    assert.match((await p.npm('stop')).said, /Not running/)
    assert.equal((await p.npm('run', 'status')).code, 1)

    assert.deepEqual(pids(other), neighbours, 'the other folder has noticed nothing')
    assert.ok(neighbours.every(alive))
    await other.npm('stop')
    await gone(neighbours)
    whole(other)
  })

  test('a killed supervisor leaves nothing behind, and a process with its old number is left alone', async () => {
    const p = await Project.copy()
    const foreign = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore', windowsHide: true })
    after(async () => { foreign.kill(); await p.clean() })
    assert.equal((await p.npm('start')).code, 0, p.log())
    const old = pids(p)
    const s = p.state()!
    process.kill(s.supervisor, 'SIGKILL')
    // Nobody is there to stop the server, it has to notice by itself.
    await until('the server leaves', () => !alive(s.app!), 10)
    assert.match((await p.npm('run', 'status')).said, /Not running/)
    assert.match((await p.npm('stop')).said, /Not running/)
    await gone(old)
    // Windows ends the server together with the supervisor, elsewhere it closes the database first.
    whole(p, process.platform !== 'win32')

    const pid = foreign.pid!
    fs.writeFileSync(p.file('data', 'runtime.json'), JSON.stringify({ ...s, supervisor: pid, app: pid, tunnel: pid }))
    assert.match((await p.npm('stop')).said, /Not running/)
    assert.match((await p.npm('run', 'status')).said, /Not running/)
    assert.equal((await p.npm('start')).code, 0, p.log())
    assert.ok(alive(pid) && !pids(p).includes(pid))
    const now = pids(p)

    // A request that has begun is answered before the server goes.
    const slow = net.connect(p.port, '127.0.0.1')
    let answer = ''
    slow.setEncoding('utf8').on('data', (d: string) => { answer += d }).on('error', () => undefined)
    slow.write('GET /healthz HTTP/1.1\r\nHost: x\r\n')
    await sleep(300)
    const stopping = p.npm('stop')
    await until('the server takes no new requests', async () => !await p.healthy(), 10)
    slow.write('\r\n')
    assert.equal((await stopping).code, 0)
    assert.match(answer, /^HTTP\/1\.1 200/)
    await gone(now)
    assert.ok(alive(pid))
    whole(p)
  })
})
