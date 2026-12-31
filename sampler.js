import samples from './samples.json'

// The web and standalone editions both contain the sound bank. A silent decoder
// can warm up the chosen voice before the first user gesture, including on iOS.
const rate = 32000
const cache = new Map()
const pending = new Map()
const bad = new Set()
let decoder, frames = 0
const budget = 8 * 1024 * 1024 // mono Float32 frames, 32 MiB

const aliases = { guitar: 'nylon' }
const resolve = (id) => aliases[id] || id
export function chooseZone(id, midi, velocity) {
  const rows = samples[resolve(id)]
  if (!rows) return
  const layer = id === 'piano' ? (velocity < 0.49 ? 'p' : velocity > 0.85 ? 'f' : 'mf') : undefined
  const key = id === 'retro' || id === 'bass' ? midi - 24 : midi
  let best, distance = Infinity
  for (const row of rows) {
    if (row.layer !== layer) continue
    const delta = Math.abs(key - row.key)
    if (delta < distance || (delta === distance && row.key < best.key)) {
      best = row
      distance = delta
    }
  }
  // Prefer a nearby medium strike at the extremes over stretching an outer
  // velocity layer by an octave. Dynamics still come from the note gate.
  if (layer && layer !== 'mf' && distance > 3) return chooseZone(id, midi, 0.7)
  if (!best || distance > 22) return
  return { row: best, rate: 2 ** ((key - best.base) / 12) }
}

function store(row, buffer) {
  const data = buffer.getChannelData(0)
  // Some native decoders include Layer III encoder delay, others remove it.
  // A gapless file has exactly row.length frames at the original rate.
  const extra = buffer.duration - row.length / rate
  const skip = extra > 0.027 ? 1105 / rate : 0
  const sr = buffer.sampleRate
  let start, end
  if (row.loop) {
    const [from, to, blend] = row.loop
    const a = Math.round((from + skip) * sr)
    const b = Math.round((to + skip) * sr)
    const count = Math.round(blend * sr)
    if (a > count && b > a && b < data.length) {
      for (let i = 0; i < count; i++) {
        const mix = 0.5 - 0.5 * Math.cos((Math.PI * i) / (count - 1))
        data[b - count + i] = data[b - count + i] * (1 - mix) + data[a - count + i] * mix
      }
      start = a / sr
      end = b / sr
    }
  }
  const value = { buffer, start, end, skip }
  cache.set(row, value)
  frames += buffer.length
  while (frames > budget && cache.size > 1) {
    const first = cache.keys().next().value
    frames -= cache.get(first).buffer.length
    cache.delete(first)
  }
  return value
}

function decode(row, ctx) {
  if (cache.has(row) || bad.has(row)) return
  if (pending.has(row)) return pending.get(row)
  if (!decoder) {
    try {
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext
      if (Offline) decoder = new Offline(1, 1, rate)
    } catch {}
  }
  const reader = decoder || ctx
  if (!reader) return
  const job = Promise.resolve().then(() => {
    const encoded = atob(row.data)
    const bytes = new Uint8Array(encoded.length)
    for (let j = 0; j < bytes.length; j++) bytes[j] = encoded.charCodeAt(j)
    return reader.decodeAudioData(bytes.buffer)
  }).then((buffer) => store(row, buffer))
    .catch(() => { bad.add(row) })
    .finally(() => pending.delete(row))
  pending.set(row, job)
  return job
}

// Only prepare the keys on the default keyboard while mounting. MIDI notes
// outside this range decode on demand, without blocking the attack of C4.
export function warmPatch(ctx, id) {
  const name = id.replace('triad-', '')
  const keys = new Set()
  for (let note = 60; note <= 84; note++) {
    const zone = chooseZone(name, note, 0.78)
    if (zone) keys.add(zone.row)
  }
  for (const row of keys) decode(row, ctx)
}

export function preparePatch(ctx, id) {
  const list = samples[resolve(id.replace('triad-', ''))]
  if (!list) return
  const rank = (row) => (row.layer && row.layer !== 'mf' ? 100 : 0) + Math.abs(68 - row.key)
  const jobs = [...list].sort((a,b) => rank(a)-rank(b)).map((r) => decode(r, ctx)).filter(Boolean)
  if (jobs.length) return Promise.all(jobs)
}

// Only wait for the exact samples a key needs. Never start a synth note while
// a recording is decoding, and keep every pitch of a chord on the same beat.
export function pendingNotes(ctx, voice, pitches, velocity) {
  const jobs = []
  for (const midi of pitches) {
    const row = chooseZone(voice, midi, velocity)?.row
    if (!row) continue
    const job = decode(row, ctx)
    if (job) jobs.push(job)
  }
  if (jobs.length) return Promise.all(jobs)
}

const releases = {
  piano: 0.074, limited: 0.086, warm: 0.15, electric: 0.11, lonely: 0.3, box: 0.27,
  strings: 0.14, melt: 0.15, dream: 0.32, harp: 0.25, glock: 0.21, vibes: 0.26,
  koto: 0.21, shamisen: 0.113, nylon: 0.094, guitar: 0.075, accordion: 0.055,
  chiaki: 0.055, violin: 0.078, erhu: 0.068, bass: 0.052, retro: 0.05,
}

export function sampled(id, { ctx, note, midi, v, t, startSource }) {
  const zone = chooseZone(id, midi, v)
  if (!zone) return false
  const { row, rate: ratio } = zone
  const entry = cache.get(row)
  if (!entry) return false
  cache.delete(row)
  cache.set(row, entry)
  const { buffer, start, end, skip } = entry
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = ratio
  const level = ctx.createGain()
  level.gain.value = row.gain
  if (end) {
    source.loop = true
    source.loopStart = start
    source.loopEnd = end
    note.hold = id === 'chiaki' ? 0.148 : id === 'strings' || id === 'melt' ? 0.145 : 0.103
    level.gain.setTargetAtTime(row.gain * 0.91, t + 0.48, 0.65)
  } else {
    note.hold = id === 'piano' || id === 'limited' ? 0.079 : 0.065
  }
  note.release = releases[id] || 0.075
  if (id === 'piano' || id === 'limited') note.release *= Math.min(1.65, 2 ** ((64 - midi) / 50))
  // Preserve the hammer and plectrum transients. Only damp the softer strikes.
  if (id === 'guitar' || id === 'limited' || id === 'piano' || id === 'electric') {
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = -3
    filter.frequency.value = id === 'guitar' ? 1400 + 3400*v : Math.min(14800, 3000 + v * 13200)
    source.connect(filter).connect(level)
  } else source.connect(level)
  if (id === 'la') {
    level.gain.cancelScheduledValues(t)
    level.gain.setValueAtTime(0, t)
    level.gain.setTargetAtTime(row.gain * 0.28, t + 0.046, 0.035)
  }
  level.connect(note.gate)
  startSource(source, end ? 90 : (buffer.duration - skip) / ratio, skip)
  return true
}
