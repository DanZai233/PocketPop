import { scoreEvents, startBacking } from './backing.js'
import { followingCue, leadIn, spacing, timedCue, rescale, allowance, verdict } from './rhythm.js'
import { preparePatch } from './special'
import { useEffect, useRef, useState, useMemo } from 'react'
import { themes, keymap, naturals, fit, clamp } from './keys'
import { Synth, voices } from './synth'
import { legacy, padLabel, voicedPitches } from './banks'
import { bestOctave, parse, prepare, recordMidi, shelf, drill } from './music'
const synth = new Synth()
const empty = () => []
function readPref(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem('pocketpop-' + name)) ?? fallback
  } catch {
    return fallback
  }
}
function pref(name, value, check = () => true) {
  const [v, set] = useState(() => {
    const n = readPref(name, value)
    return check(n) ? n : value
  })
  useEffect(() => {
    try {
      localStorage.setItem('pocketpop-' + name, JSON.stringify(v))
    } catch {}
  }, [v])
  return [v, set]
}
function useMidi(active, notify) {
  const [access, setAccess] = useState(null),
    [status, setStatus] = useState(''),
    [inputs, setInputs] = useState([]),
    [outputs, setOutputs] = useState([]),
    [input, setInput] = useState(''),
    [output, setOutput] = useState('')
  const supported = !!navigator.requestMIDIAccess && window.isSecureContext
  async function connect() {
    if (!supported) return
    synth.unlock()
    setStatus('请在浏览器中允许 MIDI 访问…')
    try {
      const midi = await navigator.requestMIDIAccess({ sysex: false })
      setAccess(midi)
      setStatus('')
      const first = Array.from(midi.inputs.values()).find((p) => p.state === 'connected')
      if (first) setInput(first.id)
    } catch {
      setStatus('未取得 MIDI 权限。请在独立浏览器窗口打开网页，并在网站设置里允许 MIDI。')
    }
  }
  useEffect(() => {
    if (!access) return
    const update = () => {
      const available = (ports) => Array.from(ports.values()).filter((p) => p.state === 'connected')
      const ins = available(access.inputs),
        outs = available(access.outputs)
      setInputs(ins)
      setOutputs(outs)
      setInput((id) => (ins.some((p) => p.id === id) ? id : ''))
      setOutput((id) => (outs.some((p) => p.id === id) ? id : ''))
    }
    update()
    access.onstatechange = update
    return () => {
      access.onstatechange = null
    }
  }, [access])
  useEffect(() => {
    const device = access?.inputs.get(input)
    if (!device) return
    device.onmidimessage = ({ data }) => {
      const [status, n, v] = data,
        op = status >> 4,
        k = 'in' + (status & 15) + ':' + n
      if (op === 9 && v > 0) active.current.press(k, n, v / 127, true)
      if (op === 8 || (op === 9 && !v)) active.current.release(k)
      if (op === 11 && n === 64) active.current.setSustain(v > 63)
      if (op === 11 && (n === 120 || n === 123)) active.current.stop()
    }
    return () => {
      device.onmidimessage = null
      active.current.stop()
    }
  }, [input, access])
  const out = access?.outputs.get(output)
  useEffect(
    () => () => {
      if (out) {
        try {
          out.send([176, 64, 0])
          out.send([176, 123, 0])
        } catch {}
      }
    },
    [out],
  )
  function send(data) {
    if (out)
      try {
        out.send(data)
      } catch {
        setOutput('')
        notify('MIDI 输出已断开')
      }
  }
  const disconnect = () => {
    setInput('')
    setOutput('')
    setAccess(null)
    setStatus('')
    setInputs([])
    setOutputs([])
  }
  return {
    inputs,
    outputs,
    input,
    setInput,
    output,
    setOutput,
    status,
    supported,
    connect,
    access,
    send,
    disconnect,
  }
}
const time = () => performance.now() / 1000
function asScore(info) {
  const src = parse(info.buffer)
  const all = src.tracks.flatMap((t) => t.notes)
  const duration = Math.ceil(
    all.reduce((end, n) => Math.max(end, n.t + n.d), 0) - all.reduce((t, n) => Math.min(t, n.t), Infinity),
  )
  const data = { date: Date.now(), ...info, duration }
  return { info: data, song: { ...data, ...src } }
}
export function useStudio() {
  const [skin, setSkin] = pref('skin', 'mint', (v) => Object.hasOwn(themes, v))
  const [labels, setLabels] = pref('labels', 'names', (v) => ['names', 'numbers', 'keys'].includes(v))
  const [volume, setVolume] = pref('volume', 76, (v) => v >= 0 && v <= 100)
  const initial = legacy[readPref('voice', 0)] || 'piano'
  const [voice, voiceChange] = pref(
    'patch-v2',
    voices.findIndex((v) => v.id === initial),
    (i) => !!voices[i],
  )
  const [octave, setOctave] = useState(0),
    [transpose, setTranspose] = useState(0)
  const [sustain, setSustain] = useState(false),
    [bpm, setBpm] = pref('bpm', 100),
    [metro, setMetro] = useState(false),
    [beat, setBeat] = useState(-1),
    [meter, setMeter] = useState(4)
  const [panel, togglePanel] = useState(''),
    [message, text] = useState(''),
    [saved, setSaved] = useState(empty)
  const [practice, showPractice] = useState(false),
    [song, choose] = useState(drill),
    [track, chooseTrack] = useState(0),
    [melody, single] = useState(true)
  const [step, setStep] = useState(0),
    [done, mark] = useState(empty),
    [miss, flash] = useState(null),
    [held, highlight] = useState(empty)
  const [playing, play] = useState(false),
    [speed, setSpeed] = useState(1),
    [loop, setLoop] = useState(false),
    [recording, rec] = useState(false),
    [elapsed, setElapsed] = useState(0)
  const state = useRef({}),
    notes = useRef(new Map()),
    recorder = useRef(null),
    cursor = useRef(0),
    hits = useRef([]),
    notifyTimer = useRef(),
    missTimer = useRef(),
    timer = useRef(null)
  const groups = useMemo(() => prepare(song, track, melody), [song, track, melody])
  const root = 60 + 12 * octave + transpose
  function notify(msg) {
    text(msg)
    clearTimeout(notifyTimer.current)
    notifyTimer.current = setTimeout(() => text(''), 2600)
  }
  synth.notify = notify
  const midi = useMidi(state, notify)
  useEffect(() => {
    if (hits.current.length) {
      hits.current = []
      mark([])
    }
    updateHeld()
  }, [root])
  const keysAt = (idx) => [...new Set(groups[idx]?.notes.map((n) => fit(n.midi, root)) || [])]
  const now = practice ? keysAt(step).filter((i) => !done.includes(i)) : []
  const updateHeld = () => highlight([...notes.current.values()].map(({ n }) => fit(n, root)))
  function go(index) {
    cursor.current = index
    hits.current = []
    mark([])
    setStep(index)
    flash(null)
  }
  // The ring and sound clocks use the same score deadlines. Only a note
  // boundary, a speed change or a tap requires a React update.
  const accompaniment = useRef(null),
    pendingHit = useRef(null)
  const score = useMemo(() => scoreEvents(song, track, groups), [song, track, groups])
  const schedule = useRef(null),
    tickRef = useRef(),
    feedbackRef = useRef()
  const [cue, renderCue] = useState(null),
    [landed, land] = useState(false)
  const tally = useRef(null),
    [report, reportScore] = useState(null)
  const [feedback, announce] = useState('')
  const inChallenge = !!report?.active
  const followingIndex = inChallenge && loop && step === groups.length - 1 ? 0 : step + 1
  const next = practice ? keysAt(followingIndex) : []
  const nextCue = useMemo(() => {
    if (cue?.mode !== 'challenge' || followingIndex >= groups.length) return null
    return followingCue(cue, followingIndex, spacing(groups, cue.index, song.bpm) / speed)
  }, [cue, followingIndex, groups, song.bpm, speed])
  function hint(word) {
    clearTimeout(feedbackRef.current)
    announce(word)
    if (word) feedbackRef.current = setTimeout(() => announce(''), 520)
  }
  function arm(c) {
    clearTimeout(tickRef.current)
    schedule.current = c
    renderCue(c)
    land(!!c && c.to <= time())
    if (!c) return
    const check = () => {
      if (c !== schedule.current) return
      const remaining = c.to - time()
      if (remaining > 0.002) {
        tickRef.current = setTimeout(check, Math.ceil(remaining * 1000))
        return
      }
      land(true)
      if (c.mode === 'challenge') {
        if (pendingHit.current) {
          state.current.nextGroup(c, pendingHit.current)
          return
        }
        const grace = state.current.lateWindow(c)
        const wait = c.to + grace - time()
        if (wait > 0) {
          tickRef.current = setTimeout(check, Math.ceil(wait * 1000))
        } else state.current.skip(c)
      }
    }
    if (c.mode !== 'demo') tickRef.current = setTimeout(check, Math.max(0, (c.to - time()) * 1000))
  }
  function firstCue(index, bpm, rate) {
    const at = time()
    arm(timedCue(index, 'wait', at, at + leadIn(bpm) / rate))
  }
  function lateWindow(c) {
    return allowance(c, spacing(groups, c.index, song.bpm) / speed)
  }
  function clearClock() {
    accompaniment.current?.stop()
    accompaniment.current = null
    pendingHit.current = null
    arm(null)
    hint('')
    tally.current = null
    reportScore(null)
  }
  function beginChallenge(start = cursor.current) {
    if (start >= groups.length) start = 0
    stop()
    synth.unlock()
    setMetro(false)
    go(start)
    const at = time()
    const stats = { hits: 0, total: 0, perfect: 0, streak: 0, best: 0, round: 0, active: true }
    tally.current = stats
    reportScore(stats)
    const deadline = at + leadIn(song.bpm) / speed
    accompaniment.current = startBacking({
      score,
      start: groups[start].t,
      deadline,
      speed,
      clock: time,
      // The visual scheduler may already have committed to a new round
      // when the user disables repeat in the tail of the previous one.
      loop: (round) => !!tally.current?.active && (state.current.loop || tally.current.round > round),
      on: (key, { note, lead }) => {
        const index = fit(note.midi, state.current.root)
        const patch = lead ? synth.voice : synth.voice.replace('triad-', '')
        synth.noteOn(key, note.midi, note.v * (lead ? 1 : 0.52), index, patch)
      },
      off: (key) => synth.noteOff(key, true),
    })
    arm({ ...timedCue(start, 'challenge', at, deadline), serial: 0 })
  }
  function toggleChallenge() {
    if (tally.current?.active) {
      stop()
      go(cursor.current)
    } else beginChallenge()
  }
  function nextGroup(c, word, pressedAt) {
    pendingHit.current = null
    const index = cursor.current
    const timed = c?.mode === 'challenge'
    const target = timed ? c.to : pressedAt
    const duration = spacing(groups, index, song.bpm) / speed
    let nextIndex = index + 1
    if (nextIndex === groups.length && loop) nextIndex = 0
    if (timed) {
      const hit = word !== '漏拍',
        old = tally.current
      const streak = hit ? old.streak + 1 : 0
      const updated = {
        hits: old.hits + Number(hit),
        total: old.total + 1,
        perfect: old.perfect + Number(word === '精准'),
        streak,
        best: Math.max(streak, old.best),
        round: old.round + Number(nextIndex === 0),
        active: nextIndex < groups.length,
      }
      tally.current = updated
      reportScore(updated)
      hint(word)
    }
    go(nextIndex)
    if (nextIndex >= groups.length) arm(null)
    else
      arm(
        timed ? followingCue(c, nextIndex, duration) : timedCue(nextIndex, 'wait', target, target + duration),
      )
  }
  function skip(c) {
    if (schedule.current === c && cursor.current === c.index) nextGroup(c, '漏拍')
  }
  function changeSpeed(rate) {
    if (rate === speed) return
    const current = schedule.current
    const now = time()
    accompaniment.current?.change(rate, now)
    if (current) arm(rescale(current, now, speed, rate))
    setSpeed(rate)
  }
  useEffect(
    () => () => {
      clearTimeout(tickRef.current)
      clearTimeout(feedbackRef.current)
      accompaniment.current?.stop()
    },
    [],
  )
  function judge(n, pressedAt) {
    const ix = cursor.current,
      i = fit(n, root)
    if (ix >= groups.length || pendingHit.current) return
    const c = schedule.current
    const offset = c ? pressedAt - c.to : 0
    const grade = c?.mode === 'challenge' ? verdict(offset, lateWindow(c)) : null
    if (grade === '漏拍') {
      skip(c)
      return
    }
    const required = keysAt(ix)
    if (!required.includes(i)) {
      flash(i)
      clearTimeout(missTimer.current)
      missTimer.current = setTimeout(() => flash(null), 350)
      return
    }
    if (hits.current.includes(i)) return
    if (grade === '太早') {
      hint('太早')
      return
    }
    hits.current = [...hits.current, i]
    if (hits.current.length === required.length) {
      // Let the last fraction of an early hit play out. The preview ring
      // continues without jumping, and the following beat stays on time.
      if (grade && offset < -0.002) pendingHit.current = grade
      else nextGroup(c, grade, pressedAt)
    } else mark(hits.current)
  }
  function release(k) {
    const note = notes.current.get(k)
    if (!note) return
    if (note.rec) note.rec.d = Math.max(0.055, time() - note.rec.t)
    synth.noteOff(k)
    notes.current.delete(k)
    if (note.send)
      for (const p of note.pitches)
        if (![...notes.current.values()].some((x) => x.send && x.pitches.includes(p))) midi.send([128, p, 0])
    updateHeld()
  }
  function press(k, n, v = 0.78, external = false, auto = false) {
    const pressedAt = time()
    synth.unlock()
    if (notes.current.has(k)) release(k)
    // The guide already plays the song in rhythm mode. Inputs animate the
    // pads and are graded, without doubling notes or playing them early.
    if (tally.current?.active && !auto) {
      notes.current.set(k, { n, send: false })
      updateHeld()
      judge(n, pressedAt)
      return
    }
    const index = fit(n, root),
      patch = synth.voice
    synth.noteOn(k, n, v, index)
    const note = { n, send: !external && !!midi.output, pitches: voicedPitches(patch, n, index) }
    if (note.send) for (const p of note.pitches) midi.send([144, p, clamp(Math.round(v * 127), 1, 127)])
    if (recorder.current && !auto) {
      note.rec = { midi: n, t: time(), v, d: 0.18 }
      recorder.current.notes.push(note.rec)
    }
    notes.current.set(k, note)
    updateHeld()
    if (practice && !timer.current && !auto) judge(n, pressedAt)
  }
  function stop() {
    clearClock()
    if (timer.current) {
      cancelAnimationFrame(timer.current.raf)
      timer.current = null
    }
    play(false)
    for (let k of [...notes.current.keys()]) release(k)
    synth.stopAll()
    if (midi.output) {
      midi.send([176, 64, 0])
      if (synth.sustain) midi.send([176, 64, 127])
    }
  }
  function demo(start = cursor.current) {
    if (timer.current) {
      stop()
      return
    }
    synth.unlock()
    stop()
    if (start >= groups.length) start = 0
    go(start)
    play(true)
    const player = (timer.current = { at: groups[start].t, from: time(), pos: start, off: new Map() })
    const frame = () => {
      if (player !== timer.current) return
      const t = time()
      player.at += (t - player.from) * state.current.speed
      player.from = t
      for (let [k, end] of player.off)
        if (end <= player.at) {
          state.current.release(k)
          player.off.delete(k)
        }
      while (player.pos < groups.length && groups[player.pos].t <= player.at + 0.003) {
        const idx = player.pos++,
          g = groups[idx]
        if (player.at - g.t > 0.25) continue
        go(idx)
        if (groups[idx + 1]) {
          const rate = state.current.speed
          arm(
            timedCue(
              idx + 1,
              'demo',
              t + (g.t - player.at) / rate,
              t + (groups[idx + 1].t - player.at) / rate,
            ),
          )
        } else arm(null)
        g.notes.slice(0, 24).forEach((n, j) => {
          const k = 'demo' + idx + '-' + j
          state.current.press(k, n.midi, n.v, false, true)
          player.off.set(k, g.t + n.d)
        })
      }
      if (player.pos === groups.length && player.off.size === 0) {
        if (state.current.loop) {
          player.at = -0.25
          player.pos = 0
          go(0)
        } else {
          stop()
          go(0)
          return
        }
      }
      player.raf = requestAnimationFrame(frame)
    }
    frame()
  }
  function seek(i) {
    if (tally.current?.active) {
      beginChallenge(i)
      return
    }
    const resume = !!timer.current
    stop()
    go(i)
    if (resume) demo(i)
    else if (i < groups.length) firstCue(i, song.bpm, speed)
  }
  const previewSequence = useRef(0)
  async function preview(i) {
    synth.unlock()
    const token = ++previewSequence.current,
      k = 'preview' + token,
      id = voices[i].id
    const ready = preparePatch(synth.context, id)
    if (ready) await Promise.race([ready, new Promise((res) => setTimeout(res, 150))])
    if (token !== previewSequence.current) return
    const interval = padLabel(id, 0) ? 0 : 7
    synth.noteOn(k, root + interval, 0.77, interval, id)
    setTimeout(() => synth.noteOff(k, true), id.endsWith('la') ? 610 : 435)
  }
  function setVoice(i) {
    if (!voices[i] || voices[i].id === synth.voice) return
    if (playing || tally.current?.active) stop()
    if (padLabel(voices[i].id, 0) && practice) {
      showPractice(false)
      notify('已切换到自由演奏，跟练时将使用旋律音色')
    }
    voiceChange(i)
    synth.unlock()
    synth.setVoice(voices[i].id)
    if (!recorder.current) preview(i)
  }
  function useMelodicPatch() {
    if (padLabel(synth.voice, 0)) {
      synth.stopAll()
      voiceChange(voices.findIndex((v) => v.id === 'piano'))
      synth.setVoice('piano')
    }
  }
  function showPanel(id) {
    if ((id && tally.current?.active) || ['library', 'midi', 'help', 'score', 'track'].includes(id)) {
      stop()
    }
    togglePanel(id)
  }
  function changeMode(value) {
    if (recording) {
      notify('请先停止录音')
      return
    }
    stop()
    togglePanel('')
    if (value) {
      useMelodicPatch()
      if (cursor.current >= groups.length) go(0)
      firstCue(cursor.current, song.bpm, speed)
    }
    showPractice(value)
  }
  // Wait for the new song, track and root to be committed together. Starting
  // in the network callback would schedule the previously selected song.
  const challengeSong = useRef(null)
  useEffect(() => {
    if (challengeSong.current !== song) return
    challengeSong.current = null
    beginChallenge(0)
  }, [song])
  function loadSong(value, playNow = false, mode = 'practice') {
    stop()
    challengeSong.current = mode === 'game' ? value : null
    togglePanel(mode === 'ready' ? 'challenge' : '')
    setMetro(false)
    useMelodicPatch()
    showPractice(true)
    setTranspose(0)
    const simple = !playNow
    const tr =
      value.id?.startsWith('pop-') ||
      (value.id?.startsWith('mutopia') && value.tracks.length <= 2) ||
      value.tracks.length === 1
        ? 0
        : -1
    choose(value)
    chooseTrack(tr)
    single(simple)
    setSpeed(1)
    go(0)
    setOctave(bestOctave(prepare(value, tr, simple)))
    if (playNow) requestAnimationFrame(() => state.current.demo(0))
    else if (mode === 'practice') firstCue(0, value.bpm, 1)
  }
  function changePart(tr, one) {
    stop()
    go(0)
    chooseTrack(tr)
    firstCue(0, song.bpm, speed)
    single(one)
    setOctave(bestOctave(prepare(song, tr, one)))
  }
  function retain(info) {
    setSaved((old) => [info, ...old.filter((s) => s.id !== info.id)])
    shelf('put', info).catch(() => notify('当前浏览器无法保存曲谱，请在关闭前下载 MIDI'))
  }
  function remove(id) {
    setSaved((old) => old.filter((s) => s.id !== id))
    shelf('delete', id).catch(() => notify('无法更新本地曲谱'))
  }
  function load(info, existing = false, mode = 'practice') {
    const value = asScore(info)
    if (!existing) retain(value.info)
    loadSong(value.song, false, mode)
  }
  function storeFile(info) {
    retain(asScore(info).info)
  }
  function record() {
    synth.unlock()
    if (!recorder.current) {
      stop()
      showPractice(false)
      setElapsed(0)
      rec(true)
      recorder.current = { start: time(), notes: [] }
    } else {
      stop()
      const r = recorder.current
      recorder.current = null
      rec(false)
      if (!r.notes.length) {
        notify('没有录到音符')
        return
      }
      const title =
        '录音 ' +
        new Date().toLocaleString('zh-CN', { hour12: false }).replaceAll('/', '-').replaceAll(':', '.')
      const value = asScore({
        id: 'record-' + Date.now(),
        title,
        composer: voices[voice].name,
        buffer: recordMidi(r.notes, bpm),
      })
      retain(value.info)
      togglePanel('record')
    }
  }
  state.current = {
    nextGroup,
    skip,
    lateWindow,
    press,
    release,
    stop,
    setSustain,
    speed,
    loop,
    panel,
    root,
    record,
    demo,
  }
  useEffect(() => {
    const prepare = () => {
      if (document.visibilityState === 'visible') synth.primeOutput()
    }
    if (window.requestIdleCallback) {
      const idle = window.requestIdleCallback(prepare, { timeout: 800 })
      return () => window.cancelIdleCallback(idle)
    }
    const timer = setTimeout(prepare, 90)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => {
    synth.setVolume(volume / 100)
  }, [volume])
  useEffect(() => {
    synth.setVoice(voices[voice].id)
  }, [voice])
  useEffect(() => {
    synth.setSustain(sustain)
    midi.send([176, 64, sustain ? 127 : 0])
  }, [sustain, midi.output])
  useEffect(() => {
    if (!metro) {
      setBeat(-1)
      return
    }
    synth.unlock()
    let tick = 0
    const ping = () => {
      setBeat(tick)
      synth.tick(!tick)
      tick = (tick + 1) % meter
    }
    ping()
    const t = setInterval(ping, 60000 / bpm)
    return () => clearInterval(t)
  }, [metro, bpm, meter])
  useEffect(() => {
    if (!recording) return
    const t = setInterval(() => {
      if (!recorder.current) return
      const s = time() - recorder.current.start
      setElapsed(s)
      if (s >= 1800) state.current.record()
    }, 200)
    return () => clearInterval(t)
  }, [recording])
  useEffect(() => {
    shelf('getAll')
      .then((list) =>
        setSaved((old) => [
          ...old,
          ...list.filter((s) => !old.some((o) => o.id === s.id)).sort((a, b) => b.date - a.date),
        ]),
      )
      .catch(() => {})
    let pedalDown = false
    const keydown = (e) => {
      const s = state.current
      if (
        s.panel ||
        e.repeat ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.target.matches('input:not([type=range]),textarea,select')
      )
        return
      const i = /^Numpad[1-7]$/.test(e.code)
        ? naturals[Number(e.code.slice(-1)) - 1] + (e.shiftKey ? 12 : 0)
        : keymap[e.code]
      if (i != null) {
        e.preventDefault()
        s.press(e.code, s.root + i)
      }
      if (e.code === 'Space' && e.target.tagName !== 'BUTTON' && e.target.getAttribute('role') !== 'slider') {
        e.preventDefault()
        if (!synth.sustain) {
          pedalDown = true
          s.setSustain(true)
        }
      }
    }
    const keyup = (e) => {
      state.current.release(e.code)
      if (e.code === 'Space' && pedalDown) {
        pedalDown = false
        state.current.setSustain(false)
      }
    }
    const blur = () => {
      if (pedalDown) {
        pedalDown = false
        state.current.setSustain(false)
      }
      state.current.stop()
    }
    const pointerBlur = (e) => {
      if (e.detail && e.target.closest?.('button') === document.activeElement) document.activeElement.blur()
    }
    window.addEventListener('click', pointerBlur)
    const hide = () => {
      if (document.hidden) {
        blur()
        setMetro(false)
        if (recorder.current) state.current.record()
      }
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('click', pointerBlur)
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  return {
    skin,
    setSkin,
    labels,
    setLabels,
    volume,
    setVolume,
    voice,
    preview,
    setVoice,
    octave,
    setOctave,
    transpose,
    setTranspose,
    sustain,
    setSustain,
    bpm,
    setBpm,
    metro,
    setMetro,
    beat,
    meter,
    setMeter,
    panel,
    showPanel,
    practice,
    changeMode,
    step,
    seek,
    now,
    next,
    miss,
    held,
    root,
    groups,
    song,
    track,
    melody,
    changePart,
    playing,
    demo,
    speed,
    setSpeed: changeSpeed,
    cue,
    nextCue,
    landed,
    report,
    feedback,
    toggleChallenge,
    beginChallenge,
    loop,
    setLoop,
    recording,
    elapsed,
    record,
    unlock: () => synth.unlock(),
    onKey: press,
    release,
    message,
    notify,
    midi,
    saved,
    load,
    loadSong,
    storeFile,
    remove,
    stop,
  }
}
