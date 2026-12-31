import { readScore } from './publicLibrary.js'
import { catalog, getOfflineMidi } from './catalog.js'
import { searchRows, decorate } from './search.js'
import { cdn } from './sources.js'
import verified from './mirror-cache.json'
const hosted = location.protocol !== 'file:'
const backup = new Map(catalog.map((p) => [p.id, p]))
let mirrorRows
async function remote(url, signal, raw = false) {
  const ctrl = new AbortController()
  const abort = () => ctrl.abort()
  if (signal?.aborted) abort()
  signal?.addEventListener('abort', abort, { once: true })
  const time = setTimeout(abort, raw ? 18500 : 6500)
  try {
    const r = await fetch(url, { referrerPolicy: 'no-referrer', signal: ctrl.signal })
    if (!r.ok) throw Error('曲库暂时不可用')
    if (!raw) return await r.json()
    const buf = await r.arrayBuffer()
    if (buf.byteLength < 22 || buf.byteLength > 5242880 || new DataView(buf).getUint32(0) !== 0x4d546864)
      throw Error('文件格式错误')
    return buf
  } finally {
    clearTimeout(time)
    signal?.removeEventListener('abort', abort)
  }
}
export async function getResults(q, page, signal) {
  if (navigator.onLine !== false) {
    if (hosted)
      try {
        const json = await remote('/api/search?' + new URLSearchParams({ q, page }), signal)
        if (Array.isArray(json.items)) return json
      } catch (e) {
        if (signal.aborted) throw e
      }
    try {
      if (!mirrorRows) {
        const data = await remote(cdn + 'catalog.json', signal)
        mirrorRows = data.pieces
          .filter(
            (p) =>
              Object.hasOwn(verified, p.id) &&
              p.license === 'Public Domain' &&
              p.file === 'midi/' + p.id + '.mid',
          )
          .map((p) =>
            decorate({
              id: p.id,
              title: p.title,
              composer: p.composer,
              edition: verified[p.id].edition,
              typesetter: p.typesetBy,
              duration: p.duration,
              opus: p.opus,
            }),
          )
        if (!mirrorRows.length) {
          mirrorRows = null
          throw Error()
        }
      }
      return { ...searchRows(mirrorRows, q, page), source: 'mirror' }
    } catch (e) {
      if (signal.aborted) throw e
    }
  }
  return { ...searchRows(catalog, q, page), source: 'offline' }
}
export async function fetchMidi(item, source, signal) {
  if (item.id.startsWith('pop-') || item.id.startsWith('shared-')) return readScore(item, signal)
  if (!/^mutopia-\d+$/.test(item.id)) throw Error('找不到这首曲目')
  if (navigator.onLine !== false && source !== 'offline') {
    const urls = []
    if (hosted && source !== 'mirror') urls.push('/api/midi/' + item.id)
    if (verified[item.id]) urls.push(cdn + 'midi/' + item.id + '.mid')
    for (const url of urls) {
      try {
        return { buffer: await remote(url, signal, true), offline: false }
      } catch (e) {
        if (signal.aborted) throw e
      }
    }
  }
  if (backup.has(item.id)) return { buffer: getOfflineMidi(item), offline: true }
  throw Error('曲谱下载失败，请检查网络后重试，或从「我的琴谱」打开已导入的副本。')
}
