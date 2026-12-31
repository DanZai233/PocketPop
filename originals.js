import { writeMidi } from 'midi-file'

// PocketPop miniatures. Each written cell lasts an eighth note. Parentheses
// divide a cell, a dash sustains the preceding note, and a dot is a rest.
// Lowercase = fourth octave, capitals = fifth. J is F sharp, H is G sharp,
// K is B flat and X is the last C on the pocket keyboard.
const pitch = {
  c: 60,
  d: 62,
  e: 64,
  f: 65,
  j: 66,
  g: 67,
  h: 68,
  a: 69,
  k: 70,
  b: 71,
  C: 72,
  D: 74,
  E: 76,
  F: 77,
  J: 78,
  G: 79,
  H: 80,
  A: 81,
  K: 82,
  B: 83,
  X: 84,
}
const scores = [
  {
    title: '课桌上的海',
    jp: '机の上の海',
    genre: '校园日常',
    level: '入门',
    bpm: 92,
    meter: [4, 4],
    voice: 'warm',
    programs: [4, 24],
    gate: 0.91,
    melody: `
      E---D-C- D--bG--- E--DC-a- C---.aC-
      F---E-D- E--CG--- D-C-b-a- b---.CD-
      E--GA--- G---E-D- F--EF-A- G---.EG-
      A--GF-E- D---C-a- b--DC-b- C-------
    `,
    harmony: 'C Gd Am Am F C Dm5 Gs Am Em F C F Dm5 Gs C',
    patterns: ['0--.2-1-', '0-1-2---', '0---1-2-', '0-2-1---'],
  },
  {
    title: '纸月邮差',
    jp: '紙の月の配達人',
    genre: '奇幻圆舞曲',
    level: '入门',
    bpm: 108,
    meter: [3, 4],
    voice: 'box',
    programs: [10, 46],
    gate: 0.87,
    melody: `
      A--EG- F-C-D- E--Ca- b-----
      C--EG- A-F-E- D--Cb- a---.E
      F--AG- E-DC-- D--GA- B---.G
      A--EG- F-DC-- b--DE- A-----
    `,
    harmony: 'Am Dm Am E5 C F Gs As F C G Em Am Dm E5 Am',
    patterns: ['0-pp..', '0-p-p-', '0-2-1-', '0-p-p.'],
  },
  {
    title: '铃狐夜市',
    jp: '鈴狐の夜市',
    genre: '和风祭典',
    level: '初级',
    bpm: 117,
    meter: [4, 4],
    voice: 'shamisen',
    programs: [106, 107],
    gate: 0.72,
    melody: `
      A-ACD-.E G-EDC--- D-DCa-C- E--DE-G-
      A-ACD-.E G-EGA--- E-DCa-g- a---.aCD
      E-G.E-DC D--Ga-C- D-EDG-E- G---.EGA
      X-AGE-.D G-EDC--- D-CEG-ED A-------
    `,
    harmony: 'Am C Dm5 Em Am C Em5 As C Dm5 Em G Am C Dm Am',
    patterns: ['0.2.0--2', '0-p.2.0.', '0..2p.2.', '0-02.2p.'],
  },
  {
    title: '玻璃鲸的梦',
    jp: 'ガラス鯨の夢',
    genre: '幻想配乐',
    level: '初级',
    bpm: 82,
    meter: [6, 8],
    voice: 'dream',
    programs: [46, 89],
    gate: 0.96,
    melody: `
      D--AF- E--.DC k-CF-- A--G-F
      D--FE- C--.ak C-DEG- A-----
      K--AF- G-FED- E--AG- F--.EA
      D--AC- k-CKA- E-FEDC D-----
    `,
    harmony: 'Dm C Bf F Dm Am C Am Bb Gm Am F Dm Bf C Dm',
    patterns: ['0-12-1', '0-2p--', '0121-2', '0-2-1-'],
  },
  {
    title: '汽水信号',
    jp: 'ソーダ信号',
    genre: '日系电音',
    level: '中级',
    bpm: 126,
    meter: [4, 4],
    voice: 'la',
    programs: [81, 5],
    gate: 0.83,
    melody: `
      E.GA-GE- D-.G-DCD E.CA-A.G F--E.DC-
      E.GA-BG- D-.GE-DC A.GE-C.D E---.EG-
      A-AC-EDC B-.GD.EG A-GA.CDE G--DE-G-
      F.EA-GFE D-.GA-BG E-GD.CbD C-------
    `,
    harmony: 'C Gs Am F C G F Em Am G F C F G Gs C',
    patterns: ['0.p.2.p.', '0..p.2p.', '0-p..p.2', '0.p.02p.'],
  },
  {
    title: '零点浮游',
    jp: '零時の浮遊',
    genre: '未来都市',
    level: '中级',
    bpm: 103,
    meter: [4, 4],
    voice: 'deep',
    programs: [88, 93],
    gate: 0.92,
    melody: `
      B-.JG--E J-D.B-A- G-.BAG-E J---.DJE
      B-.JG--E J-DA-.BJ E-GB-AGJ E---.bDE
      G-EB-.AJ A-.BJ-D- E-GB-DA- J---.EGA
      B-.JE--D G-EA-.GJ D-JB-ADJ E-------
    `,
    harmony: 'Em D C Bm Em D C Em5 C D Em Bm Em C D Em',
    patterns: ['0--.p--.', '0-2--1-.', '0-.p--2.', '0---.p-.'],
  },
  {
    title: '像素猫逃跑中',
    jp: 'ドット猫の逃走中',
    genre: '8bit 冒险',
    level: '进阶',
    bpm: 136,
    meter: [4, 4],
    voice: 'chip',
    programs: [80, 38],
    gate: 0.61,
    melody: `
      C.(ED)CG.E- D.(GE)Db.G- aCE.A(GE)D. F.EC-D-.
      C.(ED)CG.E- D.(GE)Db.A- GA(XA)GE.DC b..D(GE)D-.
      E.A(GA)C.EG F.C(DC)A.GE D.G(AG)b.DG E-.C(DE)G-.
      A.(GA)XF.A- G.E(DC)D.b- CG(EG)AD.(Cb)D C-------
    `,
    harmony: 'C G As F C G Am G Am F Gs C F Gs Gs C',
    patterns: ['0212.210', '0.210.21', '020.1212', '01.20.2.'],
  },
  {
    title: '流星末班车',
    jp: '流星の終電',
    genre: '动画片头曲风',
    level: '进阶',
    bpm: 148,
    meter: [4, 4],
    voice: 'distorted',
    programs: [29, 30],
    gate: 0.81,
    melody: `
      A-A(GE)G-.C D.EG-EDC E-C(DC)a.CE B--AG-E-
      A-A(GE)G-.C D.EG-XBA G-E(DC)D.bD E---.E(GA)B
      X-BAG.EA G-.EDCDE F-A(GA)X-AF E--.H-EB
      A-A(GE)G-.C D.EG-XBA G-E(DC)b-HE A-------
    `,
    harmony: 'Am F C Em Am F G E Am C F E Am F E5 Am',
    patterns: ['0-0p.20p', '0.2p0.p.', '0p.20-2p', '0-2.0pp.'],
  },
]

// Three-note voicings use close inversions to keep both parts on C4–C6.
// 0,1,2 select chord tones. A p plays the two upper voices as a pair.
const chords = {
  C: 'ceg',
  G: 'gbd',
  Am: 'ace',
  F: 'fac',
  Gs: 'gdg',
  As: 'ece',
  Dm5: 'dfd',
  Em5: 'ege',
  E5: 'ehe',
  Gd: 'gdb',
  Bf: 'fdk',
  Em: 'egb',
  Dm: 'dfa',
  E: 'ehb',
  Gm: 'gkd',
  Bb: 'kdf',
  D: 'dja',
  Bm: 'bdj',
}
const ppq = 480
const bytes = (s) => String.fromCharCode(...new TextEncoder().encode(s))
function track(piece, channel) {
  const [numerator, denominator] = piece.meter
  const cells = (8 * numerator) / denominator
  const barTicks = (cells * ppq) / 2
  const events = []
  const add = (at, type, data = {}) => events.push({ at, type, ...data })
  add(0, 'trackName', { text: bytes(channel ? '伴奏' : '主旋律') })
  if (!channel) {
    add(0, 'setTempo', { microsecondsPerBeat: Math.round(60000000 / piece.bpm) })
    add(0, 'timeSignature', {
      numerator,
      denominator,
      metronome: denominator === 8 ? 36 : 24,
      thirtyseconds: 8,
    })
  }
  add(0, 'programChange', { channel, programNumber: piece.programs[channel] })
  const bars = (channel ? piece.harmony : piece.melody).trim().split(/\s+/)
  bars.forEach((bar, i) => {
    const last = i === bars.length - 1
    const pattern = channel ? (last ? '0' + '-'.repeat(cells - 1) : piece.patterns[i % 4]) : bar
    const slots = pattern.match(/\([^)]+\)|./g)
    if (slots.length !== cells) throw new Error(piece.title + ' bar ' + (i + 1) + ' ' + pattern)
    const notes = []
    slots.forEach((slot, j) => {
      const chars = slot.startsWith('(') ? slot.slice(1, -1) : slot
      Array.from(chars).forEach((token, k) => {
        const width = ppq / 2 / chars.length
        if (token === '-') {
          if (notes.length) notes[notes.length - 1].duration += width
        } else if (token !== '.') {
          const keys = channel ? (token === 'p' ? chords[bar].slice(1) : chords[bar][Number(token)]) : token
          const accent = j === 0 ? 9 : j === cells / 2 ? 5 : k ? -7 : 0
          const dynamic = (i >= 8 ? 4 : 0) + (i % 4 === 3 ? -3 : 0)
          notes.push({
            keys,
            at: i * barTicks + (j * ppq) / 2 + k * width,
            duration: width,
            velocity: (channel ? 52 : 86) + accent + dynamic,
          })
        }
      })
    })
    for (const event of notes) {
      const { at, duration, keys, velocity } = event
      const end = at + Math.round(duration * (last ? 1 : channel ? 0.78 : piece.gate))
      for (const key of keys) {
        const noteNumber = pitch[key]
        if (!noteNumber) throw new Error('Invalid pitch ' + key)
        add(at, 'noteOn', { channel, noteNumber, velocity })
        add(end, 'noteOff', { channel, noteNumber, velocity: 0 })
      }
    }
  })
  add(bars.length * barTicks, 'endOfTrack')
  events.sort((a, b) => a.at - b.at)
  let prev = 0
  return events.map(({ at, ...e }) => {
    const deltaTime = at - prev
    prev = at
    return { ...e, deltaTime }
  })
}

export const originals = scores.map((s, i) => ({
  id: 'pop-' + (i + 1),
  title: s.title,
  composer: 'PocketPop 原创 · ' + s.genre,
  aliases: s.jp + ' 二次元 动漫 动画 日系 ' + s.level,
  level: s.level,
  bpm: s.bpm,
  voice: s.voice,
  duration: Math.ceil((((16 * s.meter[0] * 4) / s.meter[1]) * Math.round(60000000 / s.bpm)) / 1e6),
}))
export function originalMidi(item) {
  const piece = scores[originals.findIndex((p) => p.id === item.id)]
  if (!piece) throw new Error('未找到这首原创练习曲')
  return new Uint8Array(
    writeMidi({
      header: { format: 1, ticksPerBeat: ppq },
      tracks: [track(piece, 0), track(piece, 1)],
    }),
  ).buffer
}
