// Song positions and all deadlines are measured in seconds. In challenge mode
// deadlines are anchored to the score rather than the last input or animation.
export function leadIn(bpm) {
  return Math.max(0.8, Math.min(2.4, 120 / (bpm || 100)))
}
export function spacing(groups, ix, bpm) {
  const step = groups[ix]
  if (ix + 1 < groups.length) return groups[ix + 1].t - step.t
  return Math.max(60 / (bpm || 100), ...step.notes.map((n) => n.d))
}
export function timedCue(index, mode, from, to) {
  return { index, mode, from, to }
}
export function rescale(cue, t, oldRate, newRate) {
  if (!cue) return null
  if (t >= cue.to && cue.mode !== 'challenge') return cue
  const ratio = oldRate / newRate
  const scale = (point) => t + (point - t) * ratio
  const updated = { ...cue, from: scale(cue.from), to: scale(cue.to) }
  if (cue.approach != null) updated.approach = scale(cue.approach)
  return updated
}
export function allowance(cue, following) {
  return Math.min(0.16, Math.max(0.012, (cue.to - cue.from) * 0.44), Math.max(0.012, following * 0.45))
}
export function verdict(offset, window) {
  if (offset < -window) return '太早'
  if (offset > window) return '漏拍'
  if (Math.abs(offset) <= Math.min(0.065, window * 0.55)) return '精准'
  return offset < 0 ? '稍早' : '稍晚'
}

// The next ring is already approaching during the preceding group. Its
// timestamps and identity survive promotion, including on a repeated key.
export function followingCue(current, index, interval) {
  return {
    ...timedCue(index, 'challenge', current.to, current.to + interval),
    approach: current.from,
    serial: (current.serial ?? 0) + 1,
  }
}
export function ringMotion(cue, small) {
  const paired = cue.mode === 'challenge'
  const outer = small ? 2.06 : 1.62
  const middle = small ? 1.54 : 1.33
  const start = cue.approach ?? cue.from
  const duration = Math.max(0.001, cue.to - start)
  const points =
    paired && cue.approach != null
      ? [
          [0, outer],
          [(cue.from - start) / duration, middle],
          [1, 1],
        ]
      : [
          [0, paired ? middle : outer],
          [1, 1],
        ]
  return { start, duration, points }
}
