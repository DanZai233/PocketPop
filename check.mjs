import assert from 'node:assert/strict'
import { writeMidi } from 'midi-file'
import { catalog, getOfflineMidi } from './catalog.js'
import { fit, pads } from './keys.js'
import { parse, prepare, recordMidi, bestOctave } from './music.js'

assert.equal(pads.length, 25)
assert.equal(new Set(pads.map((p) => p.code)).size, 25)
for (let n = 0; n < 128; n++)
  for (let root = 42; root <= 90; root++) {
    const i = fit(n, root)
    assert.ok(i >= 0 && i <= 24)
    assert.equal((i + root) % 12, n % 12)
    if (n >= root && n <= root + 24) assert.equal(n, root + i)
  }
for (const item of catalog) {
  const song = parse(getOfflineMidi(item))
  assert.equal(song.tracks.length, 2)
  const p = prepare(song, 0, true)
  assert.ok(p.length > 10)
  assert.equal(p[0].t, 0)
  assert.ok(p.every((g, i) => g.notes.length === 1 && (!i || p[i - 1].t < g.t)))
  assert.ok(bestOctave(p) >= -1)
}
const exercise = [
  { t: 1, midi: 60, v: 0.8, d: 0.4 },
  { t: 1, midi: 64, v: 0.8, d: 0.4 },
  { t: 1.5, midi: 67, v: 0.64, d: 0.4 },
]
const roundtrip = recordMidi(exercise, 120)
const recorded = parse(roundtrip)
assert.equal(recorded.bpm, 120)
assert.deepEqual(
  prepare(recorded, -1, false).map((g) => g.notes.length),
  [2, 1],
)
assert.equal(prepare(recorded, -1, true)[0].notes[0].midi, 64)
assert.equal(prepare(recorded, -1, true)[1].t, 0.5)
for (let i = 0; i < roundtrip.byteLength; i++) assert.throws(() => parse(roundtrip.slice(0, i)))
const tempo = (us) => ({ type: 'setTempo', microsecondsPerBeat: us, deltaTime: 0 })
const stream = new Uint8Array(
  writeMidi({
    header: { format: 1, ticksPerBeat: 480 },
    tracks: [
      [tempo(500000), { ...tempo(1000000), deltaTime: 480 }, { type: 'endOfTrack', deltaTime: 480 }],
      [
        { type: 'noteOn', noteNumber: 60, channel: 0, velocity: 90, deltaTime: 0 },
        { type: 'noteOff', noteNumber: 60, channel: 0, velocity: 0, deltaTime: 960 },
        { type: 'endOfTrack', deltaTime: 0 },
      ],
    ],
  }),
)
assert.equal(parse(stream.buffer).tracks[0].notes[0].d, 1.5)
console.log('Passed all pad, pitch range, score, tempo, recording and MIDI reader checks')

import { readFileSync } from 'node:fs'
import { searchRows, decorate } from './search.js'
import { readIndex } from './sources.js'
import { assemble, legacy, voicedPitches, padLabel } from './banks.js'
import { originals, originalMidi } from './originals.js'
import { build } from 'esbuild'
const rows = JSON.parse(readFileSync('catalog-cache.json')).map(decorate)
assert.ok(rows.length > 400)
assert.equal(rows.length, new Set(rows.map((item) => item.id)).size)
for (const [q, id] of [
  ['肖邦革命练习曲', 743],
  ['BWV 565', 1780],
  ['枫叶拉格', 23],
  ['命运交响曲', 941],
]) {
  const item = searchRows(rows, q).items[0]
  assert.equal(item.id, 'mutopia-' + id)
  assert.equal(item.path, undefined)
}
const pages = Array.from(
  { length: Math.ceil(rows.length / 20) },
  (_, i) => searchRows(rows, '', i + 1).items,
).flat()
assert.equal(new Set(pages.map((song) => song.id)).size, rows.length)
const fields = Array(26).fill('')
Object.assign(fields, {
  0: '12',
  1: 'Example/',
  2: 'work',
  4: 'score.mid',
  12: 'Historical exercise',
  13: 'Example (1801-1860)',
  21: 'Breitkopf (1881)',
  22: 'Public Domain',
})
function fixture(extra) {
  const modified = Object.assign([...fields], extra)
  return readIndex('**********\n' + modified.join('\n'))
}
assert.equal(fixture({}).length, 1)
for (const values of [
  { 4: '../file.mid' },
  { 21: 'Example (1987)' },
  { 21: 'Unknown' },
  { 22: 'All rights reserved' },
  { 1: 'https://example.com/' },
])
  assert.equal(fixture(values).length, 0)
const bank = assemble(legacy.map((id) => ({ id })))
assert.equal(bank.length, 81)
assert.equal(new Set(bank.map((s) => s.id)).size, 81)
assert.equal(bank.filter((v) => v.group === '联名乐器').length, 23)
assert.equal(bank[0].id, 'la')
assert.equal(bank[5].id, 'shamisen')
assert.equal(bank.filter((v) => v.group === '一键和弦').length, 10)
assert.deepEqual(voicedPitches('triad-la', 60, 0), [60, 64, 67])
for (const id of ['kit', 'rush', 'fun', 'nature'])
  assert.equal(new Set(pads.map((_, i) => padLabel(id, i))).size, 25)
assert.equal(originals.length, 8)
for (const piece of originals) {
  const song = parse(originalMidi(piece))
  assert.equal(song.tracks.length, 2)
  assert.ok(prepare(song, 0, true).length >= 40)
  assert.ok(song.tracks.every((tr) => tr.notes.every((n) => n.midi >= 60 && n.midi <= 84)))
}
const built = await build({
  entryPoints: ['anime.js'],
  format: 'esm',
  platform: 'node',
  bundle: true,
  write: false,
})
const { discover, fileInfo, aigeiLink, localResults } = await import(
  'data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].contents).toString('base64')
)
assert.equal(discover([], '').filter((p) => p.reference).length, 91)
const sample = fileInfo(
  { name: 'Kami no Manimani.mid', size: 1200, lastModified: 30 },
  originalMidi(originals[0]),
)
assert.equal(localResults([sample], '神のまにまに').length, 1)
assert.equal(discover([sample], '神的随波逐流')[0].id, sample.id)
assert.equal(discover([], '神的随波逐流')[0].reference, true)
const searchLink = new URL(aigeiLink('歌曲 & 练习'))
assert.equal(searchLink.searchParams.get('q'), '歌曲 & 练习')
assert.equal(searchLink.searchParams.get('type'), 'midi')
console.log('Passed catalog, title matching, online search, patch and original MIDI checks')

import { leadIn, spacing, timedCue, rescale, allowance, verdict, followingCue, ringMotion } from './rhythm.js'
import { scoreEvents, startBacking } from './backing.js'
import { titleRows } from './titleSearch.js'
for (const term of [
  '春日影',
  '春日影 MyGO!!!!!',
  'MyGO 春日影',
  'haruhikage',
  'CRYCHIC 春日影',
  'はるひかげ',
  '春日影.mid',
]) {
  assert.equal(discover([], term)[0].title, '春日影')
}
for (const term of ['神的隨波逐流', '神のまにまに', 'Kami no Manimani', '神的随波逐流.midi']) {
  assert.equal(discover([], term)[0].id, 'title-0')
}
assert.deepEqual(
  discover([], '春日影 神的随波逐流').map((r) => r.title),
  ['春日影', '神的随波逐流'],
)
const oldFile = { id: 'file-old', title: 'Haruhikage test', composer: '本地导入' }
assert.deepEqual(discover([oldFile], '春日影'), [oldFile])
assert.deepEqual(localResults([oldFile], 'MyGO 春日影'), [oldFile])
const rowsTest = titleRows({
  results: [
    {
      kind: 'song',
      trackName: 'Test',
      trackId: 123,
      artistName: 'QA',
      previewUrl: 'ignore',
      artworkUrl100: 'ignore',
    },
  ],
})
assert.equal(rowsTest.length, 1)
assert.equal(rowsTest[0].reference, true)
assert.ok(!JSON.stringify(rowsTest).includes('ignore'))
const notes = [{ t: 0 }, { t: 0.8 }, { t: 1.3, notes: [{ d: 0.3 }] }]
assert.equal(spacing(notes, 0, 100), 0.8)
assert.equal(spacing(notes, 1, 100), 0.5)
assert.equal(spacing(notes, 2, 100), 0.6)
assert.equal(leadIn(100), 1.2)
const timing = timedCue(1, 'challenge', 0, 0.8)
const quicker = rescale(timing, 0.2, 1, 2)
assert.equal(quicker.to, 0.5)
assert.equal(quicker.from, 0.1)
const grace = allowance(timing, 0.5)
assert.equal(verdict(-0.4, grace), '太早')
assert.equal(verdict(-0.09, grace), '稍早')
assert.equal(verdict(0.01, grace), '精准')
assert.equal(verdict(0.09, grace), '稍晚')
assert.equal(verdict(0.3, grace), '漏拍')
assert.ok(allowance(timing, 0.08) < 0.04)
const firstRing = timedCue(0, 'challenge', 1, 2)
const previewRing = followingCue(firstRing, 1, 0.5)
assert.deepEqual(previewRing, { index: 1, mode: 'challenge', from: 2, to: 2.5, approach: 1, serial: 1 })
assert.equal(followingCue(previewRing, 0, 0.75).serial, 2)
for (const small of [false, true]) {
  const first = ringMotion(firstRing, small),
    next = ringMotion(previewRing, small)
  assert.equal(first.start, next.start)
  assert.equal(next.start + next.duration * next.points[1][0], firstRing.to)
  assert.equal(next.points[1][1], first.points[0][1])
  assert.ok(next.points[0][1] > next.points[1][1] && next.points[1][1] > 1)
  assert.deepEqual(next.points.at(-1), [1, 1])
  for (const at of [1.25, 2.125]) {
    const adjusted = rescale(previewRing, at, 1, 2)
    const faster = ringMotion(adjusted, small)
    assert.deepEqual(faster.points, next.points)
    assert.equal((at - faster.start) / faster.duration, (at - next.start) / next.duration)
    assert.deepEqual(followingCue(rescale(firstRing, at, 1, 2), 1, 0.25), adjusted)
  }
}
// A second track starts early and duplicates one lead note 1ms before its cue.
const fixtureNote = (midi, t) => ({ midi, t, d: 0.2, v: 0.8 })
const backingSong = {
  bpm: 120,
  tracks: [
    { notes: [fixtureNote(60, 2), fixtureNote(62, 2.5)] },
    {
      notes: [
        fixtureNote(40, 1),
        fixtureNote(48, 2.25),
        fixtureNote(62, 2.499),
        fixtureNote(44, 2.75),
        fixtureNote(46, 3),
      ],
    },
  ],
}
const backing = scoreEvents(backingSong, 0, prepare(backingSong, 0, true))
assert.equal(backing.end, 1)
assert.deepEqual(
  backing.events.map((e) => [e.at, e.note.midi, e.lead]),
  [
    [0, 60, true],
    [0.25, 48, false],
    [0.5, 62, true],
    [0.75, 44, false],
  ],
)
// Advance a fake clock synchronously without waiting for any user input.
let fakeNow = 0
const played = [],
  released = []
const player = startBacking({
  score: backing,
  start: 0,
  deadline: 1,
  speed: 1,
  clock: () => fakeNow,
  loop: (round) => round === 0,
  on: (id, e) => played.push([fakeNow, e.note.midi]),
  off: (id) => released.push(id),
})
try {
  for (const t of [1, 1.25, 1.375, 1.5, 1.625, 1.75, 1.875, 2, 2.125]) {
    fakeNow = t
    player.change(t >= 1.25 ? 2 : 1, t)
  }
  assert.deepEqual(played, [
    [1, 60],
    [1.25, 48],
    [1.375, 62],
    [1.5, 44],
    [1.625, 60],
    [1.75, 48],
    [1.875, 62],
    [2, 44],
  ])
  assert.equal(new Set(released).size, 8)
} finally {
  player.stop()
}
console.log('Passed dual ring continuity, score alignment, speed changes and repeat playback')
console.log('Passed alias, metadata, old library, timing and judgment checks')

import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
const tmp = mkdtempSync(join(tmpdir(), 'pocketpop-test-'))
try {
  const directory = join(tmp, 'public')
  const run = (...args) =>
    execFileSync(process.execPath, ['scripts/publish-midi.mjs', directory, ...args], { stdio: 'pipe' })
  run('--builtin')
  const read = () => JSON.parse(readFileSync(join(directory, 'index.json'), 'utf8')).items
  assert.equal(read().length, originals.length)
  const own = join(tmp, '自制单音测试.mid')
  writeFileSync(own, new Uint8Array(recordMidi([{ t: 0, midi: 60, v: 0.8, d: 0.3 }], 120)))
  const bad = join(tmp, 'invalid.mid')
  writeFileSync(bad, 'invalid input')
  assert.throws(() => run('--add', own, bad))
  assert.equal(read().length, originals.length)
  const published = run('--add', own).toString()
  assert.match(published, /[?]play=shared-[a-f0-9]{24}/)
  assert.match(published, /[?]score=shared-[a-f0-9]{24}/)
  run('--add', own)
  run('--builtin')
  const scores = read()
  assert.equal(scores.length, originals.length + 1)
  const uploaded = scores.find((item) => item.id.startsWith('shared-'))
  assert.match(uploaded.id, /^shared-[0-9a-f]{24}$/)
  assert.equal(uploaded.title, '自制单音测试')
  assert.deepEqual(readFileSync(join(directory, uploaded.id + '.mid')), readFileSync(own))
  const titleFixture = { ...uploaded, title: 'Haruhikage', linkId: 'title-90', publicScore: true }
  const linked = discover([], '春日影', [], [titleFixture])
  assert.deepEqual(linked, [titleFixture])
  const libraryFixture = Array.from({ length: 16000 }, (_, i) => ({
    id: 'shared-' + String(i).padStart(24, '0'),
    title: 'Test ' + i,
    composer: 'Test',
    publicScore: true,
  }))
  const mikuScore = { ...libraryFixture.pop(), title: '千本樱', linkId: 'title-1' }
  libraryFixture.push(mikuScore)
  assert.deepEqual(
    discover([], '初音未来', [], libraryFixture).filter((row) => !row.reference),
    [mikuScore],
  )
  assert.deepEqual(discover([], '千本桜', [], libraryFixture), [mikuScore])
  assert.equal(discover([], '', [], libraryFixture).filter((row) => row.publicScore).length, 16000)
  const named = join(tmp, '音阶测试_爱给网_aigei_com.midi')
  writeFileSync(named, readFileSync(own))
  run('--add', named)
  const updated = read().find((row) => row.id === uploaded.id)
  assert.equal(updated.title, '音阶测试')
  assert.equal(updated.composer, '站长分享 · 爱给网')
  assert.equal(read().length, scores.length)
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
console.log('Passed server publishing, invalid-file rejection, metadata binding and deduplication checks')

// Stable patch ids and pitch zones matter to saved presets and recorded MIDI.
const audioBank = JSON.parse(readFileSync('samples.json', 'utf8'))
assert.equal(bank.at(-1).id, 'chiaki')
assert.equal(bank.findIndex((v) => v.id === 'piano'), 38)
for (const [name, rows] of Object.entries(audioBank)) {
  assert.ok(bank.some((v) => v.id === name))
  assert.equal(new Set(rows.map((r) => r.key + '/' + r.layer)).size, rows.length)
  for (const r of rows) {
    assert.ok(r.length > 1200 && r.gain > 0 && Math.abs(r.base - r.key) < 1)
    assert.ok(Buffer.from(r.data, 'base64').length > 1000)
    if (r.loop) {
      const [start, end, fade] = r.loop
      assert.ok(start > fade && fade > 0 && end - start > fade && end * 32000 < r.length)
    }
  }
}
const { outputFiles } = await build({
  entryPoints: ['sampler.js'], format: 'esm', bundle: true, write: false,
})
const { chooseZone } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
for (const n of Array.from({length:25}, (_, i) => i + 60)) {
  for (const [velocity, layer] of [[0.35, 'p'], [0.78, 'mf'], [0.94, 'f']]) {
    const {row, rate} = chooseZone('piano', n, velocity)
    assert.equal(row.layer, layer)
    assert.ok(Math.abs(row.key - n) <= 2)
    assert.ok(Math.abs(row.base + 12 * Math.log2(rate) - n) < 1e-7)
  }
  for (const id of ['shamisen', 'chiaki', 'erhu', 'violin', 'flute']) {
    const zone = chooseZone(id, n, 0.8)
    assert.ok(zone && zone.row === chooseZone(id, n, 0.8).row)
  }
}
assert.equal(chooseZone('shamisen', 61, 0.8).row.key, 60)
assert.equal(chooseZone('piano', 96, 1).row.key, 96)
console.log('Passed sample mapping, velocity layers, loop points and pitch checks')
