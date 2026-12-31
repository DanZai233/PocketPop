// Procedural instrument models. No recorded notes, phrases or source audio.
export const worldVoices = [
  ['shamisen', '三味线', 'Shamisen'],
  ['guzheng', '古筝', 'Guzheng'],
  ['pipa', '琵琶', 'Pipa'],
  ['erhu', '二胡', 'Erhu'],
  ['yangqin', '扬琴', 'Yangqin'],
  ['dizi', '竹笛', 'Dizi'],
  ['xiao', '箫', 'Xiao'],
  ['suona', '唢呐', 'Suona'],
  ['koto', '日本筝', 'Koto'],
  ['shakuhachi', '尺八', 'Shakuhachi'],
  ['banjo', '班卓琴', 'Banjo'],
  ['guqin', '古琴', 'Guqin'],
  ['ruan', '中阮', 'Zhongruan'],
  ['morin', '马头琴', 'Morin Khuur'],
  ['sitar', '西塔琴', 'Sitar'],
  ['sanshin', '三线', 'Sanshin'],
  ['kalimba', '拇指琴', 'Kalimba'],
  ['panflute', '排箫', 'Pan Flute'],
  ['ocarina', '陶笛', 'Ocarina'],
  ['taiko', '神乐太鼓', 'Kagura Taiko'],
].map(([id, name, english]) => ({ id, name, english }))

// Sine-series banks are band-limited by Web Audio. Separate transient banks
// keep the buzz of a string or the edge of a reed from outliving its attack.
const spectra = {
  skin: [0.86, 0.73, 0.37, 0.16, -0.077, -0.1, -0.035, 0.016],
  sawari: [
    0, 0.17, 0.36, 0.34, 0.21, 0.061, -0.098, -0.21, -0.16, -0.088, 0.016, 0.069, 0.104, 0.071, 0.026, -0.018,
    -0.051, -0.043, -0.019, 0.012, 0.031, 0.022, 0.01, 0.005,
  ],
  bachi: [
    0, 0, 0.14, 0.17, 0.13, 0.11, 0.15, 0.113, 0.088, 0.045, 0.021, -0.01, -0.061, -0.073, -0.08, -0.06,
    -0.048, -0.019, 0.011, 0.021, 0.05, 0.039, 0.034, 0.026, 0.013, 0.011,
  ],
  silk: [1, 0.32, 0.112, -0.026, -0.052, -0.022],
  steel: [1, 0.6, 0.24, 0.115, -0.044, -0.03, 0.026, 0.022],
  nail: [
    0, 0, 0.31, 0.27, 0.16, 0.049, -0.052, -0.14, -0.138, -0.096, -0.045, 0.033, 0.087, 0.067, 0.038, 0.01,
  ],
  pear: [0.98, 0.51, -0.031, -0.16, -0.065, 0.048, 0.041],
  strings: [1, 0.42, 0.15, 0.068, 0.035, 0.019],
  jangly: [0, 0.24, 0.081, 0.22, 0.06, 0.154, 0.101, 0.023, 0.085, 0.063, 0.029, 0.013],
  jawari: [0.8, 0.62, 0.46, 0.16, -0.18, -0.24, -0.18, -0.089, 0.032, 0.092, 0.076, 0.05, 0.044],
  round: [1, 0.24, 0.209, 0.026, 0.065, 0.009, 0.019],
  twang: [1, 0.83, 0.088, -0.17, -0.12, 0.04, 0.045],
  bow: [0.93, 0.64, 0.31, 0.19, 0.155, 0.098, 0.068, 0.04, 0.042, 0.027, 0.024, 0.01],
  horse: [0.83, 0.46, 0.55, 0.24, 0.18, 0.105, 0.09, 0.062, 0.039, 0.023, 0.015],
  bamboo: [1, 0.23, 0.12, 0.057, 0.022, 0.019, 0.008],
  membrane: [0, 0.2, 0.19, 0.14, 0.125, 0.089, 0.064, 0.055, 0.025, 0.036, 0.019, 0.013],
  airy: [1, 0.116, 0.031, 0.018, 0.01],
  endblown: [1, 0.21, 0.066, 0.03, 0.031, 0.022, 0.013],
  bell: [0.77, 0.66, 0.59, 0.41, 0.32, 0.23, 0.22, 0.151, 0.12, 0.094, 0.079, 0.06, 0.045, 0.028, 0.022],
  vessel: [1, 0.034, 0.023, 0.002],
  stopped: [1, 0.039, 0.123, 0.009, 0.028, 0.014, 0.011],
}

const waveCache = new WeakMap()
function wave(ctx, name) {
  if (!waveCache.has(ctx)) waveCache.set(ctx, new Map())
  const bank = waveCache.get(ctx)
  if (!bank.has(name)) {
    const imag = Float32Array.of(0, ...spectra[name])
    bank.set(
      name,
      ctx.createPeriodicWave(new Float32Array(imag.length), imag, {
        disableNormalization: true,
      }),
    )
  }
  return bank.get(name)
}

const ids = new Set(worldVoices.map((v) => v.id))
export function worldVoice(id, tools) {
  if (!ids.has(id)) return false
  const { ctx, t, f, v, length, note, tone, noiseBurst, envelope, startSource, noise } = tools
  const edge = 0.2 + 0.8 * v
  const ring = 0.16 + 0.84 * length
  const variance = 1 + 0.07 * (Math.random() - 0.5)
  const pluck = (0.45 + 0.65 * v) * variance
  const clampHz = (hz) => Math.min(hz, ctx.sampleRate * 0.46)
  const filter = (source, type, hz, q) => {
    const node = ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = clampHz(hz)
    node.Q.value = q
    source.connect(node)
    return node
  }
  // One vibrato per played note keeps the harmonics and the formants together.
  let vibrato
  function wobble(cents) {
    if (vibrato) return vibrato
    const lfo = ctx.createOscillator()
    lfo.frequency.value = (id === 'erhu' ? 5.6 : 4.9) * variance
    vibrato = ctx.createGain()
    vibrato.gain.setValueAtTime(0, t)
    vibrato.gain.setTargetAtTime(cents * (0.65 + 0.45 * v), t + 0.105, 0.135)
    lfo.connect(vibrato)
    startSource(lfo, 120)
    return vibrato
  }
  // resonance = [body frequency, peak gain dB, Q]. The resonance stays at
  // the same physical frequency as the played note changes.
  function layer(name, level, attack, decay, bend, ratio = 1, resonance, vibratoDepth = 0) {
    const hz = f * ratio
    if (hz >= ctx.sampleRate * 0.49) return
    const duration = decay ? Math.max(0.07, Math.min(14, attack + 7 * decay)) : 120
    const osc = ctx.createOscillator()
    osc.setPeriodicWave(wave(ctx, name))
    osc.frequency.value = hz
    if (bend) {
      osc.detune.setValueAtTime(bend * variance, t)
      osc.detune.setTargetAtTime(0, t, decay ? 0.026 : 0.047)
    }
    if (vibratoDepth) wobble(vibratoDepth).connect(osc.detune)
    let out = osc
    if (resonance) {
      out = filter(out, 'peaking', resonance[0], resonance[2])
      out.gain.value = resonance[1]
    }
    envelope(out, level, attack, decay, duration)
    startSource(osc, duration)
  }

  function air(hz, strength, attack, q = 0.8) {
    const jet = ctx.createBufferSource()
    jet.buffer = noise
    jet.loop = true
    jet.playbackRate.value = variance
    const out = filter(jet, 'bandpass', hz, q)
    envelope(out, strength * edge, attack, 0, 120)
    startSource(jet, 120)
  }
  function sustain(attack, release) {
    note.hold = attack + 0.02
    note.release = release
  }

  switch (id) {
    case 'shamisen': {
      // The plectrum strikes a string and the skin. A short, low body impact
      // underneath a longer, slightly stretched sawari buzz gives a dry onset.
      const snap = (18 + 17 * v) * variance
      layer('skin', 0.69, 0.0028, 0.48 * ring, snap, 1, [680, 2.8, 1.15])
      layer('sawari', 0.79 * edge, 0.004, 0.154 * ring, snap + 6, 1.0015, [2140, 3.3, 1.2])
      layer('bachi', 0.76 * edge, 0.001, 0.049 * ring, snap + 21, 1.0047)
      tone(1.0007, 0.15, 0.009, 0.69 * ring, 'sine', snap * 0.8)
      tone((307 * variance) / f, 0.31 * pluck, 0.0013, 0.022, 'sine', 151)
      noiseBurst(895, 0.68 * variance, 0.012)
      noiseBurst(4100 + 0.37 * f, 0.51, 0.008)
      note.release = 0.077
      break
    }
    case 'guzheng':
      layer('steel', 0.77, 0.0038, 1.27 * ring, 17 * pluck, 1, [880, 1.8, 0.82])
      layer('nail', 0.69 * edge, 0.002, 0.295 * ring, 23 * pluck, 1.001)
      tone(2.0025, 0.17, 0.006, 0.66 * ring, 'soft', 13)
      tone(1.001, 0.148, 0.029, 1.02 * ring, 'sine', 3, 13)
      noiseBurst(2920 + 0.6 * f, 0.32, 0.012)
      note.release = 0.217
      break
    case 'pipa':
      layer('pear', 0.815, 0.0023, 0.59 * ring, 16 * pluck, 1, [1120, 3.1, 1.38])
      layer('nail', 0.92 * edge, 0.0013, 0.098 * ring, 23, 1.0024, [2660, 2.5, 1.4])
      tone(2.0008, 0.11, 0.003, 0.37 * ring, 'sine', 12)
      noiseBurst(1720, 0.59, 0.012)
      noiseBurst(4900, 0.29, 0.005)
      note.release = 0.073
      break
    case 'erhu':
      layer('bow', 0.62, 0.084 - 0.037 * v, 0, -81 * pluck, 1, [1150, 4.3, 1.08], 26)
      layer('membrane', 0.34 * edge, 0.079, 0, -81 * pluck, 1, [2540, 3.2, 1.3], 26)
      noiseBurst(1430, 0.19, 0.047)
      air(2750, 0.037, 0.064, 1.38)
      sustain(0.079, 0.075)
      break
    case 'yangqin':
      // Two nearly unison courses plus a harder, fast-decaying hammer response.
      layer('strings', 0.55, 0.002, 1.22 * ring, 5, 0.9987)
      layer('strings', 0.49, 0.003, 0.96 * ring, 6, 1.0019)
      layer('jangly', 0.78 * edge, 0.0012, 0.275 * ring, 6, 1.004)
      tone(4.018, 0.132 * edge, 0.002, 0.38 * ring)
      noiseBurst(1940 + 0.3 * f, 0.5, 0.008)
      note.release = 0.236
      break
    case 'dizi':
      layer('bamboo', 0.78, 0.051 - 0.027 * v, 0, -26 * pluck, 1, [1600, 1.6, 1], 11)
      layer('membrane', 0.49 * edge, 0.042, 0, -26 * pluck, 1, [3650, 3.2, 1.04], 11)
      noiseBurst(3530, 0.19, 0.04)
      air(3500 + 0.48 * f, 0.052, 0.033)
      sustain(0.041, 0.043)
      break
    case 'xiao':
      layer('airy', 0.91, 0.089 - 0.021 * v, 0, -42, 1, [725, 1.7, 0.81], 8)
      noiseBurst(1320, 0.28, 0.079)
      air(1770 + 0.61 * f, 0.134, 0.064, 0.71)
      sustain(0.084, 0.094)
      break
    case 'suona':
      layer('bell', 0.54, 0.037 - 0.018 * v, 0, -55 * pluck, 1, [1610, 4, 1], 17)
      layer('membrane', 0.28 * edge, 0.014, 0, -55 * pluck, 1, [2880, 3.2, 0.91], 17)
      noiseBurst(1720, 0.29, 0.032)
      air(3400, 0.031, 0.03)
      sustain(0.043, 0.048)
      break
    case 'koto':
      layer('silk', 0.94, 0.0031, 0.97 * ring, 31 * pluck, 1, [594, 2, 1.2])
      layer('nail', 0.74 * edge, 0.0014, 0.185 * ring, 42 * pluck, 1.0007)
      tone(2.0018, 0.23, 0.004, 0.69 * ring, 'sine', 26)
      tone(3.006, 0.132, 0.003, 0.33 * ring, 'sine', 17)
      noiseBurst(1140, 0.53, 0.012)
      noiseBurst(4100, 0.26, 0.01)
      note.release = 0.155
      break
    case 'shakuhachi':
      layer('endblown', 0.89, 0.094 - 0.035 * v, 0, -95 * pluck, 1, [1235, 2.15, 0.94], 17)
      layer('membrane', 0.29 * edge, 0.021, 0.053, -52)
      air(2120 + 0.46 * f, 0.18, 0.044, 0.94)
      noiseBurst(2390, 0.52, 0.06)
      sustain(0.087, 0.082)
      break
    case 'banjo':
      layer('twang', 0.74, 0.002, 0.376 * ring, 12 * pluck, 1, [815, 3, 1.45])
      layer('jangly', 1.03 * edge, 0.0015, 0.109 * ring, 18, 1.0019)
      tone(2.003, 0.27, 0.0029, 0.172 * ring, 'soft', 9)
      tone(464 / f, 0.164 * edge, 0.001, 0.024, 'sine', 80)
      noiseBurst(3230, 0.44, 0.008)
      note.release = 0.082
      break
    case 'guqin':
      layer('silk', 0.91, 0.005, 1.43 * ring, 9, 1, [390, 2.1, 0.83])
      layer('nail', 0.37 * edge, 0.004, 0.114 * ring, 24, 1.0009)
      tone(2.0017, 0.17, 0.008, 0.55 * ring, 'sine', 4)
      tone(0.9992, 0.146, 0.053, 1.04 * ring, 'sine', -12, 16)
      noiseBurst(700, 0.47, 0.027)
      note.release = 0.212
      break
    case 'ruan':
      layer('round', 0.93, 0.004, 0.72 * ring, 14, 1, [560, 2.6, 0.82])
      layer('nail', 0.49 * edge, 0.002, 0.14 * ring, 19, 1.001)
      tone(2.002, 0.3, 0.003, 0.27 * ring, 'sine', 16)
      noiseBurst(1260, 0.37, 0.019)
      note.release = 0.097
      break
    case 'morin':
      layer('horse', 0.68, 0.11 - 0.043 * v, 0, -49, 1, [693, 2.6, 0.91], 16)
      layer('bow', 0.24, 0.095, 0, -49, 0.9988, [1650, 1.82, 1.15], 16)
      noiseBurst(1690, 0.26, 0.057)
      air(2330, 0.066, 0.064, 1.2)
      sustain(0.095, 0.123)
      break
    case 'sitar':
      layer('jawari', 0.67, 0.0036, 0.63 * ring, 34 * pluck, 1, [990, 2.6, 1.04])
      layer('sawari', 0.61 * edge, 0.006, 0.41 * ring, 47, 1.0025, [2010, 2.8, 1.21])
      tone(1.0018, 0.22, 0.053, 1.14 * ring, 'soft', 4)
      tone(2.004, 0.129, 0.047, 1.06 * ring)
      tone(3.005, 0.087, 0.023, 0.79 * ring)
      noiseBurst(2600, 0.31, 0.019)
      note.release = 0.187
      break
    case 'sanshin':
      layer('skin', 0.76, 0.0043, 0.695 * ring, 22 * pluck, 1, [540, 2.2, 1.2])
      layer('nail', 0.54 * edge, 0.0019, 0.122 * ring, 23, 1.001)
      tone(1.002, 0.16, 0.023, 0.56 * ring, 'soft')
      tone(360 / f, 0.173, 0.003, 0.037, 'sine', 37)
      noiseBurst(1510, 0.52, 0.017)
      note.release = 0.101
      break
    case 'kalimba':
      tone(1, 1.08, 0.003, 0.827 * ring, 'sine', 5)
      tone(2.001, 0.09, 0.003, 0.436 * ring)
      tone(5.91, 0.285 * edge, 0.002, 0.093 * ring)
      tone(12.32, 0.087 * edge, 0.001, 0.041)
      tone((360 * variance) / f, 0.26, 0.0021, 0.037, 'sine', 42)
      noiseBurst(3120, 0.246, 0.006)
      note.release = 0.195
      break
    case 'panflute':
      layer('stopped', 0.96, 0.041 - 0.018 * v, 0, 49, 1, [1320, 1.22, 0.97], 8)
      air(3490, 0.063, 0.056, 0.88)
      noiseBurst(2750 + 0.33 * f, 0.55, 0.036)
      sustain(0.057, 0.081)
      break
    case 'ocarina':
      layer('vessel', 0.97, 0.044 - 0.02 * v, 0, -29, 1, null, 12)
      air(1590 + 0.42 * f, 0.045, 0.031)
      noiseBurst(1820, 0.19, 0.023)
      sustain(0.04, 0.053)
      break
    case 'taiko': {
      // Tune the head with the key. A short downward pitch sweep models the
      // impact, followed by the air-column thump and non-harmonic drum modes.
      const bend = (132 + 208 * v) * variance
      const boom = 0.77 + 0.23 * ring
      const rim = (0.35 + 0.56 * v) * variance
      tone(1, 0.91, 0.0018, 0.218 * boom, 'sine', bend)
      tone(0.5, 0.65, 0.006, 0.263 * boom, 'sine', 0.57 * bend)
      tone(1.594, 0.39 * rim, 0.0014, 0.109 * boom, 'sine', 0.69 * bend)
      tone(2.136, 0.24 * rim, 0.0013, 0.084 * boom, 'sine', 0.51 * bend)
      tone(2.298, 0.168 * rim, 0.0026, 0.067 * boom, 'sine', 0.47 * bend)
      tone(3.155, 0.132 * rim, 0.001, 0.039 * boom, 'sine', 0.34 * bend)
      tone((238 * variance) / f, 0.29 * pluck, 0.0023, 0.047, 'sine', 137)
      noiseBurst(740 + Math.min(380, f), 0.79 * variance, 0.026)
      noiseBurst(3980, 0.68 * edge, 0.007)
      note.hold = 0.088
      note.release = 0.19
      break
    }
  }
  return true
}
