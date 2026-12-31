import fs from 'node:fs/promises'
import { readIndex, indexURL, cdn } from './sources.js'
async function get(file, url) {
  if (file) return fs.readFile(file, 'utf8')
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!r.ok) throw new Error('Catalog HTTP ' + r.status)
  return r.text()
}
const rows = readIndex(await get(process.argv[2], indexURL))
if (rows.length < 300) throw new Error('Incomplete source catalogue')
const mirror = JSON.parse(await get(process.argv[3], cdn + 'catalog.json')).pieces
const subset = {}
for (const entry of rows) {
  const m = mirror.find(
    (p) => p.id === entry.id && p.license === 'Public Domain' && p.file === 'midi/' + entry.id + '.mid',
  )
  if (m) subset[entry.id] = { duration: m.duration, edition: entry.edition }
}
if (Object.keys(subset).length < 160) throw new Error('Incomplete mirror catalogue')
await fs.writeFile('catalog-cache.json', JSON.stringify(rows))
await fs.writeFile('mirror-cache.json', JSON.stringify(subset))
console.log('Eligible scores:', rows.length, 'with CORS mirror:', Object.keys(subset).length)
