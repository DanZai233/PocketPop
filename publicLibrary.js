import { originals, originalMidi } from './originals.js'
import { animeTitles, guessSong } from './anime.js'

export const liveRoot = 'https://pocketpop.danzaii.cn/'
const here = ['pocketpop.danzaii.cn', 'localhost', '127.0.0.1'].includes(location.hostname)
const root = new URL('scores/', here ? location.origin : liveRoot)
export const validPublicId = (id) =>
  typeof id === 'string' && /^(?:pop-\d{1,4}|shared-[a-f0-9]{24})$/.test(id)
export const midiLink = (id) => (validPublicId(id) ? new URL(id + '.mid', root).href : null)
export const shareLink = (id, game = false) =>
  validPublicId(id) ? liveRoot + (game ? '?play=' : '?score=') + id : liveRoot + '?library=public'
const builtins = originals
const known = new Map(animeTitles.map((row) => [row.id, row]))

async function read(name, signal) {
  const ctrl = new AbortController()
  const abort = () => ctrl.abort()
  if (signal?.aborted || navigator.onLine === false) abort()
  signal?.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(abort, name === 'index.json' ? 18000 : 6500)
  try {
    const response = await fetch(new URL(name, root), {
      signal: ctrl.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    })
    if (!response.ok) throw Error('无法读取公共曲库')
    const data = await response.arrayBuffer()
    if (data.byteLength > (name === 'index.json' ? 16777216 : 5242880)) throw Error('文件过大')
    return data
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}
export function validateIndex(json) {
  if (json.version !== 1 || !Array.isArray(json.items) || !json.items.length) throw Error('无效的公共目录')
  const ids = new Set()
  return json.items.map((row) => {
    if (
      !validPublicId(row.id) ||
      ids.has(row.id) ||
      typeof row.title !== 'string' ||
      typeof row.composer !== 'string'
    )
      throw Error('公共曲谱信息不完整')
    ids.add(row.id)
    const info = { ...row, publicScore: true }
    if (row.id.startsWith('shared-')) {
      const match = Object.hasOwn(row, 'linkId') ? known.get(row.linkId) : guessSong(row.title)
      if (match) {
        info.linkId = match.id
        info.aliases = [row.aliases, match.title, match.aliases].filter(Boolean).join(' ')
        info.composer = match.composer
      }
    }
    return info
  })
}
let snapshot,
  until = 0,
  inflight
export async function publicScores() {
  if (snapshot && Date.now() < until) return snapshot
  if (!inflight) {
    inflight = read('index.json')
      .then((buffer) => {
        snapshot = validateIndex(JSON.parse(new TextDecoder().decode(buffer)))
        until = Date.now() + 30000
        return snapshot
      })
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}
export async function sharedItem(id) {
  if (!validPublicId(id)) throw Error('这个分享链接无效')
  const rows = await publicScores().catch(() => builtins)
  const item = rows.find((p) => p.id === id)
  if (!item) throw Error('暂时找不到这份公共琴谱，请稍后重试')
  return item
}
export async function readScore(item, signal) {
  if (!validPublicId(item.id)) throw Error('曲谱编号不正确')
  try {
    const buffer = await read(item.id + '.mid', signal)
    if (
      buffer.byteLength < 22 ||
      new DataView(buffer).getUint32(0) !== 0x4d546864 ||
      (item.bytes && buffer.byteLength !== item.bytes)
    )
      throw Error('文件格式错误')
    return { buffer, offline: false }
  } catch (err) {
    if (signal?.aborted) throw err
    if (originals.some((p) => p.id === item.id)) return { buffer: originalMidi(item), offline: true }
    throw Error('暂时无法读取这份公共琴谱，请检查网络后重试。')
  }
}
