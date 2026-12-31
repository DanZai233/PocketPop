import samples from './samples.json'
// Isolated instrument samples only. See the FluidR3 attribution in the app and README.
const audioCache = new WeakMap()
const sustaining = new Set([
  'la',
  'melt',
  'violin',
  'sax',
  'trumpet',
  'accordion',
  'flute',
  'shakuhachi',
  'brass',
  'distorted',
])
export function preparePatch(ctx, id) {
  if (!ctx) return
  id = id.replace('triad-', '')
  if (!samples[id]) return
  if (!audioCache.has(ctx)) audioCache.set(ctx, new Map())
  const cache = audioCache.get(ctx)
  if (cache.has(id)) return cache.get(id).ready
  const samplesByPitch = []
  cache.set(id, samplesByPitch)
  const pending = Object.entries(samples[id]).map(([key, data]) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    return ctx
      .decodeAudioData(bytes.buffer)
      .then((buffer) => {
        // Blend the sustain loop on long tones to avoid an audible splice.
        if (sustaining.has(id)) {
          const rate = buffer.sampleRate,
            a = buffer.getChannelData(0),
            end = Math.round(rate * 0.66),
            fade = Math.round(rate * 0.068),
            start = Math.round(rate * 0.305)
          if (end < a.length) {
            for (let i = 0; i < fade; i++) {
              const mix = 0.5 - 0.5 * Math.cos((Math.PI * i) / fade)
              a[end - fade + i] = a[end - fade + i] * (1 - mix) + a[start - fade + i] * mix
            }
          }
        }
        samplesByPitch.push({ base: +key, buffer })
      })
      .catch(() => {})
  })
  return (samplesByPitch.ready = Promise.all(pending))
}
function sampled(id, o) {
  const { ctx, t, note, startSource, midi, v, tone, noiseBurst, length } = o
  const cached = audioCache.get(ctx)?.get(id)
  if (!cached?.length) return false
  const target = id === 'retro' ? midi - 24 : midi
  const picked = cached.reduce((a, b) => (Math.abs(a.base - target) < Math.abs(b.base - target) ? a : b))
  if (Math.abs(target - picked.base) > 16) return false
  const node = ctx.createBufferSource(),
    vol = ctx.createGain()
  const ratio = 2 ** ((target - picked.base) / 12)
  node.buffer = picked.buffer
  node.playbackRate.value = ratio
  const loop = sustaining.has(id) && node.buffer.duration > 0.7
  const end = loop ? 90 : node.buffer.duration / ratio
  if (loop) {
    node.loop = true
    node.loopStart = 0.305
    node.loopEnd = 0.66
    vol.gain.setValueAtTime(0, t)
    vol.gain.linearRampToValueAtTime(1.8, t + (id === 'melt' ? 0.085 : 0.017))
    vol.gain.setTargetAtTime(1.47, t + 0.38, 0.4)
    note.hold = id === 'melt' ? 0.149 : 0.119
    note.release = id === 'melt' ? 0.15 : 0.066
  } else {
    vol.gain.value =
      { koto: 4.1, shamisen: 3.12, limited: 2.8, lonely: 2.25, vibes: 2.25, pluck: 2.25 }[id] || 1.98
    note.release =
      { dream: 0.33, lonely: 0.28, vibes: 0.27, koto: 0.22, shamisen: 0.13, warm: 0.15, nylon: 0.092 }[id] ||
      0.078
  }
  node.connect(vol)
  vol.connect(note.gate)
  startSource(node, end)
  switch (id) {
    case 'la':
      vol.gain.cancelScheduledValues(t)
      vol.gain.setValueAtTime(0, t)
      vol.gain.setValueAtTime(0, t + 0.041)
      vol.gain.linearRampToValueAtTime(1.5, t + 0.099)
      vol.gain.setTargetAtTime(1.2, t + 0.16, 0.13)
      sing(o)
      break
    case 'limited':
      tone(1.0008, 0.21, 0.006, 1.55 * length, 'soft', 3)
      tone(2.003, 0.07, 0.02, 0.68)
      tone(4.004, 0.055, 0.009, 0.26)
      break
    case 'warm':
      tone(1, 0.43, 0.005, 1.5 * length, 'soft')
      break
    case 'shamisen':
      noiseBurst(2750, 0.39, 0.006)
      tone(0.999, 0.26, 0.002, 0.27, 'zither', 29)
      tone(1.001, 0.32, 0.002, 0.086, 'bridge', 23)
      break
    case 'nylon':
      tone(1, 0.34, 0.002, 0.43, 'nylon', 9)
      break
    case 'lonely':
      tone(2.005, 0.13, 0.001, 0.54)
      tone(5.38, 0.055, 0.001, 0.19)
      break
    case 'melt':
      tone(0.996, 0.27, 0.094, 0, 'bowed', -20, 6)
      break
    case 'dream':
      tone(2.001, 0.13, 0.01, 0.75)
      break
    case 'violin':
      tone(1, 0.105, 0.048, 0, 'bowed', -8, 13)
      break
  }
  if (id === 'shakuhachi' || id === 'violin' || id === 'flute') {
    const lfo = ctx.createOscillator(),
      depth = ctx.createGain()
    depth.gain.setValueAtTime(0, t)
    depth.gain.setTargetAtTime(id === 'violin' ? 14 : 8, t + 0.13, 0.14)
    lfo.frequency.value = id === 'violin' ? 5.7 : 5.1
    lfo.connect(depth)
    depth.connect(node.detune)
    startSource(lfo, end)
  }
  return true
}
// Source-filter voice. Crossfade a short lateral consonant into an open /a/,
// locking vowel resonances to Hz rather than shifting them with the key.
function sing({ ctx, t, f, v, note, startSource, noiseBurst }) {
  const formants = [
    [
      [305, 95, 1.11],
      [1240, 170, 0.2],
      [2470, 285, 0.09],
      [3400, 345, 0.045],
    ],
    [
      [680, 175, 0.84],
      [1650, 180, 0.68],
      [2950, 235, 0.31],
      [3750, 310, 0.18],
    ],
    [
      [930, 150, 1.12],
      [1510, 185, 0.86],
      [3120, 235, 0.46],
      [3820, 280, 0.29],
      [4860, 350, 0.11],
    ],
  ]
  const lfo = ctx.createOscillator(),
    depth = ctx.createGain()
  lfo.frequency.value = 5.45
  depth.gain.setValueAtTime(0, t)
  depth.gain.setTargetAtTime(15, t + 0.185, 0.093)
  lfo.connect(depth)
  startSource(lfo, 65)
  for (let a = 0; a < 3; a++) {
    const count = Math.max(2, Math.min(116, Math.ceil(7950 / f)))
    const amps = new Float32Array(count + 1)
    let energy = 0
    for (let n = 1; n <= count; n++) {
      const hz = n * f
      let h = 0.13 / Math.pow(n, 0.96)
      for (const [c, w, k] of formants[a]) h += k / (1 + ((hz - c) / w) ** 2)
      amps[n] = (h / (1 + hz / 2800)) * (n === 1 ? 1.1 : 1)
      energy += amps[n] ** 2
    }
    for (let n = 1; n <= count; n++) amps[n] /= Math.sqrt(energy)
    const osc = ctx.createOscillator(),
      amp = ctx.createGain()
    osc.setPeriodicWave(
      ctx.createPeriodicWave(new Float32Array(count + 1), amps, { disableNormalization: true }),
    )
    osc.frequency.value = f
    osc.detune.setValueAtTime(-88, t)
    osc.detune.linearRampToValueAtTime(-32, t + 0.038)
    osc.detune.linearRampToValueAtTime(9, t + 0.077)
    osc.detune.setTargetAtTime(0, t + 0.08, 0.021)
    depth.connect(osc.detune)
    const flow = [
      [
        [0, 0],
        [0.013, 0.49],
        [0.036, 0.42],
        [0.068, 0],
      ],
      [
        [0, 0],
        [0.03, 0],
        [0.052, 0.59],
        [0.089, 0],
      ],
      [
        [0, 0],
        [0.045, 0],
        [0.08, 0.98],
        [0.133, 0.84],
        [0.32, 0.86],
      ],
    ][a]
    for (const [sec, value] of flow) amp.gain.linearRampToValueAtTime(value, t + sec)
    osc.connect(amp)
    amp.connect(note.gate)
    startSource(osc, a === 2 ? 65 : 0.1)
  }
  noiseBurst(4950, 0.085, 0.055)
  note.hold = 0.158
  note.release = 0.071
}
export function specialVoice(id, o) {
  if (sampled(id, o)) return true
  const { tone, noiseBurst, note, length, v } = o
  switch (id) {
    case 'la':
      sing(o)
      break
    case 'square':
      tone(1, 0.57, 0.002, 0, 'square')
      note.release = 0.014
      break
    case 'triangle':
      tone(1, 1.06, 0.004, 0, 'triangle')
      note.release = 0.026
      break
    case 'calculator':
      tone(1, 0.79, 0.002, 0.34, 'pipe')
      tone(2, 0.23, 0.001, 0.19, 'square')
      tone(5, 0.07, 0.002, 0.07)
      note.hold = 0.12
      note.release = 0.028
      break
    case 'vibes':
      tone(1, 1.03, 0.001, 1.6)
      tone(1.006, 0.27, 0.003, 1.2)
      tone(4.04, 0.17, 0.001, 0.18)
      note.release = 0.21
      break
    case 'violin':
      tone(1, 0.69, 0.057, 0, 'bowed', -31, 18)
      tone(2, 0.25, 0.071, 0, 'reed', -31, 19)
      noiseBurst(3200, 0.1, 0.072)
      note.hold = 0.104
      note.release = 0.062
      break
    case 'melt':
      tone(0.995, 0.5, 0.11, 0, 'bowed', -45, 7)
      tone(1.004, 0.51, 0.12, 0, 'bowed', -24, 9)
      note.hold = 0.14
      note.release = 0.16
      break
    case 'pluck':
      tone(1, 0.88, 0.001, 0.146, 'nylon', 9)
      tone(2, 0.27, 0.002, 0.08)
      noiseBurst(1180, 0.32, 0.012)
      note.release = 0.078
      break
    case 'brass':
      tone(1, 0.54, 0.034, 0, 'sawtooth', -38, 5)
      tone(1.005, 0.41, 0.04, 0, 'reed', -37)
      tone(2, 0.17, 0.041, 0, 'sawtooth', -17)
      note.hold = 0.1
      break
    case 'distorted':
      tone(1, 0.45, 0.006, 0.8, 'sawtooth', 18, 5)
      tone(0.998, 0.25, 0.64 / 100, 0.58, 'square', 13, 6)
      tone(0.501, 0.2, 0.007, 0.83, 'sawtooth')
      break
    case 'accordion':
      tone(0.997, 0.39, 0.036, 0, 'reed')
      tone(1.005, 0.38, 0.034, 0, 'reed')
      tone(2, 0.13, 0.04, 0, 'sawtooth')
      note.release = 0.056
      break
    case 'retro':
    case 'bass':
      tone(0.25, 0.77, 0.004, 0.64, 'nylon', 14)
      tone(0.5, 0.48, 0.003, 0.4, 'soft', 8)
      tone(1, 0.21, 0.002, 0.08)
      noiseBurst(1440, 0.29, 0.014)
      break
    case 'deep':
      tone(0.498, 0.48, 0.17, 0, 'soft', -16, 5)
      tone(0.503, 0.41, 0.23, 0, 'pipe', -26, 7)
      tone(1, 0.54, 0.096, 0, 'triangle')
      tone(2, 0.21, 0.19, 0)
      note.hold = 0.17
      note.release = 0.29
      break
    default:
      return false
  }
  return true
}
