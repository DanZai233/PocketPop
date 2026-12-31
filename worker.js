import { lookupTitles } from './titleSearch.js'
import { readIndex, indexURL, project, cdn } from './sources.js'
import { decorate, searchRows } from './search.js'
import cache from './catalog-cache.json'
import mirror from './mirror-cache.json'
// __APP_HTML__ is injected by esbuild. The Worker only accepts catalogued IDs.
// Clients cannot send a URL or upload a MIDI file to the server.
const response = (data, code = 200) =>
  Response.json(data, { status: code, headers: { 'Cache-Control': 'private, no-store' } })
let live = null,
  staleAt = 0,
  inflight = null,
  snapshot
const format = (rows) => rows.map((p) => decorate({ ...p, duration: mirror[p.id]?.duration }))
async function readRemote(url, max, ms, ttl) {
  const ctrl = new AbortController()
  const guard = setTimeout(() => ctrl.abort(), ms)
  try {
    const r = await fetch(url, {
      redirect: 'error',
      signal: ctrl.signal,
      cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': ttl, '400-599': 0 } },
    })
    if (!r.ok || Number(r.headers.get('Content-Length')) > max) throw Error('invalid size or status')
    const buf = await r.arrayBuffer()
    if (buf.byteLength > max) throw Error('size')
    return buf
  } finally {
    clearTimeout(guard)
  }
}
async function refresh() {
  try {
    const buf = await readRemote(indexURL, 4000000, 180000, 3600)
    const rows = readIndex(new TextDecoder().decode(buf))
    if (rows.length < 300) throw Error('catalogue incomplete')
    live = format(rows)
    staleAt = Date.now() + 3600000
  } catch {
    staleAt = Date.now() + 90000
  }
}
async function catalogue(ctx) {
  if (Date.now() >= staleAt) {
    if (!inflight)
      inflight = refresh().finally(() => {
        inflight = null
      })
    if (ctx?.waitUntil) ctx.waitUntil(inflight)
  }
  return live || (snapshot ??= format(cache))
}
async function getMidi(piece) {
  const urls = [project + '/ftp/' + piece.path]
  if (mirror[piece.id]) urls.push(cdn + 'midi/' + piece.id + '.mid')
  for (const url of urls) {
    try {
      const buffer = await readRemote(url, 5242880, 8500, 86400)
      if (buffer.byteLength < 22 || new DataView(buffer).getUint32(0) !== 0x4d546864) continue
      return new Response(buffer, {
        headers: {
          'Content-Type': 'audio/midi',
          'Cache-Control': 'private, max-age=86400',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    } catch {}
  }
  return response({ error: '曲谱源暂时不可用，请稍后重试' }, 502)
}
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url)
    if (!['GET', 'HEAD'].includes(req.method)) return response({ error: '只接受读取请求' }, 405)
    if (url.pathname === '/' || url.pathname === '/index.html')
      return new Response(req.method === 'HEAD' ? null : __APP_HTML__, {
        headers: {
          'Content-Type': 'text/html;charset=utf-8',
          'Cache-Control': 'private, no-cache',
          'Referrer-Policy': 'no-referrer',
        },
      })
    if (url.pathname === '/api/search') {
      const q = url.searchParams.get('q') || '',
        page = Number(url.searchParams.get('page') || 1)
      if (q.length > 96 || !Number.isInteger(page) || page < 1 || page > 1000)
        return response({ error: '搜索条件无效' }, 400)
      if (url.searchParams.get('scope') === 'titles') return lookupTitles(q)
      const rows = await catalogue(ctx)
      return response({ ...searchRows(rows, q, page), source: live ? 'mutopia' : 'backup' })
    }
    const m = url.pathname.match(/^\/api\/midi\/(mutopia-\d{1,7})$/)
    if (m) {
      const piece = (await catalogue(ctx)).find((p) => p.id === m[1])
      if (piece) return getMidi(piece)
    }
    return response({ error: '未找到指定曲目' }, 404)
  },
}
