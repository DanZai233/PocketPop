// Title lookup only. Keep artist, name and catalog ID, never media URLs.
const recent = new Map(),
  pending = new Map()
const requests = []
export function titleRows(json) {
  if (!Array.isArray(json?.results)) throw Error('invalid metadata')
  return json.results
    .filter(
      (r) =>
        r.kind === 'song' &&
        typeof r.trackName === 'string' &&
        Number.isSafeInteger(r.trackId) &&
        r.trackId > 0,
    )
    .slice(0, 16)
    .map((r) => ({
      title: r.trackName.trim().slice(0, 180),
      composer: String(r.artistName || '').slice(0, 140),
      id: 'itunes-' + r.trackId,
      reference: true,
      sourceUrl: 'https://music.apple.com/jp/song/' + r.trackId,
    }))
}
export async function lookupTitles(q) {
  const term = q.normalize('NFKC').trim()
  if (!term || term.length > 96 || /[\u0000-\u001f]/.test(term))
    return Response.json({ error: '请输入歌名' }, { status: 400 })
  const cached = recent.get(term)
  if (cached?.expires > Date.now()) return Response.json(cached.value)
  if (!pending.has(term)) {
    while (requests.length && requests[0] < Date.now() - 60000) requests.shift()
    if (requests.length >= 16) return Response.json({ error: '请稍后再查' }, { status: 429 })
    requests.push(Date.now())
    const query = new URLSearchParams({ term, country: 'jp', entity: 'song', limit: '16' })
    const job = (async () => {
      const ctrl = new AbortController(),
        timer = setTimeout(() => ctrl.abort(), 5800)
      try {
        const res = await fetch('https://itunes.apple.com/search?' + query, {
          signal: ctrl.signal,
          redirect: 'error',
        })
        if (!res.ok) throw Error('service unavailable')
        const value = { source: 'iTunes', items: titleRows(await res.json()) }
        if (recent.size >= 240) recent.delete(recent.keys().next().value)
        recent.set(term, { value, expires: Date.now() + 6 * 3600000 })
        return value
      } finally {
        clearTimeout(timer)
        pending.delete(term)
      }
    })()
    pending.set(term, job)
  }
  try {
    return Response.json(await pending.get(term))
  } catch {
    return Response.json({ error: '在线歌名查询暂时不可用' }, { status: 502 })
  }
}
