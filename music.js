import { writeMidi } from 'midi-file'
import { clamp } from './keys.js'
export function parse(buffer) {
  if (buffer.byteLength > 5 * 1024 * 1024) throw Error('MIDI 文件上限为 5 MB')
  const d = new DataView(buffer)
  let p = 0,
    end = d.byteLength
  const check = (b) => {
    if (!b) throw Error('文件不完整或格式有误，请选择标准 MIDI 文件')
  }
  const byte = () => {
    check(p < end)
    return d.getUint8(p++)
  }
  const word = () => byte() * 256 + byte()
  const uint = () => word() * 65536 + word()
  function variable() {
    let value = 0
    for (let i = 0; i < 4; i++) {
      const n = byte()
      value = value * 128 + (n & 127)
      if (n < 128) return value
    }
    check(false)
  }
  check(uint() === 0x4d546864)
  const h = uint(),
    kind = word(),
    count = word(),
    division = word()
  check(h >= 6 && count <= 1024 && division)
  if (kind > 1 || division & 0x8000) throw Error('支持按节拍计时的 MIDI 0 型和 1 型文件')
  p = 8 + h
  const tempo = [{ tick: 0, us: 500000 }],
    tracks = []
  let size = 0
  for (let i = 0; i < count; i++) {
    end = d.byteLength
    check(uint() === 0x4d54726b)
    const len = uint()
    end = p + len
    check(end <= d.byteLength)
    let tick = 0,
      last = 0,
      title = ''
    const opened = new Map(),
      notes = []
    while (p < end) {
      tick += variable()
      let status = byte()
      if (status < 128) {
        check(last)
        p--
        status = last
      }
      if (status === 255) {
        const type = byte(),
          sz = variable()
        check(p + sz <= end)
        if (type === 0x51 && sz === 3) {
          let us = byte() * 65536 + word()
          if (us) tempo.push({ tick, us })
        } else {
          if (type === 3 && sz < 512)
            title = new TextDecoder()
              .decode(new Uint8Array(buffer, p, sz))
              .replace(/[\x00-\x1F]/g, '')
              .trim()
              .slice(0, 56)
          p += sz
        }
        if (type === 47) break
      } else if (status === 240 || status === 247) {
        const sz = variable()
        p += sz
        check(p <= end)
      } else {
        check(status < 240)
        last = status
        const type = status >> 4,
          ch = status & 15
        const a = byte(),
          b = type === 12 || type === 13 ? 0 : byte()
        check(a < 128 && b < 128)
        if ((type === 8 || type === 9) && ch !== 9) {
          const k = ch * 128 + a,
            prev = opened.get(k)
          if (prev) {
            prev.end = tick
            opened.delete(k)
          }
          if (type === 9 && b) {
            if (++size > 120000) throw Error('曲目过长，请选择少于 12 万个音的 MIDI')
            const note = { tick, end: tick + division / 2, midi: a, v: b / 127 }
            notes.push(note)
            opened.set(k, note)
          }
        }
      }
    }
    p = end
    if (notes.length) tracks.push({ title: title || '音轨 ' + (i + 1), notes })
  }
  if (!tracks.length) throw Error('没有找到可演奏的音符，已跳过打击乐通道')
  tempo.sort((a, b) => a.tick - b.tick)
  let seconds = 0
  tempo.forEach((t, i) => {
    const prev = tempo[i - 1]
    if (prev) seconds += ((t.tick - prev.tick) * prev.us) / 1e6 / division
    t.time = seconds
  })
  const toSec = (tick) => {
    let lo = 0,
      hi = tempo.length
    while (lo + 1 < hi) {
      let m = (lo + hi) >> 1
      if (tempo[m].tick <= tick) lo = m
      else hi = m
    }
    const t = tempo[lo]
    return t.time + ((tick - t.tick) * t.us) / 1e6 / division
  }
  tracks.forEach((t) =>
    t.notes.forEach((n) => {
      n.t = toSec(n.tick)
      n.d = clamp(toSec(n.end) - n.t, 0.05, 25)
    }),
  )
  return { tracks, bpm: Math.round(6e7 / (tempo.findLast?.((t) => !t.tick) || tempo[0]).us) }
}
export function prepare(song, track = -1, melody = true) {
  const notes = (track < 0 ? song.tracks : [song.tracks[track]])
    .flatMap((t) => t.notes)
    .sort((a, b) => a.t - b.t || b.midi - a.midi)
  let groups = []
  for (const n of notes) {
    let last = groups[groups.length - 1]
    if (!last || n.t - last.t > 0.032) groups.push({ t: n.t, notes: [n] })
    else if (!last.notes.some((p) => p.midi === n.midi)) last.notes.push(n)
  }
  const start = groups[0].t
  for (const g of groups) {
    g.t -= start
    g.notes.sort((a, b) => b.midi - a.midi)
    if (melody) g.notes = g.notes.slice(0, 1)
  }
  return groups
}
export function bestOctave(groups) {
  let best = Infinity,
    off = 0
  for (let i of [0, -1, 1, 2]) {
    let sum = 0
    const root = 60 + i * 12
    for (let g of groups) for (let n of g.notes) sum += Math.max(0, root - n.midi, n.midi - root - 24)
    if (sum < best) {
      best = sum
      off = i
    }
  }
  return off
}
export function recordMidi(notes, bpm) {
  const events = [{ abs: 0, type: 'setTempo', microsecondsPerBeat: Math.round(60000000 / bpm) }]
  const ticks = (480 * bpm) / 60,
    start = notes[0].t
  notes.forEach((n) => {
    const abs = Math.round((n.t - start) * ticks)
    events.push({
      abs,
      channel: 0,
      type: 'noteOn',
      noteNumber: n.midi,
      velocity: clamp(Math.round(n.v * 127), 1, 127),
    })
    events.push({
      abs: abs + Math.max(1, Math.round(n.d * ticks)),
      channel: 0,
      type: 'noteOff',
      noteNumber: n.midi,
      velocity: 0,
    })
  })
  events.sort((a, b) => a.abs - b.abs)
  let prev = 0
  events.forEach((e) => {
    e.deltaTime = e.abs - prev
    prev = e.abs
  })
  events.push({ type: 'endOfTrack', deltaTime: 0 })
  return new Uint8Array(writeMidi({ header: { format: 0, ticksPerBeat: 480 }, tracks: [events] })).buffer
}
export function drill() {
  const range = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24]
  const notes = [...range, ...range.slice(0, -1).reverse()].map((i, j) => ({
    midi: 60 + i,
    t: j * 0.6,
    d: 0.51,
    v: 0.75,
  }))
  return { title: 'C 大调音阶', composer: '基础练习', bpm: 100, tracks: [{ notes, title: '音阶' }] }
}
export function saveFile(song) {
  const url = URL.createObjectURL(new Blob([song.buffer], { type: 'audio/midi' }))
  const a = document.createElement('a')
  a.href = url
  a.download = song.title + '.mid'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
export function shelf(method, item) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('PocketPop', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('scores', { keyPath: 'id' })
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction('scores', method === 'getAll' ? 'readonly' : 'readwrite')
      const store = tx.objectStore('scores')
      const action = method === 'getAll' ? store.getAll() : store[method](item)
      tx.oncomplete = () => {
        resolve(action.result)
        db.close()
      }
      tx.onabort = () => {
        reject(tx.error)
        db.close()
      }
    }
  })
}
