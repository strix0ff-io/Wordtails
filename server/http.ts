// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import fs from 'node:fs'
import http from 'node:http'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import type { FinishResponse } from '../shared/api.ts'
import { defaultLang } from '../shared/i18n/index.ts'
import { CHECK_USER, type AuthResult } from './auth.ts'
import { log } from './config.ts'
import { AppError, type Store } from './store.ts'

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.json': 'application/json',
}
interface Asset { type: string; raw: Buffer; br?: Buffer; gz?: Buffer; immutable: boolean; /** The content security policy of a page. */ csp?: string }

/** The built client is small, so it is kept in memory and survives hiccups of the disk. */
export function loadAssets(dir: string): Map<string, Asset> {
  const out = new Map<string, Asset>()
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name)
      if (e.isDirectory()) { walk(f); continue }
      const type = MIME[path.extname(e.name)]
      if (!type) continue
      const raw = fs.readFileSync(f)
      const url = '/' + path.relative(dir, f).split(path.sep).join('/')
      const text = /^(text|image\/svg|application\/json)/.test(type)
      out.set(url, { type, raw, immutable: url.startsWith('/assets/'), ...(text ? { br: brotliCompressSync(raw), gz: gzipSync(raw) } : {}), ...(type.startsWith('text/html') ? { csp: policy(raw.toString('utf8')) } : {}) })
    }
  }
  if (fs.existsSync(dir)) walk(dir)
  return out
}

export interface HttpOptions {
  store: Store
  assets: () => Map<string, Asset>
  /** Decides who is asking. The production server only ever passes the initData check here. */
  authenticate: (req: http.IncomingMessage) => AuthResult
  ready?: () => boolean
  /** Sends the user's words to their chat as files. Missing while there is no bot. */
  sendWords?: (userId: number) => Promise<boolean>
}

/** Scripts inside the page are allowed one by one, by the hash of what the build has put there. Browsers read every line ending as \n. */
const policy = (html: string): string => [
  "default-src 'self'", `script-src 'self' https://telegram.org${[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => ` 'sha256-${createHash('sha256').update(m[1]!.replace(/\r\n?/g, '\n')).digest('base64')}'`).join('')}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:",
  "connect-src 'self'", "media-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
  "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org",
].join('; ')

async function readJson(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const c of req) {
    size += (c as Buffer).length
    if (size > 1_000_000) throw new AppError('too-large', 413)
    chunks.push(c as Buffer)
  }
  if (!size) return {}
  try {
    const v: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>
  } catch { /* handled below */ }
  throw new AppError('bad-json')
}

/** A few requests a second are plenty for one person; suggestions hit outside services and get less. */
class Limiter {
  private hits = new Map<string, { n: number; until: number }>()
  check(key: string, max: number, ms: number) {
    const now = Date.now()
    const h = this.hits.get(key)
    if (!h || h.until < now) {
      if (this.hits.size > 10_000) this.hits.clear()
      this.hits.set(key, { n: 1, until: now + ms })
    } else if (++h.n > max) throw new AppError('slow-down', 429)
  }
}

export function createServer(o: HttpOptions): http.Server {
  const { store } = o
  const limiter = new Limiter()

  const api = async (req: http.IncomingMessage, res: http.ServerResponse, url: URL): Promise<unknown> => {
    const auth = o.authenticate(req)
    if (!auth.ok) throw new AppError(auth.reason === 'expired' ? 'expired' : 'unauthorized', 401)
    const uid = auth.user.id
    limiter.check(`all:${uid}`, 600, 60_000)
    const tz = req.headers['x-timezone']
    store.ensureUser(uid, auth.user.first_name, defaultLang(auth.user.language_code), typeof tz === 'string' ? tz : undefined)
    if (auth.user.allows_write_to_pm && !store.user(uid).chat_ok) store.setChatOk(uid, true)

    const seg = url.pathname.split('/').slice(2)
    const id = Number(seg[1])
    const route = `${req.method} ${seg.map((s) => (/^\d+$/.test(s) ? ':id' : s)).join('/')}`
    // Almost every answer holds the whole state, which takes a moment when the list is long.
    if (!/audio$/.test(route)) limiter.check(`work:${uid}`, 300, 60_000)
    const state = () => store.state(uid)
    /** Each of these may ask a service that belongs to others. */
    const asks = () => { limiter.check(`ask:${uid}`, 120, 60_000); limiter.check(`ask-day:${uid}`, 6000, 86_400_000) }
    const link = (start: string) => { if (!store.botName) throw new AppError('no-chat', 409); return `https://t.me/${store.botName}?start=${start}` }

    switch (route) {
      case 'GET state': store.warmUp(uid); return state()
      case 'GET courses/:id/words': return { words: store.words(uid, id) }
      case 'GET courses/:id/suggest': {
        asks()
        return store.lookup(uid, id, url.searchParams.get('q'))
      }
      case 'GET courses/:id/phrases': {
        asks()
        return store.phrases(uid, id, url.searchParams.get('q'))
      }
      case 'GET courses/:id/article': {
        asks()
        return store.article(uid, id, url.searchParams.get('q'))
      }
      case 'GET courses/:id/theme': limiter.check(`theme:${uid}`, 30, 60_000); return { words: await store.themeWords(uid, id, url.searchParams.get('name')) }
      case 'GET courses/:id/sample/:id/audio':
      case 'GET words/:id/audio': {
        const file = seg[2] === 'sample' ? await store.sampleAudio(uid, id, Number(seg[3])) : await store.wordAudio(uid, id)
        if (!file) throw new AppError('no-audio', 404)
        // The address holds the number of the word, and its text can change: the browser has to ask
        // whether its copy still belongs to it. The name of the file comes from the text.
        const etag = `"${path.basename(file)}"`
        const head = { 'cache-control': 'private, no-cache', etag }
        if (req.headers['if-none-match'] === etag) { res.writeHead(304, head).end(); return undefined }
        const data = fs.readFileSync(file)
        res.writeHead(200, { ...head, 'content-type': file.endsWith('.wav') ? 'audio/wav' : 'audio/mpeg', 'content-length': data.length }).end(data)
        return undefined
      }
    }
    if (req.method === 'GET') throw new AppError('not-found', 404)

    const body = await readJson(req)
    switch (route) {
      case 'POST settings': store.updateSettings(uid, body); return state()
      case 'POST notice': store.dismissNotice(uid); return state()
      case 'POST courses': store.createCourse(uid, body.lang, body.base); store.warmUp(uid); return state()
      case 'POST courses/:id/select': store.selectCourse(uid, id); store.warmUp(uid); return state()
      case 'POST courses/:id/restore': store.restoreCourse(uid, id); return state()
      case 'DELETE courses/:id': store.deleteCourse(uid, id); return state()
      case 'POST courses/:id/words': {
        limiter.check(`add:${uid}`, 60, 60_000)
        return store.addWords(uid, id, body.words)
      }
      case 'POST courses/:id/chest': { const reward = store.openChest(uid, id); return { reward, state: state() } }
      // Building a lesson compares every word of the course with every other one.
      case 'POST courses/:id/lesson': limiter.check(`lesson:${uid}`, 20, 60_000); return { lesson: await store.startLesson(uid, id, body.source) }
      case 'POST courses/:id/trial': limiter.check(`lesson:${uid}`, 20, 60_000); return { lesson: await store.trialLesson(uid, id) }
      case 'POST courses/:id/unit': store.nameUnit(uid, id, body.unit, body.name); return state()
      case 'PATCH words/:id': store.updateWord(uid, id, body); return state()
      case 'POST words/:id/snooze': store.snooze(uid, id, body.on !== false); return state()
      case 'POST words/:id/next': store.learnNext(uid, id, body.on !== false); return state()
      case 'POST words/delete': store.deleteWords(uid, body.ids); return state()
      case 'POST courses/:id/undo': { const undone = store.undoBatch(uid, id, body.batch); return { undone, state: state() } }
      case 'POST courses/:id/share': {
        limiter.check(`share:${uid}`, 30, 60_000)
        const s = store.shareWords(uid, id, body.ids)
        return { url: link(s.start), count: s.count }
      }
      case 'POST friend/invite': return { url: link(store.inviteFriend(uid)) }
      // Only what the check of the public address has left: nobody else is removed this way.
      case 'DELETE user': if (uid !== CHECK_USER) break; store.removeUser(uid); return { ok: true }
      case 'DELETE friend': store.leaveFriend(uid); return state()
      case 'DELETE words/:id': store.deleteWord(uid, id); return state()
      case 'POST finish': {
        const result = store.finishLesson(uid, body.lessonId, body.answers)
        return { result, state: state() } satisfies FinishResponse
      }
      case 'POST abandon': store.abandonLesson(uid, body.lessonId, body.answers, body.at); return state()
      case 'POST export': {
        limiter.check(`export:${uid}`, 5, 600_000)
        if (!o.sendWords || !store.user(uid).chat_ok) throw new AppError('no-chat', 409)
        if (!await o.sendWords(uid)) throw new AppError('no-chat', 409)
        return { ok: true }
      }
      case 'POST shop/buy': store.buy(uid, body.item); return state()
      case 'POST shop/wear': store.wear(uid, body.who, body.slot, body.item ?? null); return state()
    }
    throw new AppError('not-found', 404)
  }

  const serveStatic = (req: http.IncomingMessage, res: http.ServerResponse, pathname: string) => {
    const assets = o.assets()
    const isPage = !path.extname(pathname)
    const a = assets.get(isPage ? '/index.html' : pathname)
    if (!a || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return }
    const accept = String(req.headers['accept-encoding'] ?? '')
    const enc = a.br && /\bbr\b/.test(accept) ? 'br' : a.gz && /\bgzip\b/.test(accept) ? 'gzip' : null
    const data = enc === 'br' ? a.br! : enc === 'gzip' ? a.gz! : a.raw
    res.writeHead(200, {
      'content-type': a.type, 'content-length': data.length, vary: 'accept-encoding',
      'cache-control': a.immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
      ...(enc ? { 'content-encoding': enc } : {}), ...(a.type.startsWith('text/html') ? { 'content-security-policy': a.csp ?? policy('') } : {}),
    })
    res.end(req.method === 'HEAD' ? undefined : data)
  }

  // The largest request is a pasted list. Whoever needs longer for one has lost the connection.
  // The tunnel uses its connections again for 90 seconds. One that was closed here a moment earlier
  // would swallow a request.
  return http.createServer({ requestTimeout: 60_000, headersTimeout: 20_000, keepAliveTimeout: 100_000 }, (req, res) => {
    res.setHeader('x-content-type-options', 'nosniff')
    res.setHeader('referrer-policy', 'no-referrer')
    // "//" is a path here and not the beginning of another address, and what is no address at all is refused.
    const target = req.url ?? '/'
    const url = URL.parse(target.startsWith('/') ? `http://local${target}` : target, 'http://local')
    if (!url) { res.writeHead(400, { 'content-type': 'text/plain' }).end('Bad request'); return }
    if (url.pathname === '/healthz') {
      const ok = o.ready?.() ?? true
      res.writeHead(ok ? 200 : 503, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ ok, app: 'wordtails' }))
      return
    }
    if (!url.pathname.startsWith('/api/')) { serveStatic(req, res, url.pathname); return }
    res.setHeader('cache-control', 'no-store')
    api(req, res, url).then((data) => {
      if (res.headersSent) return
      const buf = Buffer.from(JSON.stringify(data ?? { ok: true }))
      const gz = buf.length > 1400 && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? '')) ? gzipSync(buf) : null
      res.writeHead(200, { 'content-type': 'application/json', ...(gz ? { 'content-encoding': 'gzip' } : {}) }).end(gz ?? buf)
    }).catch((e: unknown) => {
      const known = e instanceof AppError
      // Somebody who hung up in the middle is no error of ours.
      if (!known && !req.errored) log('api', req.method, url.pathname, e)
      // A refused body that is still on its way is not waited for.
      if (!res.headersSent) res.writeHead(known ? e.status : 500, { 'content-type': 'application/json', ...(req.complete ? {} : { connection: 'close' }) })
      res.end(JSON.stringify({ error: known ? e.code : 'server' }))
    })
  })
}
