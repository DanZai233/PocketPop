// Local, owner-only publishing tool. No network access, logins or web uploads.
// Set the destination explicitly so an ordinary build never publishes files.
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync, lstatSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { parse, prepare } from '../music.js'
import { originalMidi, originals } from '../originals.js'
const [directory, mode, ...inputs] = process.argv.slice(2)
if (!directory || !['--builtin', '--add'].includes(mode) || (mode === '--add' && !inputs.length))
  throw Error('Specify the public scores folder and either --builtin or --add path.mid [...]')
const output = resolve(directory)
mkdirSync(output, { recursive: true, mode: 0o755 })
const indexPath = join(output, 'index.json')
const old = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')).items : []
const items = new Map(old.map((row) => [row.id, row]))
const staged = new Map()
function add(info, source) {
  const bytes = Buffer.from(source)
  const song = parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
  const melody = prepare(song, 0, true)
  if (!melody.length) throw Error('No usable notes in ' + info.id)
  let end = 0,
    start = Infinity
  for (const tr of song.tracks)
    for (const note of tr.notes) {
      start = Math.min(start, note.t)
      end = Math.max(end, note.t + note.d)
    }
  const item = {
    ...info,
    duration: Math.ceil(end - start),
    bpm: song.bpm,
    tracks: song.tracks.length,
    bytes: bytes.byteLength,
  }
  if (!Number.isFinite(item.duration) || !item.bpm) throw Error('Invalid timing for ' + info.id)
  staged.set(item.id, bytes)
  items.set(item.id, item)
}
function readMidi(file) {
  const stat = lstatSync(file)
  if (!stat.isFile() || stat.size > 5242880 || !/[.]midi?$/i.test(file))
    throw Error('Expected a MIDI file no larger than 5 MB')
  return readFileSync(file)
}
if (mode === '--builtin') {
  for (const p of originals) add({ ...p, sort: -5 }, originalMidi(p))
} else {
  for (const file of inputs) {
    const bytes = readMidi(file)
    const id = 'shared-' + createHash('sha256').update(bytes).digest('hex').slice(0, 24)
    const name = basename(file)
      .replace(/[.]midi?$/i, '')
      .normalize('NFC')
      .trim()
      .slice(0, 150)
    const source = /_爱给网_aigei_com$/i
    const title = name.replace(source, '').trim()
    const composer = source.test(name) ? '站长分享 · 爱给网' : '站长分享'
    if (!title) throw Error('An empty title cannot be published')
    add({ id, title, composer, sort: -10 }, bytes)
  }
}
function atomic(file, data) {
  const tmp = file + '.' + process.pid + '.tmp'
  writeFileSync(tmp, data, { mode: 0o644, flag: 'wx' })
  renameSync(tmp, file)
}
// Never expose an index before every file it names has been validated and written.
for (const [id, bytes] of staged) atomic(join(output, id + '.mid'), bytes)
const rows = [...items.values()].sort((a, b) => a.sort - b.sort)
atomic(indexPath, JSON.stringify({ version: 1, items: rows }))
console.log('Published', staged.size, 'scores. Total:', rows.length)
if (mode === '--add')
  for (const id of staged.keys())
    console.log(
      items.get(id).title,
      'https://pocketpop.danzaii.cn/?play=' + id,
      'https://pocketpop.danzaii.cn/?score=' + id,
    )
