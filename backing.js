import { spacing } from './rhythm.js'

// Align the backing parts to the same zero as the selected practice track.
// Keep the selected notes on their exact ring deadlines, including for chords.
export function scoreEvents(song, track, groups) {
  const selected = new Set()
  let zero = Infinity
  const events = []
  for (const group of groups) {
    for (const n of group.notes) {
      selected.add(n)
      events.push({ at: group.t, note: n, lead: true })
    }
  }
  for (let i = 0; i < song.tracks.length; i++) {
    if (track !== -1 && track !== i) continue
    for (const n of song.tracks[i].notes) zero = Math.min(zero, n.t)
  }
  const end = groups.at(-1).t + spacing(groups, groups.length - 1, song.bpm)
  for (const part of song.tracks) {
    for (const n of part.notes) {
      const at = n.t - zero
      if (!selected.has(n) && at >= 0 && at < end) events.push({ at, note: n, lead: false })
    }
  }
  events.sort((a, b) => a.at - b.at || Number(b.lead) - Number(a.lead))
  // Some MIDI files contain the same note both in the melody and a piano reduction.
  const lastPitch = new Map(),
    drop = new Set()
  for (const event of events) {
    const previous = lastPitch.get(event.note.midi)
    if (previous && event.at - previous.at < 0.003) {
      if (!event.lead) {
        drop.add(event)
        continue
      }
      drop.add(previous)
    }
    lastPitch.set(event.note.midi, event)
  }
  return { end, events: events.filter((e) => !drop.has(e)) }
}

// The player has no dependency on judgments. Both clocks are anchored to the
// first target and use score seconds, so misses and early taps cannot move it.
export function startBacking({ score, start, deadline, speed, clock, loop, on, off }) {
  const { events, end } = score
  let anchor = deadline,
    position = start,
    rate = speed
  let round = 0,
    lap = 0,
    next = events.findIndex((e) => e.at >= start - 0.00001),
    timer,
    stopped = false
  if (next < 0) next = events.length
  let serial = 0
  const held = new Map()
  const at = (now) => position + (now - anchor) * rate
  function run() {
    if (stopped) return
    clearTimeout(timer)
    const now = clock(),
      cursor = at(now)
    for (const [key, time] of held)
      if (time <= cursor + 0.001) {
        off(key)
        held.delete(key)
      }
    if (cursor >= lap + end - 0.0001 && loop(round)) {
      round++
      lap += end
      next = 0
    }
    let count = 0
    while (next < events.length && lap + events[next].at <= cursor + 0.0005) {
      const e = events[next++],
        time = lap + e.at
      if (cursor - time > 0.12 || count >= 24) continue
      const until = Math.min(time + e.note.d, lap + end)
      if (until <= cursor) continue
      const key = 'score-' + serial++
      on(key, e)
      held.set(key, until)
      count++
    }
    const upcoming = next < events.length ? lap + events[next].at : lap + end
    const wake = Math.min(upcoming, ...held.values())
    if (cursor < lap + end || held.size) {
      timer = setTimeout(run, Math.min(1000, Math.max(1, Math.ceil(((wake - cursor) * 1000) / rate))))
    }
  }
  run()
  return {
    change(rateNow, now) {
      position = at(now)
      anchor = now
      rate = rateNow
      run()
    },
    stop() {
      stopped = true
      clearTimeout(timer)
      for (const key of held.keys()) off(key)
      held.clear()
    },
  }
}
