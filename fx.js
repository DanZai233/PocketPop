// Independent procedural percussion, ambience and arcade effects. No samples.
export const fxLabels = {
  nature: [
    '沙锤1',
    '沙锤2',
    '沙锤3',
    '沙锤4',
    '雨棍1',
    '果实摇铃1',
    '果实摇铃2',
    '竹风铃',
    '木鱼1',
    '木鱼2',
    '木鱼3',
    '康加鼓中音',
    '手铃',
    '禅音钟1',
    '禅音钟2',
    '细雨',
    '海浪',
    '溪流',
    '林间风声',
    '雷鸣',
    '篝火',
    '鸟鸣',
    '虫鸣',
    '蛙鸣',
    '洞穴水滴',
  ],
  fun: [
    '故障音',
    '逆转',
    '和风1',
    '和风2',
    '和风3',
    'Miku',
    '搓碟',
    '滑动变阻',
    '禁止通行',
    '居合斩',
    '乱码',
    '鼓击',
    '能量波',
    '逆行',
    '琶音器过门',
    '赛博信息',
    '诶？',
    '数据传输',
    '太鼓',
    '下落',
    '快门',
    '来信',
    '信号1',
    '信号2',
    '信号3',
  ],
}

const rate = 24000
const tau = 2 * Math.PI
const cache = new WeakMap()
const lengths = {
  nature: [
    0.16, 0.24, 0.34, 0.41, 1.95, 0.47, 0.58, 1.66, 0.25, 0.32, 0.38, 0.58, 1.95, 3.1, 3.75, 3.1, 4, 3.3, 3.6,
    3.95, 3.1, 3.7, 3.3, 3.5, 3.85,
  ],
  fun: [
    0.48, 0.62, 1.3, 1.55, 1.53, 0.59, 0.65, 0.49, 0.63, 0.8, 0.64, 0.99, 0.95, 0.86, 0.83, 0.75, 0.39, 0.79,
    0.78, 0.79, 0.41, 1.21, 0.59, 0.72, 0.84,
  ],
}

// Render once on the first strike. Keeping grains together in a buffer means
// even a cascade of 500 seeds costs just one live AudioBufferSourceNode.
function render(ctx, id, index) {
  const seconds = lengths[id][index]
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * rate), rate)
  const a = buffer.getChannelData(0)
  let seed = 12937 + index * 7119 + (id === 'fun' ? 3513 : 0)
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const between = (min, max) => min + rand() * (max - min)
  const reps = (n, fn) => {
    for (let i = 0; i < n; i++) fn(i)
  }
  // Frequency contours use piecewise linear Hertz sweeps. Gains are tapered at
  // both ends, including very short mechanical clicks.
  const osc = (offset, len, curve, amp, decay = 4, attack = 0.002, shape = 'sine') => {
    const hz = typeof curve === 'number' ? [curve, curve] : curve
    let phase = 0,
      base = Math.round(offset * rate),
      n = Math.min(a.length - base, Math.ceil(len * rate))
    const fade = Math.max(1, Math.min(attack * rate, n * 0.9)),
      tail = Math.max(1, Math.min(n * 0.28, rate * 0.035))
    let level = amp,
      factor = Math.exp(-decay / Math.max(1, n))
    for (let j = 0; j < n; j++) {
      const pos = (j / n) * (hz.length - 1),
        k = pos | 0
      phase += (hz[k] + (hz[k + 1] - hz[k]) * (pos - k)) / rate
      phase -= Math.floor(phase)
      let sample
      if (shape === 'pulse') sample = Math.tanh(4 * Math.sin(tau * phase)) * 0.78
      else if (shape === 'triangle') sample = 1 - 4 * Math.abs(phase - 0.5)
      else if (shape === 'reed')
        sample =
          0.65 * Math.sin(tau * phase) + 0.24 * Math.sin(tau * phase * 2) + 0.11 * Math.sin(tau * phase * 3)
      else sample = Math.sin(tau * phase)
      a[base + j] += sample * level * Math.min(1, j / fade, (n - j) / tail)
      level *= factor
    }
  }
  // Band-pass resonator. Normalisation compensates for the bandwidth difference
  // between a low rumble and a sharp, metallic shaker.
  const air = (offset, len, freq, q, amp, decay = 3, attack = 0.001, pulse = 0) => {
    const w = (tau * freq) / rate,
      alpha = Math.sin(w) / (2 * q)
    const b = alpha / (1 + alpha),
      c = (2 * Math.cos(w)) / (1 + alpha),
      d = (1 - alpha) / (1 + alpha)
    const base = Math.round(offset * rate),
      n = Math.min(a.length - base, Math.ceil(len * rate))
    const fade = Math.max(1, Math.min(attack * rate, n * 0.9)),
      tail = Math.max(1, Math.min(n * 0.28, rate * 0.05))
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0,
      level = amp / Math.sqrt(b),
      factor = Math.exp(-decay / Math.max(n, 1))
    for (let j = 0; j < n; j++) {
      const x = rand() * 2 - 1,
        y = b * (x - x2) + c * y1 - d * y2
      x2 = x1
      x1 = x
      y2 = y1
      y1 = y
      a[base + j] +=
        y *
        level *
        Math.min(1, j / fade, (n - j) / tail) *
        (pulse ? 0.73 + 0.27 * Math.cos((tau * pulse * j) / rate) : 1)
      level *= factor
    }
  }
  const tap = (o, hz, v, len = 0.18) => {
    air(o, 0.027, hz * 1.6, 2, v * 0.38, 5)
    osc(o, len, [hz * 1.085, hz, hz * 0.99], v, 6, 0.0006)
    osc(o, len * 0.47, hz * 2.48, v * 0.44, 5, 0.0005)
    osc(o, len * 0.21, hz * 3.6, v * 0.25, 6, 0.001)
  }
  const bell = (o, hz, v, len, partials = [1, 2.64, 4.08, 6.47]) => {
    air(o, 0.048, hz * 1.24, 1.6, v * 0.15, 5)
    partials.forEach((p, i) => {
      if (hz * p > 10500) return
      osc(o, len / (1 + 0.24 * i), hz * p, v / (1 + i * 0.84), 4.8, 0.0017)
      if (i < 2) osc(o, len * 0.91, hz * p + (1.9 + i * 1.4), (v * 0.26) / (1 + i), 4.6, 0.0026)
    })
  }
  const drops = (n, pitch, volume) => {
    reps(n, () => {
      const h = pitch * between(0.54, 1.69),
        o = between(0, seconds - 0.11),
        v = volume * between(0.25, 1)
      osc(o, between(0.025, 0.13), [h * 0.61, h, h * 1.16], v, 5)
      air(o, 0.021, h * 1.35, 1.2, v * 0.53, 5)
    })
  }
  if (id === 'nature') {
    switch (index) {
      case 0:
        air(0, 0.15, 7200, 0.83, 0.55, 5, 0.009)
        air(0.008, 0.11, 3600, 1.52, 0.38, 5)
        break
      case 1:
        air(0, 0.2, 2950, 1.5, 0.56, 4, 0.037)
        air(0.03, 0.19, 5300, 1.3, 0.39, 5, 0.013)
        reps(16, () => air(between(0.008, 0.1), 0.016, between(3800, 8400), 2, 0.11))
        break
      case 2:
        air(0, 0.14, 7600, 1.9, 0.39, 2.4, 0.065)
        air(0.126, 0.19, 5800, 0.6, 0.54, 5, 0.012)
        air(0.132, 0.1, 1470, 0.9, 0.23, 6)
        break
      case 3:
        reps(3, (i) => {
          air(0.11 * i, 0.17, 1900 + i * 1100, 0.81, i === 1 ? 0.64 : 0.41, 5, 0.011)
          air(0.11 * i, 0.15, 7100, 1.84, 0.27, 4, 0.022)
        })
        break
      case 4:
        air(0, 1.88, 4000, 0.79, 0.12, 1.3, 0.42)
        reps(510, () => {
          const o = between(0.005, 1.86)
          air(
            o,
            between(0.008, 0.061),
            between(850, 7600),
            between(1, 5),
            between(0.012, 0.17) * Math.sin((o * Math.PI) / 1.89),
            4.7,
            0.0004,
          )
        })
        break
      case 5:
        reps(47, () => {
          const o = 0.007 + rand() ** 2 * 0.4,
            h = between(1350, 2900)
          air(o, 0.033, h, 4, between(0.06, 0.23), 4, 0.0006)
          osc(o, 0.029, h * 1.24, 0.1, 6, 0.0004)
        })
        break
      case 6:
        reps(65, (i) => {
          const o = (i % 2) * 0.231 + rand() ** 1.6 * 0.254,
            h = between(680, 1540)
          tap(o, h, between(0.035, 0.25), 0.044)
        })
        air(0.004, 0.48, 2700, 2, 0.105, 1.6, 0.027, 4.1)
        break
      case 7:
        ;[538, 836, 659, 452, 713, 521, 840, 463, 653].forEach((h, i) =>
          tap(0.02 + i * 0.117 + rand() * 0.06, h, between(0.32, 0.79), between(0.39, 0.68)),
        )
        air(0, 1.2, 1100, 1, 0.052, 1.6, 0.19)
        break
      case 8:
        tap(0, 1331, 0.96, 0.22)
        break
      case 9:
        tap(0, 935, 0.91, 0.27)
        air(0, 0.089, 530, 1, 0.27, 5)
        break
      case 10:
        tap(0, 538, 1, 0.35)
        osc(0, 0.17, 770, 0.24, 6)
        break
      case 11:
        osc(0, 0.57, [272, 211, 207, 205, 202], 0.93, 6, 0.001)
        osc(0, 0.25, [387, 341, 329], 0.4, 5)
        air(0, 0.16, 720, 1.3, 0.48, 7)
        air(0, 0.04, 3600, 0.8, 0.17)
        break
      case 12:
        bell(0, 1270, 0.63, 1.75)
        bell(0.141, 1270, 0.37, 1.72)
        break
      case 13:
        bell(0, 516, 0.93, 3.07, [1, 2.72, 5.11, 8.1, 10.36])
        break
      case 14:
        bell(0, 248, 0.97, 3.74, [1, 2.59, 4.81, 7.75, 11.16])
        osc(0.02, 3.36, 247.1, 0.31, 3.4, 0.055)
        break
      case 15:
        air(0, seconds, 4930, 0.66, 0.24, 0, 0.042)
        air(0, seconds, 1410, 0.78, 0.11, 0, 0.028)
        reps(315, () => air(rand() * 3, 0.049, between(1400, 7100), 1.75, between(0.025, 0.25), 6, 0.0004))
        break
      case 16:
        air(0, seconds, 240, 0.63, 0.46, 0.38, 0.69, 0.29)
        air(0, seconds, 1260, 0.7, 0.31, 0.29, 1.37, 0.33)
        air(0.55, 3.36, 5150, 0.76, 0.23, 1.24, 1.55)
        break
      case 17:
        air(0, seconds, 880, 1.5, 0.134, 0, 0.035)
        air(0, seconds, 2890, 0.92, 0.13, 0, 0.03)
        drops(242, 1160, 0.22)
        break
      case 18:
        air(0, seconds, 360, 1.42, 0.36, 0.06, 0.47, 0.56)
        air(0, seconds, 1450, 1.35, 0.17, 0.01, 0.285, 0.39)
        air(0.1, 3.31, 718, 11, 0.098, 0.15, 0.72, 0.7)
        break
      case 19:
        air(0, 3.8, 77, 1.68, 0.67, 2.4, 0.17)
        air(0, 1.4, 215, 0.69, 0.47, 5, 0.026)
        air(0.07, 0.45, 1588, 0.61, 0.114, 6, 0.009)
        reps(13, (i) => air(i * 0.213, 0.78, between(59, 166), 1.14, 0.21, 4, 0.076))
        break
      case 20:
        air(0, seconds, 292, 0.72, 0.12, 0, 0.054)
        reps(52, () => {
          const o = rand() * 3.01
          air(o, 0.069, between(550, 4200), 1.4, between(0.07, 0.74), 7, 0.0003)
          osc(o, 0.059, [475, 90], rand() * 0.38, 6, 0.0005)
        })
        break
      case 21:
        air(0, seconds, 1270, 0.68, 0.035, 0, 0.03)
        ;[0, 0.17, 0.44, 1.26, 1.39, 2.41, 2.78, 2.92].forEach((o, i) => {
          const h = i % 2 ? 2010 : 1515
          osc(o, i % 2 ? 0.095 : 0.16, [h, h * 1.46, h * 1.24, h * 0.98], 0.38, 0.46, 0.017)
          osc(o, 0.1, [h * 2.2, h * 2.65, h * 2.42], 0.055, 0.74, 0.027)
        })
        break
      case 22:
        reps(6, (i) =>
          reps(5, (j) => {
            const o = 0.533 * i + 0.035 * j
            osc(o, 0.031, [3710, 3900, 3740], 0.325, 0.7, 0.005)
            osc(o, 0.031, 3923, 0.128, 0.9, 0.003)
          }),
        )
        air(0, seconds, 2500, 1.7, 0.077, 0, 0.05)
        break
      case 23:
        ;[0.01, 0.39, 1.64, 1.98, 2.43].forEach((o, i) => {
          const h = i % 2 ? 243 : 185
          reps(7, (j) => {
            osc(o + j * 0.039, 0.052, [h * 1.16, h * 0.97, h], 0.59, 1.6, 0.002, 'reed')
            air(o + j * 0.039, 0.04, h * 3, 4, 0.16, 2, 0.001)
          })
        })
        break
      case 24:
        ;[0.04, 0.94, 1.29, 2.79].forEach((offset, i) => {
          const h = [712, 635, 950, 575][i]
          reps(4, (j) => {
            const o = offset + j * 0.125,
              v = 0.84 * 0.45 ** j
            osc(o, 0.115, [h * 0.68, h * 1.32, h * 1.68, h * 1.77], v, 5, 0.0007)
            air(o, 0.052, h * 3.3, 0.72, v * 0.182, 4)
            osc(o, 0.31, h * 0.73, v * 0.126, 5)
          })
        })
        break
    }
  } else {
    switch (index) {
      case 0:
        reps(11, (i) => {
          osc(0.039 * i, 0.029, between(95, 1915), 0.54, 0.89, 0.001, 'pulse')
          air(0.039 * i, 0.019, 6500, 1, 0.15)
        })
        break
      case 1:
        air(0, 0.54, 3570, 0.68, 0.55, -0.07, 0.517)
        osc(0, 0.529, [170, 280, 500, 1140], 0.47, 0.04, 0.486, 'reed')
        tap(0.533, 883, 0.42, 0.073)
        break
      case 2:
        bell(0, 1428, 0.42, 1.27, [1, 2.13, 3.47])
        air(0, 1.29, 3850, 0.8, 0.11, 1, 0.17)
        osc(0.081, 1.04, [552, 604, 613, 599, 617, 595], 0.39, 1.24, 0.097)
        break
      case 3:
        air(0, 1.54, 2180, 0.72, 0.15, 1.72, 0.168)
        ;[0.02, 0.22, 0.69].forEach((o, i) => bell(o, [1134, 1350, 1243][i], 0.41, 0.82, [1, 2.33, 3.07]))
        break
      case 4:
        air(0, 1.48, 870, 1.2, 0.32, 1.4, 0.31, 0.89)
        osc(0.03, 1.48, [373, 430, 446, 450, 442, 443, 431, 385], 0.45, 1.67, 0.113, 'reed')
        tap(0, 1210, 0.55, 0.32)
        tap(0.129, 766, 0.42, 0.38)
        break
      case 5: {
        // Two synthetic syllables (mi / ku), with a nasal onset and a /k/ transient.
        osc(0, 0.089, [212, 239, 264], 0.35, 0.17, 0.016)
        osc(0, 0.08, [424, 478, 528], 0.12, 0.25, 0.017)
        const vowel = (o, len, fs, weights) =>
          weights.forEach((level, n) => {
            osc(
              o,
              len,
              fs.map((h) => h * (n + 1)),
              level,
              0.35,
              0.024,
            )
          })
        vowel(
          0.056,
          0.2,
          [256, 283, 289, 282, 269],
          [0.62, 0.26, 0.05, 0.031, 0.036, 0.034, 0.075, 0.187, 0.215, 0.16, 0.092, 0.043],
        )
        air(0.26, 0.04, 2800, 1.68, 0.31, 4, 0.001)
        air(0.266, 0.074, 1370, 1.1, 0.19, 3, 0.006)
        vowel(
          0.283,
          0.27,
          [283, 328, 319, 294, 245],
          [0.63, 0.37, 0.211, 0.076, 0.041, 0.037, 0.045, 0.066, 0.041],
        )
        break
      }
      case 6:
        ;[0, 0.21, 0.373].forEach((o, i) => {
          const h = i === 1 ? 120 : 215
          osc(o, 0.217, [h, h * 3.35, h * 1.24, h * 2.67, h * 0.48], 0.57, 0.7, 0.025, 'pulse')
          air(o, 0.172, 2040, 0.8, 0.23, 1.47, 0.025)
        })
        break
      case 7:
        osc(0, 0.43, [185, 338, 710, 1430, 1730], 0.55, 1.8, 0.014, 'triangle')
        break
      case 8:
        reps(2, (i) => {
          osc(i * 0.298, 0.201, 157, 0.53, 0.4, 0.003, 'pulse')
          osc(i * 0.298, 0.201, 168, 0.44, 0.47, 0.008, 'pulse')
        })
        break
      case 9:
        air(0, 0.255, 5120, 0.73, 0.54, 0.88, 0.071)
        osc(0, 0.25, [2470, 1460, 490, 177], 0.4, 2, 0.034)
        bell(0.138, 1827, 0.35, 0.64, [1, 1.73, 3.19])
        break
      case 10:
        reps(21, (i) => {
          osc(i * 0.028, 0.024, between(227, 960), 0.67, 0.5, 0.002, i % 2 ? 'pulse' : 'triangle')
        })
        break
      case 11:
        osc(0, 0.92, [189, 76, 64, 60, 57], 0.99, 5)
        air(0, 0.81, 389, 0.83, 0.61, 5)
        air(0, 0.412, 2470, 0.75, 0.11, 4)
        break
      case 12:
        reps(3, (i) =>
          osc(
            0,
            0.87,
            [67, 113, 248, 820, 442, 194, 75].map((h) => h * (1 + i * 0.032)),
            0.29,
            0.66,
            0.061,
            'reed',
          ),
        )
        air(0.024, 0.78, 2600, 1, 0.2, 0.76, 0.17)
        break
      case 13:
        reps(8, (i) => osc(i * 0.091, 0.088, [1420 - i * 73, 770 - i * 54], 0.58, 0.37, 0.006, 'triangle'))
        air(0, 0.785, 4100, 2, 0.12, 0.34, 0.027)
        break
      case 14:
        reps(7, (i) =>
          osc(i * 0.085, 0.263, 242 * [1, 1.25, 1.5, 2, 2.5, 3, 4][i], 0.62, 4, 0.004, 'triangle'),
        )
        break
      case 15:
        ;[954, 1590, 1272].forEach((h, i) => osc(i * 0.128, 0.44, [h * 0.77, h, h, h], 0.57, 4, 0.004))
        break
      case 16:
        // Short inquisitive vowel through three moving formants.
        reps(9, (i) => {
          const h = i + 1
          const weight = [0.64, 0.49, 0.27, 0.12, 0.103, 0.15, 0.11, 0.068, 0.036][i]
          osc(
            0,
            0.352,
            [213, 228, 224, 283, 329, 349].map((f) => f * h),
            weight,
            0.58,
            0.027,
          )
        })
        air(0, 0.3, 1710, 2.8, 0.068, 0.6, 0.021)
        break
      case 17:
        reps(35, (i) => osc(i * 0.021, 0.018, rand() > 0.5 ? 2230 : 1190, 0.43, 0.38, 0.001, 'pulse'))
        break
      case 18:
        osc(0, 0.77, [146, 94, 91, 86], 1, 5, 0.001)
        osc(0, 0.5, [220, 179], 0.44, 5, 0.003)
        tap(0, 362, 0.51, 0.142)
        air(0, 0.132, 1750, 1, 0.39, 6)
        break
      case 19:
        osc(0, 0.675, [1570, 1430, 1040, 468, 107, 55], 0.67, 0.61, 0.014, 'triangle')
        air(0.54, 0.24, 219, 0.8, 0.34, 3)
        break
      case 20:
        ;[0, 0.031, 0.138, 0.16].forEach((o, i) => {
          tap(o, 1530 - i * 314, 0.56, 0.077)
          air(o, 0.047, 2600 + i * 890, 1, 0.51, 5, 0.0005)
        })
        air(0.132, 0.25, 1100, 2, 0.21, 4)
        break
      case 21:
        bell(0, 641, 0.68, 0.66, [1, 2.02, 3.7])
        bell(0.155, 962, 0.71, 1.04, [1, 2.01, 3.35])
        break
      case 22:
        reps(2, (i) => osc(i * 0.16, 0.094, 987, 0.47, 0.18, 0.003))
        break
      case 23:
        osc(0.005, 0.64, [373, 1160, 383, 1160, 369], 0.47, 0.59, 0.013, 'reed')
        break
      case 24:
        reps(4, (i) => {
          osc(i * 0.179, 0.149, 728 + 52 * i, 0.48, 0.57, 0.01, 'triangle')
          osc(i * 0.179, 0.119, 1459 + 104 * i, 0.21, 0.69, 0.01)
        })
        break
    }
  }
  // Keep the synth's velocity-sensitive gain, but trim sustained electronic
  // signals so the beeps sit at a similar level to the percussive effects.
  let peak = 0.01,
    energy = 0
  for (let i = 0; i < a.length; i++) {
    peak = Math.max(peak, Math.abs(a[i]))
    energy += a[i] * a[i]
  }
  const gain = Math.min(1.1 / peak, 0.29 / Math.sqrt(energy / a.length))
  for (let i = 0; i < a.length; i++) a[i] *= gain
  return buffer
}
export function fxSound(id, index, { ctx, note, startSource }) {
  if (!Object.hasOwn(fxLabels, id) || !Number.isInteger(index) || index < 0 || index >= 25) return false
  if (!cache.has(ctx)) cache.set(ctx, new Map())
  const bank = cache.get(ctx),
    key = id + index
  if (!bank.has(key)) bank.set(key, render(ctx, id, index))
  const source = ctx.createBufferSource()
  const audio = (source.buffer = bank.get(key))
  const atmosphere = id === 'nature' && index >= 15
  source.loop = atmosphere
  note.hold = atmosphere ? 1.18 : Math.min(audio.duration, 0.97)
  note.release = atmosphere ? 0.22 : id === 'nature' && index >= 12 ? 0.32 : 0.061
  source.connect(note.gate)
  startSource(source, atmosphere ? 120 : audio.duration)
  return true
}
