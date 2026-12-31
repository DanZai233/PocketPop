// Original oscillator, resonator and percussion models for the pocket keyboard.
export const classicVoices = [
  ['steel', '民谣钢弦吉他', 'Steel Guitar'],
  ['glock', '钟琴', 'Glockenspiel'],
  ['church', '教堂管风琴', 'Church Organ'],
  ['sax', '萨克斯', 'Saxophone'],
  ['piccolo', '短笛', 'Piccolo'],
  ['trumpet', '小号', 'Trumpet'],
  ['handpan', '手碟', 'Handpan'],
  ['saw', '锯齿波', 'Saw Wave'],
  ['clean', '清音电吉他', 'Clean Electric Guitar'],
  ['synthstrings', '合成弦乐', 'Synth Strings'],
  ['synthvoice', '合成人声', 'Synth Voice'],
  ['newage', '新世纪', 'New Age'],
  ['crystal', '合成水晶', 'Crystal'],
  ['kit', '架子鼓', 'Drum Kit'],
  ['rush', '疾走鼓组', 'Rush Kit'],
].map(([id, name, english]) => ({ id, name, english }))

// Semitone order. The five top-row natural keys are kick, snare, closed hat,
// open hat and clap. The next row holds the toms, ride and crash.
export const drumLabels = [
  '底鼓',
  '重底鼓',
  '军鼓',
  '边击',
  '闭镲',
  '开镲',
  '脚镲',
  '拍手',
  '响指',
  '低嗵',
  '地嗵',
  '中嗵',
  '高嗵',
  '牛铃',
  '叮镲',
  '镲帽',
  '吊镲',
  '铃鼓',
  '低木鱼',
  '沙锤',
  '高木鱼',
  '高邦戈',
  '低邦戈',
  '响棒',
  '中国镲',
]

const spectra = {
  steel: [1, 0.46, 0.27, 0.099, -0.045, -0.091, -0.053, -0.019, 0.022, 0.017],
  pick: [
    0, 0.059, 0.21, 0.26, 0.22, 0.111, 0.036, -0.084, -0.153, -0.116, -0.072, -0.025, 0.026, 0.047, 0.052,
    0.036, 0.011,
  ],
  electric: [0.98, 0.27, 0.174, 0.058, -0.058, -0.049, -0.039, -0.01, 0.015, 0.013],
  metal: [0, 0.144, 0.219, 0.039, 0.134, 0.027, 0.061, 0.024, 0.017],
  sax: [1, 0.48, 0.52, 0.29, 0.26, 0.113, 0.104, 0.055, 0.068, 0.028, 0.037, 0.021, 0.013, 0.01],
  trumpet: [
    0.83, 0.69, 0.58, 0.428, 0.326, 0.22, 0.15, 0.147, 0.103, 0.069, 0.047, 0.036, 0.023, 0.013, 0.009,
  ],
  piccolo: [1, 0.113, 0.102, 0.031, 0.037, 0.015, 0.012, 0.007],
  chorale: [1, 0.11, 0.18, 0.048, 0.03, 0.013, 0.017, 0.006],
  formants: [
    1, 0.43, 0.318, 0.201, 0.154, 0.115, 0.094, 0.072, 0.054, 0.041, 0.036, 0.028, 0.024, 0.018, 0.016, 0.012,
  ],
}
const ids = new Set(classicVoices.map((v) => v.id))
const waves = new WeakMap()
const hats = new WeakMap()
const limit = (n, low, high) => Math.max(low, Math.min(high, n))
// Keep short clicks audible against longer drum and cymbal tails.
const drumTrim = [
  1.44, 1.4, 1.64, 2.6, 3.45, 1.39, 3.01, 2.24, 3.5, 1.37, 1.37, 1.4, 1.46, 1.7, 1.32, 1.61, 1.29, 1.88, 2.72,
  2.35, 2.69, 1.78, 1.79, 3.42, 1.37,
]

function oscillator(ctx, hz, shape) {
  const osc = ctx.createOscillator()
  osc.frequency.value = hz
  if (spectra[shape]) {
    if (!waves.has(ctx)) waves.set(ctx, new Map())
    const bank = waves.get(ctx)
    if (!bank.has(shape)) {
      const imag = Float32Array.of(0, ...spectra[shape])
      bank.set(
        shape,
        ctx.createPeriodicWave(new Float32Array(imag.length), imag, {
          disableNormalization: true,
        }),
      )
    }
    osc.setPeriodicWave(bank.get(shape))
  } else osc.type = shape
  return osc
}

function filter(ctx, node, type, hz, q = 0.8, gain = 0) {
  const band = ctx.createBiquadFilter()
  band.type = type
  band.frequency.value = limit(hz, 20, 0.47 * ctx.sampleRate)
  band.Q.value = q
  band.gain.value = gain
  node.connect(band)
  return band
}

function drums(tools, fast) {
  const { ctx, t, note, v, noise, index, startSource, envelope } = tools
  const key = ((Math.trunc(index || 0) % 25) + 25) % 25
  const edge = 0.38 + 0.62 * v
  const pitch = (fast ? 1.104 : 1) * (0.976 + 0.031 * v + Math.random() * 0.012)
  const bite = fast ? 1.29 : 1
  const short = fast ? 0.72 : 1
  note.gate.gain.value *= drumTrim[key] * (fast ? 1.1 : 1)
  note.hold = 0.091
  note.release = 0.151

  // Body modes are fixed to the drum rather than to the keyboard octave.
  function mode(hz, amp, decay, sweep = 1, fall = 0.016, wave = 'sine', attack = 0.0012) {
    const endHz = hz * pitch
    const duration = Math.max(0.062, decay * 7)
    const osc = oscillator(ctx, endHz, wave)
    if (sweep !== 1) {
      osc.frequency.setValueAtTime(endHz * sweep, t)
      osc.frequency.setTargetAtTime(endHz, t, fall)
    }
    envelope(osc, amp, attack, decay, duration)
    startSource(osc, duration)
  }

  // Each sound gets its own noise band and envelope. The closely spaced
  // transients of handclaps are scheduled in audio time, not by timers.
  function hiss(hz, q, level, decay, attack = 0.001, offset = 0) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    const duration = Math.max(0.057, attack + 7 * decay + offset)
    src.playbackRate.setValueAtTime(0.82 + Math.random() * 0.32, t)
    src.playbackRate.linearRampToValueAtTime(0.72 + Math.random() * 0.21, t + duration)
    const out = filter(ctx, src, 'bandpass', hz * pitch, q)
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0, t)
    amp.gain.setValueAtTime(0, t + offset)
    amp.gain.linearRampToValueAtTime(level * edge, t + offset + attack)
    amp.gain.setTargetAtTime(0, t + offset + attack, decay)
    out.connect(amp)
    amp.connect(note.gate)
    startSource(src, duration)
  }

  function cymbal(scale, level, decay, spread = 1) {
    const d = decay * short
    // A small bank of mutually inharmonic metal modes sits behind the noise.
    const partials = [1033, 1561, 2467, 3381, 4953, 6859]
    partials.forEach((hz, i) => {
      const a = [0.066, 0.092, 0.119, 0.094, 0.073, 0.047][i]
      mode(
        hz * scale * (1 + i * (spread - 1) * 0.11),
        level * a * edge,
        d * (1.3 - 0.122 * i),
        1.004,
        0.032,
        fast && i < 2 ? 'triangle' : 'sine',
      )
    })
    hiss(4830 * scale, 0.92, 1.14 * level, d)
    hiss(8280, 1.14, 0.7 * level * bite, d * 0.5)
    hiss(2860 * scale, 1.7, 0.39 * level, d * 1.24, 0.009)
    note.release = Math.max(0.14, d * 1.24)
  }

  switch (key) {
    case 0:
    case 1: {
      const heavy = key === 1
      const hz = heavy ? 46 : 59
      const d = (heavy ? 0.209 : 0.137) * short
      mode(hz, 1.34, d, fast ? 4.24 : 3.16, fast ? 0.009 : 0.016)
      mode(hz * 1.86, 0.42, 0.045 * short, 2.44, 0.015, 'triangle')
      mode(172, 0.23 * edge, 0.018, 2.38, 0.007)
      hiss(fast ? 3980 : 2410, 0.89, 0.86 * bite, 0.009)
      hiss(590, 1.8, 0.74, 0.023)
      if (fast || heavy) mode(hz, 0.27, d * 0.65, 2.6, 0.014, 'triangle')
      break
    }
    case 2:
      mode(186, 0.76, 0.089 * short, 1.36, 0.022, fast ? 'triangle' : 'sine')
      mode(331, 0.32, 0.056, 1.12)
      mode(648, 0.136, 0.033, 1.06)
      hiss(2920, 0.72, 1.22 * bite, 0.094 * short, 0.003)
      hiss(6470, 1.31, 0.86, 0.068 * short)
      hiss(1180, 0.86, 0.68, 0.019)
      break
    case 3:
      mode(437, 0.63, 0.032, 1.07)
      mode(768, 0.35, 0.026, 1.04)
      mode(1830, 0.32, 0.017, 1.02)
      hiss(2860, 1.04, 1.15, 0.012)
      break
    case 4:
    case 5:
    case 6: {
      // Closing the pedal immediately damps any still ringing open hat.
      const previous = hats.get(ctx)
      if (previous) previous.gain.setTargetAtTime(0, t, 0.006)
      hats.set(ctx, note.gate)
      const open = key === 5
      const foot = key === 6
      cymbal(foot ? 1.12 : 1.42, foot ? 0.65 : 0.86, open ? 0.218 : foot ? 0.051 : 0.032, 1.22)
      if (foot) mode(391, 0.211, 0.034, 1.65)
      break
    }
    case 7:
      for (let i = 0; i < 4; i++) hiss(1310 + 190 * i, 0.93, 1.41, 0.008, 0.001, 0.011 * i * short)
      hiss(2080, 0.91, 0.95 * bite, 0.101 * short, 0.009, 0.024)
      break
    case 8:
      mode(780, 0.45, 0.024, 1.3, 0.006)
      mode(1250, 0.28, 0.016, 1.16)
      hiss(2690, 0.94, 1.22, 0.015)
      hiss(5650, 1.02, 0.71, 0.008, 0.001, 0.009)
      break
    case 9:
    case 10:
    case 11:
    case 12: {
      const hz = [119, 91, 155, 208][key - 9]
      const d = 0.161 * Math.sqrt(127 / hz) * short
      mode(hz, 1.16, d, fast ? 1.63 : 1.32, 0.031)
      mode(hz * 1.602, 0.37, d * 0.56, 1.18, 0.023)
      mode(hz * 2.194, 0.22, d * 0.25, 1.14)
      hiss(2010, 1.06, 0.76 * bite, 0.012)
      hiss(620, 1.53, 0.57, 0.033)
      break
    }
    case 13:
      mode(547, 0.62, 0.118 * short, 1.012, 0.009, 'triangle')
      mode(813, 0.46, 0.098 * short, 1.014, 0.008, 'triangle')
      mode(1571, 0.16, 0.068)
      hiss(2910, 1.19, 0.51, 0.012)
      break
    case 14:
      cymbal(0.92, 0.68, 0.32)
      mode(1423, 0.224, 0.36)
      mode(1713, 0.188, 0.31)
      break
    case 15:
      mode(1230, 0.37, 0.233)
      mode(2479, 0.271, 0.181)
      mode(3271, 0.164, 0.124)
      hiss(3780, 1.17, 0.68, 0.074)
      note.release = 0.34
      break
    case 16:
      cymbal(0.76, 0.94, 0.51, 1.09)
      break
    case 17:
      cymbal(1.14, 0.68, 0.107, 0.77)
      hiss(6980, 0.9, 0.71, 0.062, 0.015, 0.028)
      mode(278, 0.33, 0.041, 1.51)
      break
    case 18:
    case 20: {
      const hz = key === 18 ? 477 : 741
      mode(hz, 0.88, 0.048, 1.061)
      mode(2.61 * hz, 0.26, 0.022)
      mode(4.227 * hz, 0.107, 0.012)
      hiss(2250, 0.97, 0.52, 0.009)
      break
    }
    case 19:
      hiss(6320, 1.23, 1.27 * bite, 0.028, 0.015)
      hiss(9580, 1.88, 0.82, 0.045, 0.029)
      break
    case 21:
    case 22: {
      const hz = key === 21 ? 359 : 245
      mode(hz, 0.94, 0.087 * short, 1.21, 0.024)
      mode(hz * 1.53, 0.41, 0.053, 1.09)
      mode(hz * 2.24, 0.32, 0.037, 1.14)
      hiss(1260, 1.25, 0.81, 0.015)
      break
    }
    case 23:
      mode(1623, 0.67, 0.031, 1.023)
      mode(2391, 0.23, 0.025)
      hiss(3720, 1.27, 0.82, 0.009)
      break
    case 24:
      cymbal(0.63, 0.93, 0.36, 1.61)
      mode(492, 0.21, 0.195, 1.18, 0.051)
      mode(667, 0.162, 0.17, 1.13, 0.041)
      break
  }
}

export function classicVoice(id, tools) {
  if (!ids.has(id)) return false
  if (id === 'kit' || id === 'rush') {
    drums(tools, id === 'rush')
    return true
  }
  const { ctx, t, f, v, length, note, tone, noiseBurst, envelope, startSource, noise } = tools
  const edge = 0.21 + 0.79 * v
  const ring = 0.17 + 0.83 * length
  const flutter = 4.84 + Math.random() * 0.64

  function voice(shape, ratio, level, attack, decay, options = {}) {
    const hz = f * ratio
    if (hz > 0.49 * ctx.sampleRate) return
    const duration = decay ? limit(attack + 7 * decay, 0.062, 14) : 120
    const osc = oscillator(ctx, hz, shape)
    const { bend, vibrato, cutoff, peak } = options
    if (bend) {
      osc.detune.setValueAtTime(bend, t)
      osc.detune.setTargetAtTime(0, t, 0.036)
    }
    if (vibrato) {
      const lfo = ctx.createOscillator()
      const depth = ctx.createGain()
      lfo.frequency.value = flutter
      depth.gain.setValueAtTime(0, t)
      depth.gain.setTargetAtTime(vibrato, t + 0.103, 0.111)
      lfo.connect(depth)
      depth.connect(osc.detune)
      startSource(lfo, duration)
    }
    let out = osc
    if (peak) out = filter(ctx, out, 'peaking', peak[0], peak[1], peak[2])
    if (cutoff) {
      out = filter(ctx, out, 'lowpass', cutoff[0], 0.42)
      out.frequency.setTargetAtTime(Math.min(cutoff[1], 0.465 * ctx.sampleRate), t, cutoff[2])
    }
    envelope(out, level, attack, decay, duration)
    startSource(osc, duration)
  }

  function breath(hz, level) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    src.playbackRate.value = 0.83 + Math.random() * 0.31
    const air = filter(ctx, src, 'bandpass', hz, 1.28)
    envelope(air, level * edge, 0.036, 0, 120)
    startSource(src, 120)
  }

  switch (id) {
    case 'steel':
      voice('steel', 1, 0.76, 0.0026, 1.05 * ring, { bend: 15 * edge, peak: [580, 1.12, 1.84] })
      voice('pick', 1.001, 0.92 * edge, 0.0016, 0.182 * ring, { bend: 23, peak: [2700, 1.41, 2.6] })
      tone(1.0013, 0.207, 0.006, 0.84 * ring, 'soft', 5)
      tone(2.0027, 0.19, 0.003, 0.478 * ring, 'sine', 11)
      noiseBurst(4150, 0.34, 0.008)
      noiseBurst(937, 0.38, 0.022)
      note.release = 0.105
      break
    case 'glock':
      tone(1, 0.93, 0.0014, 1.042 * ring)
      tone(1.0017, 0.192, 0.005, 1.17 * ring)
      tone(2.757, 0.273 * edge, 0.0011, 0.393 * ring)
      tone(5.406, 0.21 * edge, 0.0011, 0.216 * ring)
      tone(8.91, 0.113 * edge, 0.0011, 0.089 * ring)
      noiseBurst(6100, 0.186, 0.007)
      note.release = 0.415
      break
    case 'church':
      voice('chorale', 0.5, 0.318, 0.079, 0, { bend: -6 })
      voice('chorale', 1, 0.584, 0.047, 0, { bend: -4 })
      voice('chorale', 2.001, 0.304, 0.037, 0)
      tone(1.498, 0.139, 0.066, 0)
      tone(2.999, 0.167, 0.035, 0)
      tone(4.003, 0.117, 0.037, 0)
      tone(6.001, 0.064, 0.032, 0)
      noiseBurst(1840, 0.091, 0.035)
      note.hold = 0.081
      note.release = 0.226
      break
    case 'sax':
      voice('sax', 1, 0.614, 0.081 - 0.043 * v, 0, {
        bend: -51,
        vibrato: 14,
        peak: [1060, 1.19, 3.24],
        cutoff: [f * 2 + 480, f * 2 + 3270 * edge, 0.049],
      })
      breath(2350, 0.058)
      noiseBurst(1490, 0.171, 0.041)
      note.hold = 0.087
      note.release = 0.067
      break
    case 'piccolo':
      voice('piccolo', 1, 0.85, 0.043 - 0.022 * v, 0, {
        bend: -21,
        vibrato: 8,
        peak: [3020, 1.42, 2.33],
      })
      breath(4520 + 0.42 * f, 0.061)
      noiseBurst(5210, 0.181, 0.024)
      note.hold = 0.047
      note.release = 0.044
      break
    case 'trumpet':
      voice('trumpet', 1, 0.614, 0.06 - 0.038 * v, 0, {
        bend: -33,
        vibrato: 7,
        peak: [1730, 1.04, 2.5],
        cutoff: [1.32 * f + 850, f * 2 + 5100 * edge, 0.027],
      })
      voice('metal', 1, 0.27 * edge, 0.007, 0.074, { bend: -56 })
      noiseBurst(2380, 0.14, 0.03)
      note.hold = 0.064
      note.release = 0.051
      break
    case 'handpan':
      tone(1, 0.93, 0.004, 0.794 * ring, 'sine', 21)
      tone(2.0007, 0.399, 0.003, 0.647 * ring, 'sine', 12)
      tone(3.0031, 0.257, 0.002, 0.455 * ring, 'sine', 9)
      tone(1.004, 0.148, 0.019, 0.598 * ring)
      tone(4.173, 0.115 * edge, 0.0017, 0.095 * ring)
      tone(179 / f, 0.23, 0.0029, 0.061, 'sine', 67)
      noiseBurst(1100, 0.32, 0.016)
      note.release = 0.295
      break
    case 'saw':
      voice('sawtooth', 1, 0.937, 0.004, 0, {
        cutoff: [f * 2 + 9100 * edge, f * 2 + 4200 * edge, 0.211],
      })
      note.release = 0.038
      break
    case 'clean':
      voice('electric', 1, 0.819, 0.003, 1.47 * ring, { bend: 9, peak: [1820, 1.16, 2.25] })
      voice('electric', 0.9983, 0.218, 0.02, 1.26 * ring, { bend: -4, vibrato: 4.7 })
      voice('metal', 1.0011, 0.69 * edge, 0.002, 0.263 * ring, { bend: 16 })
      noiseBurst(2180, 0.158, 0.009)
      note.release = 0.078
      break
    case 'synthstrings':
      for (const [ratio, level, attack] of [
        [0.993, 0.401, 0.094],
        [1.0063, 0.421, 0.143],
        [1, 0.43, 0.121],
      ]) {
        voice('sawtooth', ratio, level * 1.43, attack, 0, {
          cutoff: [f + 740, 2 * f + 1720 * edge, 0.162],
        })
      }
      tone(0.5004, 0.22, 0.16, 0, 'soft')
      note.hold = 0.149
      note.release = 0.222
      break
    case 'synthvoice': {
      // A stationary synthetic vowel choir, without lyrics or vocal samples.
      const choir = ctx.createGain()
      for (const ratio of [0.9966, 1.004, 1]) {
        const osc = oscillator(ctx, f * ratio, 'formants')
        osc.connect(choir)
        startSource(osc, 120)
      }
      const a = filter(ctx, choir, 'peaking', 588, 2.9, 5.4)
      const b = filter(ctx, a, 'peaking', 1130, 3.7, 6.18)
      const c = filter(ctx, b, 'peaking', 2520, 4.3, 3.82)
      a.frequency.setTargetAtTime(692, t + 0.063, 0.149)
      b.frequency.setTargetAtTime(1050, t + 0.073, 0.116)
      envelope(c, 0.281, 0.114, 0, 120)
      breath(3270, 0.027)
      note.hold = 0.129
      note.release = 0.245
      break
    }
    case 'newage':
      tone(1, 0.63, 0.004, 0.674 * ring, 'soft')
      tone(2.002, 0.304 * edge, 0.003, 0.391 * ring)
      tone(4.995, 0.122 * edge, 0.004, 0.167 * ring)
      tone(0.998, 0.381, 0.092, 0, 'soft')
      tone(1.0024, 0.354, 0.128, 0, 'pipe')
      tone(0.5, 0.253, 0.166, 0, 'sine')
      note.release = 0.31
      break
    case 'crystal':
      tone(1, 0.751, 0.009, 1.36 * ring)
      tone(1.0027, 0.243, 0.022, 1.16 * ring)
      tone(2.0034, 0.315, 0.004, 0.698 * ring)
      tone(3.996, 0.229 * edge, 0.003, 0.543 * ring)
      tone(6.014, 0.147 * edge, 0.004, 0.276 * ring)
      tone(7.999, 0.089 * edge, 0.009, 0.426 * ring)
      note.release = 0.369
      break
  }
  return true
}
