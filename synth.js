import { pendingNotes, warmPatch } from './sampler.js'
import { worldVoice } from './world.js'
import { classicVoice } from './classic.js'
import { fxSound } from './fx.js'
import { assemble, voicedPitches, say, speech, bankIndex } from './banks.js'
import { specialVoice } from './special.js'
export const voices = assemble(
  [
    ['piano', '钢琴', 'Piano'],
    ['electric', '电钢琴', 'Electric Piano'],
    ['box', '八音盒', 'Music Box'],
    ['marimba', '木琴', 'Marimba'],
    ['harp', '竖琴', 'Harp'],
    ['guzheng', '古筝', 'Guzheng'],
    ['guitar', '木吉他', 'Acoustic Guitar'],
    ['flute', '长笛', 'Flute'],
    ['strings', '弦乐', 'Strings'],
    ['organ', '管风琴', 'Pipe Organ'],
    ['pad', '暖音合成', 'Warm Pad'],
    ['chip', '像素方波', 'Chiptune'],
  ].map(([id, name, english]) => ({ id, name, english })),
)

// Relative amplitudes of harmonic partials. The browser band-limits each wave.
const spectra = {
  body: [1, 0.37, 0.115, 0.065, 0.022],
  felt: [0, 0.13, 0.24, 0.16, 0.18, 0.09, 0.045, 0.08, 0.035, 0.02, 0.026, 0.009],
  tine: [0, 0.05, 0.25, 0.03, 0.08, 0, 0.025],
  nylon: [1, 0.34, 0.26, 0.075, 0.03, 0.055, 0.031],
  bridge: [0, 0, 0.34, 0.22, 0.055, 0.14, 0.077, 0.02, 0.05, 0.017, 0.028],
  zither: [1, 0.56, 0.225, 0.042, 0.089, 0.095, 0.036, 0.032],
  pipe: [1, 0.13, 0.055, 0.03, 0.008],
  bowed: Array.from({ length: 20 }, (_, i) => (i === 1 ? 0.68 : 1 / (i + 1) ** 1.13)),
  reed: [1, 0.25, 0.32, 0.12, 0.14, 0.072, 0.06, 0.038, 0.025, 0.013],
  flute: [1, 0.15, 0.072, 0.023, 0.014, 0.006],
  soft: [1, 0.14, 0.066, 0.031],
}

const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
// Leave headroom after the compressor's automatic make-up gain.
const outputGain = (volume) => 0.86 * volume ** 1.35

export class Synth {
  constructor() {
    this.chords = new Map()
    this.pending = new Map()
    this.held = new Map()
    this.active = new Set()
    this.volume = 0.8
    this.voice = voices[0].id
    this.sustain = false
    this.context = null
  }

  // Opening the output device can be slow on a cold browser. Do this while
  // idle, without starting a source. iOS can still require a gesture to resume.
  primeOutput() {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio || this.context || this.prepared) return
    try {
      this.prepared = new Audio({ latencyHint: 'interactive' })
      if (this.prepared.state === 'running') this.prepared.suspend().catch(() => {})
    } catch {
      // Some browsers require the constructor itself to run in the gesture.
    }
  }

  unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    const waking = !!this.prepared
    if (!this.context || this.context.state === 'closed') {
      this.held.clear()
      this.active.clear()
      const ctx = this.prepared && this.prepared.state !== 'closed'
        ? this.prepared
        : new Audio({ latencyHint: 'interactive' })
      this.prepared = null
      this.context = ctx
      this.waves = {}
      this.bus = ctx.createGain()
      this.master = ctx.createGain()
      this.master.gain.value = outputGain(this.volume)
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -12
      limiter.knee.value = 6
      limiter.ratio.value = 10
      limiter.attack.value = 0.002
      limiter.release.value = 0.16
      this.bus.connect(limiter)
      limiter.connect(this.master)
      const headroom = ctx.createGain(),
        protection = ctx.createWaveShaper()
      headroom.gain.value = 0.5
      protection.curve = Float32Array.from({ length: 2049 }, (_, i) => {
        const x = i / 512 - 2
        return Math.abs(x) <= 0.8 ? x : Math.sign(x) * (0.8 + 0.19 * Math.tanh((Math.abs(x) - 0.8) / 0.19))
      })
      this.master.connect(headroom).connect(protection).connect(ctx.destination)
      warmPatch(ctx, this.voice)

      // A short, diffuse stereo room plus a small buffer of hammer / breath noise.
      const rate = ctx.sampleRate
      this.noise = ctx.createBuffer(1, Math.ceil(rate * 0.16), rate)
      const noise = this.noise.getChannelData(0)
      for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1
      const room = ctx.createConvolver()
      const ir = ctx.createBuffer(2, Math.ceil(rate * 0.9), rate)
      for (let side = 0; side < 2; side++) {
        const data = ir.getChannelData(side)
        let last = 0
        for (let i = Math.round(rate * 0.014); i < data.length; i++) {
          last = 0.63 * last + 0.37 * (Math.random() * 2 - 1)
          data[i] = last * (1 - i / data.length) ** 4
        }
      }
      room.buffer = ir
      const send = ctx.createGain()
      send.gain.value = 0.108
      this.bus.connect(send)
      send.connect(room)
      room.connect(limiter)

      // Start an immediate silent source in the activating gesture on mobile.
      const init = ctx.createBufferSource()
      init.buffer = ctx.createBuffer(1, 1, rate)
      init.connect(ctx.destination)
      init.start()
    }
    if (waking || this.context.state !== 'running') return this.context.resume().catch(() => {})
  }

  setVolume(v) {
    if (!Number.isFinite(v)) return
    this.volume = clamp(v, 0, 1)
    if (this.context)
      this.master.gain.setTargetAtTime(outputGain(this.volume), this.context.currentTime, 0.009)
  }

  setVoice(id) {
    if (voices.some((v) => v.id === id)) {
      this.voice = id
      warmPatch(this.context, id)
    }
  }

  setSustain(on) {
    this.sustain = Boolean(on)
    if (!this.sustain) {
      for (const note of this.active) {
        if (note.pedalled) this.release(note)
      }
    }
  }

  // A separate gate avoids cancelling a scheduled attack or decay on quick taps.
  release(note, fast = false) {
    if (!note || (note.released && !fast)) return
    note.pedalled = false
    note.released = true
    const now = this.context.currentTime
    const t = fast ? now : Math.max(now, note.start + note.hold)
    const tau = fast ? 0.006 : note.release
    note.gate.gain.setTargetAtTime(0, t, tau)
    const stop = t + 7 * tau
    for (const source of note.sources) {
      if (source.end > stop) {
        source.end = stop
        source.node.stop(stop)
      }
    }
    if (this.held.get(note.key) === note) this.held.delete(note.key)
    if (fast) this.active.delete(note)
  }

  noteOff(key, ignoreSustain = false) {
    const waiting = this.pending.get(key)
    if (waiting) {
      waiting.released = true
      waiting.ignoreSustain = ignoreSustain
    }
    if (this.chords.has(key)) {
      for (const k of this.chords.get(key)) this.noteOff(k, ignoreSustain)
      this.chords.delete(key)
    }
    const note = this.held.get(key)
    if (!note) return
    this.held.delete(key)
    if (this.sustain && !ignoreSustain) note.pedalled = true
    else this.release(note)
  }

  stopAll() {
    this.pending.clear()
    this.chords.clear()
    if (this.talking) {
      window.speechSynthesis?.cancel()
      this.talking = false
    }
    for (const note of this.active) this.release(note, true)
    this.held.clear()
  }

  noteOn(key, midi, velocity = 0.8, index = midi % 12, id = this.voice) {
    if (speech[id]) {
      this.talking = true
      say(id, index, this.volume, this.notify)
      return
    }
    this.pending.delete(key)
    if (velocity <= 0) return this.noteOff(key)
    if (!this.context) this.unlock()
    const group = voicedPitches(id, midi, index)
    const voice = id.replace('triad-', '')
    const strength = velocity * (group.length > 1 ? 0.65 : 1)
    const pending = pendingNotes(this.context, voice, group, strength)
    if (pending) {
      const wait = { start: performance.now() }
      this.pending.set(key, wait)
      pending.then(() => {
        if (this.pending.get(key) !== wait) return
        this.pending.delete(key)
        if (wait.released && performance.now() - wait.start > 140) return
        this.startGroup(key, group, strength, index, voice)
        if (wait.released) this.noteOff(key, wait.ignoreSustain)
      })
      return
    }
    this.startGroup(key, group, strength, index, voice)
  }
  startGroup(key, group, strength, index, voice) {
    if (this.chords.has(key)) this.noteOff(key)
    if (group.length > 1)
      this.chords.set(
        key,
        group.slice(1).map((_, i) => key + '#' + (i + 1)),
      )
    group.forEach((pitch, i) =>
      this.spawn(
        i === 0 ? key : key + '#' + i,
        pitch,
        strength,
        index,
        voice,
      ),
    )
  }
  spawn(key, midi, velocity, index, voice) {
    if (!Number.isFinite(midi) || !Number.isFinite(velocity)) return
    if (velocity <= 0) return this.noteOff(key)
    if (this.context?.state !== 'running') this.unlock()
    const ctx = this.context
    if (!ctx) return
    this.release(this.held.get(key), true)
    if (this.active.size >= 24) {
      const all = [...this.active]
      this.release(all.find((n) => n.released) || all.find((n) => n.pedalled) || all[0], true)
    }

    const t = ctx.currentTime
    const v = clamp(velocity, 0.01, 1)
    const f = 440 * 2 ** ((clamp(midi, 0, 127) - 69) / 12)
    const length = clamp((320 / f) ** 0.52, 0.32, 1.7)
    const attackColor = 0.22 + v * 0.9
    const gate = ctx.createGain()
    const note = { key, start: t, gate, sources: [], hold: 0.052, release: 0.052 }
    gate.gain.value = 0.175 * v ** 0.74 * clamp((380 / f) ** 0.12, 0.69, 1.25)
    if (voice === 'la') gate.gain.value *= 0.58
    gate.connect(this.bus)
    this.held.set(key, note)
    this.active.add(note)

    let longest
    const startSource = (node, duration, offset = 0) => {
      const end = t + duration
      const source = { node, end }
      note.sources.push(source)
      if (!longest || end > longest.end) longest = source
      if (offset) node.start(t, offset)
      else node.start(t)
      node.stop(end)
    }
    const envelope = (node, strength, fadeIn, decay, duration) => {
      const amp = ctx.createGain()
      amp.gain.setValueAtTime(0, t)
      amp.gain.linearRampToValueAtTime(strength, t + fadeIn)
      if (decay) amp.gain.setTargetAtTime(0, t + fadeIn, decay)
      amp.gain.setTargetAtTime(
        0,
        t + duration - Math.min(duration * 0.15, 0.12),
        Math.min(0.013, duration * 0.016),
      )
      node.connect(amp)
      amp.connect(gate)
    }
    // Independent partial envelopes let high frequencies die away first.
    const tone = (ratio, strength, fadeIn, decay, shape = 'sine', bend = 0, vibrato = 0) => {
      const hz = f * ratio
      if (hz >= ctx.sampleRate * 0.49) return
      const osc = ctx.createOscillator()
      const duration = decay ? clamp(fadeIn + decay * 7, 0.06, 14) : 120
      osc.frequency.value = hz
      if (spectra[shape]) {
        if (!this.waves[shape]) {
          const imag = Float32Array.of(0, ...spectra[shape])
          this.waves[shape] = ctx.createPeriodicWave(new Float32Array(imag.length), imag, {
            disableNormalization: true,
          })
        }
        osc.setPeriodicWave(this.waves[shape])
      } else osc.type = shape
      if (bend) {
        osc.detune.setValueAtTime(bend, t)
        osc.detune.setTargetAtTime(0, t, 0.029)
      }
      if (vibrato) {
        const lfo = ctx.createOscillator()
        const depth = ctx.createGain()
        lfo.frequency.value = 4.8 + Math.random() * 0.5
        depth.gain.setValueAtTime(0, t)
        depth.gain.setTargetAtTime(vibrato, t + 0.15, 0.12)
        lfo.connect(depth)
        depth.connect(osc.detune)
        startSource(lfo, duration)
      }
      envelope(osc, strength, fadeIn, decay, duration)
      startSource(osc, duration)
    }
    const noiseBurst = (hz, strength, decay) => {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 0.84
      filter.frequency.value = Math.min(ctx.sampleRate * 0.45, hz)
      noise.connect(filter)
      envelope(filter, strength * attackColor, 0.0012, decay, 0.155)
      startSource(noise, 0.155)
    }

    const tools = {
      ctx,
      t,
      f,
      v,
      length,
      note,
      tone,
      noiseBurst,
      envelope,
      startSource,
      noise: this.noise,
      index,
      midi,
    }
    const fallback = { limited: 'piano', warm: 'electric', lonely: 'box', dream: 'harp', nylon: 'guitar' }
    if (
      !specialVoice(voice, tools) &&
      !worldVoice(voice, tools) &&
      !classicVoice(voice, tools) &&
      !fxSound(voice, bankIndex(index), tools)
    )
      switch (fallback[voice] || voice) {
        case 'piano': {
          // Slightly detuned strings plus a stretched, short hammer transient.
          const detune = 0.00064 + 0.00033 * length
          tone(1, 0.63, 0.0037, 1.68 * length, 'body', 2)
          tone(1 + detune, 0.35, 0.005, 1.23 * length, 'body', 3)
          tone(2.0008 - detune, 0.23, 0.004, 0.63 * length, 'soft')
          tone(1.0021, attackColor * 0.78, 0.0019, 0.17 * length, 'felt', 4)
          tone(3.004, 0.095 * attackColor, 0.0044, 0.5 * length)
          noiseBurst(650 + f * 2.1, 0.32, 0.012)
          note.release = 0.053 * length
          break
        }
        case 'electric':
          tone(1, 1.09, 0.004, 1.54 * length, 'soft', 3)
          tone(1.002, attackColor * 1.3, 0.002, 0.34 * length, 'tine', 7)
          tone(7.017, 0.15 * v, 0.002, 0.062 * length)
          note.release = 0.098
          break
        case 'box':
          tone(1, 0.95, 0.0013, 0.86 * length)
          tone(2.007, 0.29, 0.0018, 0.54 * length)
          tone(5.39, 0.17 * attackColor, 0.0012, 0.12 * length)
          tone(9.14, 0.079, 0.0012, 0.068 * length)
          noiseBurst(4900, 0.22, 0.005)
          note.release = 0.26
          break
        case 'marimba':
          tone(1, 1.22, 0.0018, 0.31 * length, 'sine', 16)
          tone(4.012, 0.38, 0.0016, 0.063 * length)
          tone(9.93, 0.13, 0.001, 0.028)
          noiseBurst(1350, 0.53, 0.009)
          note.release = 0.096
          break
        case 'harp':
          tone(1, 1.08, 0.004, 1.22 * length, 'soft', 6)
          tone(2.0009, 0.29, 0.003, 0.37 * length, 'soft')
          tone(3.005, 0.17, 0.002, 0.224 * length)
          noiseBurst(2600, 0.16, 0.01)
          note.release = 0.29
          break
        case 'guitar':
          tone(1, 0.9, 0.003, 0.87 * length, 'nylon', 11)
          tone(1.001, 0.7 * attackColor, 0.002, 0.17 * length, 'bridge', 17)
          tone(2.002, 0.21, 0.003, 0.52 * length)
          noiseBurst(1020, 0.62, 0.016)
          note.release = 0.068
          break
        case 'flute':
          tone(1, 0.83, 0.074, 0, 'flute', -22, 9)
          noiseBurst(2600, 0.12, 0.072)
          note.hold = 0.087
          note.release = 0.059
          break
        case 'strings':
          tone(0.997, 0.42, 0.089, 0, 'bowed', -7, 8)
          tone(1.004, 0.39, 0.116, 0, 'bowed', 3, 7)
          tone(1, 0.34, 0.072, 0, 'reed', -9)
          note.hold = 0.11
          note.release = 0.14
          break
        case 'organ':
          tone(1, 0.63, 0.013, 0, 'pipe')
          tone(2, 0.31, 0.017, 0, 'pipe')
          tone(3, 0.19, 0.021, 0)
          tone(0.5, 0.24, 0.026, 0)
          note.release = 0.044
          break
        case 'pad':
          tone(0.996, 0.48, 0.14, 0, 'soft', -9)
          tone(1.003, 0.47, 0.17, 0, 'soft', 11)
          tone(0.5, 0.34, 0.145, 0, 'soft')
          tone(2.004, 0.11, 0.2, 0)
          note.hold = 0.17
          note.release = 0.27
          break
        case 'chip':
          tone(1, 0.47, 0.002, 0, 'square')
          tone(0.5, 0.24, 0.002, 0, 'triangle')
          note.release = 0.01
          break
      }
    if (!longest) tone(1, 0.6, 0.004, 0.52)
    longest.node.onended = () => {
      this.active.delete(note)
      if (this.held.get(key) === note) this.held.delete(key)
      gate.disconnect()
    }
  }

  tick(accent = false) {
    if (this.context?.state !== 'running') this.unlock()
    const ctx = this.context
    if (!ctx) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.frequency.value = accent ? 1470 : 980
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(accent ? 0.168 : 0.12, t + 0.001)
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.061)
    osc.connect(env)
    env.connect(this.bus)
    osc.start(t)
    osc.stop(t + 0.064)
  }
}
