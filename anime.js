import titles from './anisong-titles.json'
import { originals } from './originals.js'

// Only song names, alternate spellings and credits. No remote music, image
// or score links are requested by this module.
const variants = new Map(
  '隨随 櫻樱 桜樱 來来 羅罗 歐欧 與与 雖虽 聲声 無无 愛爱 葉叶 傷伤 償偿 聯联 靈灵 則则 稅税 滾滚 動动 裏里 廳厅 為为 鵝鹅 媽妈 謠谣 語语 後后 腦脑 漿浆 貓猫 陽阳 亂乱 時时 記记 錄录 騙骗 爐炉 惡恶 樂乐 絲丝 厭厌 樣样 綠绿 訴诉 紅红 蓮莲 華华 殘残 響响 綱纲 領领 輪轮 戀恋 環环 獻献 臟脏 鳥鸟 螢萤 盡尽 頭头 說说 們们 漸渐 標标 寶宝 夢梦 師师 譚谭 開开 麼么 沒没 燈灯 籠笼 鈴铃 約约 遠远 個个 著着 轉转 馬马 龍龙 綻绽 團团 結结 歡欢 國国 鏡镜 隊队'
    .split(' ')
    .map((pair) => [...pair]),
)
const stripExtension = (s) =>
  String(s || '')
    .normalize('NFKC')
    .replace(/(?:\.|\s+)midi?\s*$/i, '')
export const normalizeName = (s) =>
  stripExtension(s)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')
    .replace(/[\u3400-\u9fff]/g, (c) => variants.get(c) || c)
const related = {
  神のまにまに: '初音未来 初音ミク 镜音铃 鏡音リン GUMI Hatsune Miku Kagamine Rin れるりり rerulili',
  春日影: "BanG Dream! It's MyGO!!!!! 邦邦 バンドリ 迷子乐队",
}
const mikuSongs = new Set([
  '千本樱',
  '融化',
  '罗密欧与灰姑娘',
  '滚动少女',
  '俄罗斯套娃',
  '告诉我你的世界',
  '初音未来的消失',
  '初音未来的激唱',
  '世界第一的公主殿下',
  '深海少女',
  '爱言叶',
  '幽灵法则',
])
// The row number is persisted in older locally imported scores. Append new titles only.
export const animeTitles = titles.map(([title, jp, roman, credit, genre], i) => ({
  id: 'title-' + i,
  title,
  jp,
  genre,
  aliases: [
    jp,
    roman,
    related[jp],
    mikuSongs.has(title) ? '初音未来 初音ミク Hatsune Miku' : '',
    genre === 'anime' ? '动漫 动画 anime' : 'Vocaloid 术力口 V家',
  ]
    .filter(Boolean)
    .join(' '),
  composer: credit,
  reference: true,
  spellings: [...new Set([title, jp, ...roman.split(' / ')].map(normalizeName).filter(Boolean))],
}))
const byId = new Map(animeTitles.map((row) => [row.id, row]))
const byName = new Map(animeTitles.flatMap((row) => row.spellings.map((name) => [name, row])))
const fields = (row) =>
  [row.title, row.composer, row.aliases, row.originalName].filter(Boolean).map(normalizeName)
const index = new Map(animeTitles.map((row) => [row, fields(row)]))
function queryParts(q) {
  const raw = stripExtension(q)
  const key = normalizeName(raw)
  const words = raw
    .split(/[^\p{L}\p{N}]+/u)
    .map(normalizeName)
    .filter(Boolean)
  return { key, words }
}
function matches(values, { key, words }) {
  return !key || values.some((v) => v.includes(key)) || words.every((w) => values.some((v) => v.includes(w)))
}
export function titleMatch(q) {
  const query = queryParts(q)
  if (!query.key) return
  const exact = byName.get(query.key)
  if (exact) return exact
  let best,
    score = 0
  for (const row of animeTitles) {
    for (const name of row.spellings) {
      if (name.length <= score || !query.key.includes(name)) continue
      const rest = query.key.replace(name, '')
      const values = index.get(row)
      if (matches(values, query) || values.some((value) => value.includes(rest))) {
        best = row
        score = name.length
      }
    }
  }
  return best
}
export function isAnimeQuery(q) {
  const known = titleMatch(q)
  if (known) return known.genre === 'anime'
  const query = queryParts(q)
  if (!query.key) return false
  const rows = animeTitles.filter((row) => matches(index.get(row), query))
  return rows.length > 0 && rows.every((row) => row.genre === 'anime')
}
export function guessSong(fileName) {
  const key = normalizeName(fileName)
  if (!key) return
  const exact = byName.get(key)
  if (exact) return exact
  let best,
    score = 0
  for (const row of animeTitles) {
    for (const name of row.spellings) {
      if (
        name.length > score &&
        name.length >= 3 &&
        (!/^[a-z0-9]+$/.test(name) || name.length >= 6) &&
        key.includes(name)
      ) {
        best = row
        score = name.length
      }
    }
  }
  return best
}
export function fileInfo(file, buffer, selected) {
  const originalName = file.name.replace(/\.(mid|midi)$/i, '')
  const song = selected || guessSong(file.name)
  return {
    title: selected?.title || originalName,
    originalName,
    composer: song?.composer || '本地导入',
    aliases: song ? [song.title, song.aliases, originalName].join(' ') : originalName,
    linkId: song?.id,
    id: 'file-' + file.size + '-' + file.lastModified + file.name,
    buffer,
  }
}
// Resolve pre-existing local files against the latest index without rewriting IndexedDB.
const savedIndex = new WeakMap()
function localEntry(item) {
  if (!savedIndex.has(item)) {
    const row =
      byId.get(item.linkId) ||
      (item.id.startsWith('file-') && (guessSong(item.title) || guessSong(item.originalName)))
    savedIndex.set(item, { row, values: [...fields(item), ...(index.get(row) || [])] })
  }
  return savedIndex.get(item)
}
function requestedTitles(q) {
  const song = titleMatch(q)
  if (song) return [song]
  const parts = String(q || '')
    .split(/[、，,;；|\s]+/u)
    .filter(Boolean)
  if (parts.length < 2) return []
  const hits = parts.map((t) => byName.get(normalizeName(t)))
  return hits.every(Boolean) ? hits : []
}
export function localResults(saved, q) {
  const query = queryParts(q)
  if (!query.key) return saved
  const targets = requestedTitles(q)
  return saved.filter((item) => {
    const { row, values } = localEntry(item)
    return targets.includes(row) || matches(values, query)
  })
}
export function discover(saved, q, remote = [], shared = []) {
  const query = queryParts(q)
  const targets = requestedTitles(q)
  const files = [...shared, ...saved.filter((item) => item.id.startsWith('file-'))]
  const ready = localResults(files, q)
  const playable = originals.filter((item) => matches(fields(item), query))
  const linked = new Set()
  for (const item of ready) {
    const id = item.linkId || (item.id.startsWith('file-') && localEntry(item).row?.id)
    if (id) linked.add(id)
  }
  const names = animeTitles.filter(
    (row) => !linked.has(row.id) && (targets.includes(row) || matches(index.get(row), query)),
  )
  if (targets.length)
    names.sort(
      (a, b) =>
        (targets.includes(a) ? targets.indexOf(a) : 999) - (targets.includes(b) ? targets.indexOf(b) : 999),
    )
  if (!remote.length) return [...ready, ...playable, ...names]
  // Keep every local arrangement, but show each matching song reference at most once.
  const seen = new Set(ready.map((item) => normalizeName(item.title)))
  for (const row of [...names, ...ready.map((item) => localEntry(item).row).filter(Boolean)]) {
    for (const name of row.spellings) seen.add(name)
  }
  const more = remote.filter((row) => {
    const key = normalizeName(row.title)
    if (!key || linked.has(row.id) || seen.has(key)) return false
    seen.add(key)
    return true
  })
  return [...ready, ...playable, ...names, ...more]
}
export function aigeiLink(q) {
  return q.trim()
    ? 'https://www.aigei.com/s?' + new URLSearchParams({ q: q.trim(), type: 'midi' })
    : 'https://www.aigei.com/music/midi/'
}
const memo = new Map()
export async function vocaQuery(q, signal) {
  const key = normalizeName(q),
    match = titleMatch(q)
  const term = match?.jp || q.trim()
  if (!term) return []
  if (memo.has(term)) return memo.get(term)
  const params = new URLSearchParams({
    query: term,
    fields: 'AdditionalNames',
    nameMatchMode: 'Auto',
    lang: 'Default',
    sort: 'RatingScore',
    maxResults: 20,
    start: 0,
  })
  if (['初音', '初音未来', '初音ミク', 'miku', 'hatsunemiku'].includes(key)) {
    params.delete('query')
    params.set('artistId[]', '1')
    params.set('childVoicebanks', 'true')
    params.set('songTypes', 'Original')
  }
  const res = await fetch('https://vocadb.net/api/songs?' + params, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
  if (!res.ok) throw Error('无法连接 VocaDB')
  const rows = (await res.json()).items
    .filter((p) => Number.isSafeInteger(p.id) && p.id > 0 && p.name)
    .map((p) => ({
      id: 'voca-' + p.id,
      title: p.name,
      composer: p.artistString,
      aliases: [q, p.additionalNames].join(' '),
      sourceUrl: 'https://vocadb.net/S/' + p.id,
      reference: true,
    }))
  if (memo.size > 40) memo.clear()
  memo.set(term, rows)
  return rows
}

export async function onlineTitles(query, signal, publish) {
  const song = titleMatch(query)
  const term = song?.jp || query.trim()
  const rows = new Map()
  const jobs = []
  const report = (source, items) => {
    if (signal.aborted) return
    rows.set(source, items)
    publish([...rows.keys()], [...rows.values()].flat())
  }
  if (location.protocol !== 'file:') {
    jobs.push(
      fetch('/api/search?' + new URLSearchParams({ scope: 'titles', q: term }), {
        signal,
        referrerPolicy: 'no-referrer',
      }).then(async (res) => {
        if (!res.ok) throw Error()
        const json = await res.json()
        if (json.source !== 'iTunes' || !Array.isArray(json.items)) throw Error()
        const relevant = json.items.filter((item) => {
          const title = normalizeName(item.title)
          if (song) return song.spellings.some((name) => title.includes(name))
          return matches(fields(item), queryParts(term))
        })
        report(
          'iTunes',
          relevant.map((item) => ({ ...item, aliases: query })),
        )
      }),
    )
  }
  // The Japanese song catalogue also covers anime bands not in VocaDB.
  if (!isAnimeQuery(query) || !jobs.length)
    jobs.push(vocaQuery(query, signal).then((items) => report('VocaDB', items)))
  await Promise.allSettled(jobs)
  if (!signal.aborted && !rows.size) throw Error('metadata unavailable')
}
