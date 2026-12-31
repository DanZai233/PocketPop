import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import http from 'node:http'
import app from './dist/server/index.js'
const port = Number(process.env.PORT || 5217)
const address = 'http://127.0.0.1:' + port
const api = new URL('/api/search', address)
const cache = new Map(),
  inflight = new Map()
// Keep a small, expiring server cache for the validated public-domain files.
async function midi(url) {
  const cached = cache.get(url.pathname)
  if (cached?.expires > Date.now()) return cached
  if (inflight.has(url.pathname)) return inflight.get(url.pathname)
  const job = (async () => {
    const response = await app.fetch(new Request(new URL(url.pathname, address)))
    const value = {
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: Buffer.from(await response.arrayBuffer()),
    }
    if (response.ok && value.body.length < 260000) {
      if (cache.size >= 120) cache.delete(cache.keys().next().value)
      cache.set(url.pathname, { ...value, expires: Date.now() + 86400000 })
    }
    return value
  })()
  inflight.set(url.pathname, job)
  try {
    return await job
  } finally {
    inflight.delete(url.pathname)
  }
}
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, address)
      if (
        process.env.SCORES_DIR &&
        ['GET', 'HEAD'].includes(req.method) &&
        /^\/scores\/(?:index[.]json|(?:pop-\d+|shared-[a-f0-9]+)[.]mid)$/.test(url.pathname)
      ) {
        try {
          const data = await readFile(join(process.env.SCORES_DIR, url.pathname.slice(8)))
          res.writeHead(200, {
            'Content-Type': url.pathname.endsWith('.mid') ? 'audio/midi' : 'application/json',
          })
          res.end(req.method === 'HEAD' ? undefined : data)
        } catch {
          res.writeHead(404)
          res.end()
        }
        return
      }
      if (req.method === 'GET' && /^\/api\/midi\/mutopia-\d{1,7}$/.test(url.pathname)) {
        const r = await midi(url)
        res.writeHead(r.status, r.headers)
        res.end(r.body)
        return
      }
      const r = await app.fetch(new Request(url, { method: req.method }))
      res.writeHead(r.status, Object.fromEntries(r.headers))
      res.end(req.method === 'HEAD' ? undefined : Buffer.from(await r.arrayBuffer()))
    } catch {
      res.writeHead(500)
      res.end()
    }
  })
  .listen(port, '127.0.0.1', () => {
    console.log(address + '/')
    app.fetch(new Request(api)).catch(() => {})
  })
