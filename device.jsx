import React, { memo, useRef, useState, useLayoutEffect } from 'react'
import { ringMotion } from './rhythm.js'
import { pads, pitch, digit, oct, name, clamp } from './keys'
import { voices } from './synth'
import { padLabel } from './banks'
import Mascot from './Charm'
const Charm = memo(Mascot)
export function Mark() {
  return (
    <svg viewBox="0 0 46 40" aria-hidden="true" fill="none" className="mark">
      <g stroke="currentColor" strokeWidth="6.6" strokeLinecap="round" transform="skewX(-9) translate(4 0)">
        <path d="M3 17v9m10-16v23M23 5v25m10-14v8" />
      </g>
      <circle cx="38" cy="6" r="4.1" fill="var(--pink,#ff6399)" />
    </svg>
  )
}
const Speaker = memo(() => (
  <div className="speaker">
    {Array.from({ length: 11 }, (_, i) => (
      <i key={i} />
    ))}
  </div>
))
function Knob({ left, volume, voice, setVoice, setVolume, showPanel, unlock, instrumentOnly }) {
  const ref = useRef(null)
  const [drag, dragging] = useState(false)
  const max = left ? 100 : voices.length - 1
  const value = left ? volume : voice
  const update = (n) => (left ? setVolume(n) : setVoice(n))
  const label = left ? '音量' : '音色'
  const display = left ? volume + '%' : voices[voice].name
  function down(e) {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.blur()
    unlock()
    e.currentTarget.setPointerCapture(e.pointerId)
    ref.current = { x: e.clientX, y: e.clientY, id: e.pointerId, value, moved: false }
    dragging(true)
  }
  function move(e) {
    const old = ref.current
    if (old?.id !== e.pointerId) return
    const delta = old.y - e.clientY + (e.clientX - old.x) * 0.7
    if (Math.abs(delta) > 4) old.moved = true
    if (old.moved) update(clamp(old.value + Math.round(left ? (delta * 100) / 145 : delta / 11), 0, max))
  }
  function up(e) {
    if (ref.current?.id !== e.pointerId) return
    if (!instrumentOnly && !ref.current.moved && e.type === 'pointerup') showPanel(left ? 'volume' : 'voice')
    ref.current = null
    dragging(false)
  }
  return (
    <div className="dial">
      <div className="calibration">
        {Array.from({ length: 27 }, (_, i) => (
          <i
            key={i}
            style={{ transform: 'rotate(' + (-130 + i * 10) + 'deg)' }}
            className={i % 3 === 1 ? 'tall' : ''}
          />
        ))}
      </div>
      <div
        role="slider"
        aria-label={label}
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={display}
        title={label + ' · ' + display + (instrumentOnly ? '，拖动调节' : '，拖动或点按调节')}
        className="rotor"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            if (!instrumentOnly) showPanel(left ? 'volume' : 'voice')
            return
          }
          const s = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]
          if (s) {
            e.preventDefault()
            update(clamp(value + (left ? 5 : 1) * s, 0, max))
          }
        }}
        onWheel={(e) => {
          if (Math.abs(e.deltaY) > 1) update(clamp(value - (left ? 3 : 1) * Math.sign(e.deltaY), 0, max))
        }}
      >
        <div className="knurl" />
        <div className="cap">
          <i style={{ transform: 'rotate(' + ((value / max) * 260 - 130) + 'deg)' }} />
        </div>
      </div>
      <div className="dialname">
        <b>−</b>
        {left ? 'VOLUME' : 'TONE'}
        <b>+</b>
      </div>
      {drag && <div className="readout">{display}</div>}
    </div>
  )
}
function TimingRing({ cue, small }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const ring = ref.current
    const now = performance.now() / 1000
    const { start, duration, points } = ringMotion(cue, small)
    const frames = points.map(([offset, scale]) => ({
      transform: 'scale(' + scale + ')',
      opacity: 0.72 + 0.28 * offset,
      offset,
    }))
    if (!ring.animate) return
    const animation = ring.animate(frames, {
      duration: duration * 1000,
      delay: Math.max(0, start - now) * 1000,
      fill: 'both',
      easing: 'linear',
    })
    animation.currentTime = Math.max(0, now - start) * 1000
    return () => animation.cancel()
  }, [cue.from, cue.to, cue.approach, cue.mode, small])
  return (
    <span
      aria-hidden="true"
      ref={ref}
      data-beat={cue.serial}
      className={'timing-ring ' + (cue.mode === 'demo' ? 'preview-ring' : '')}
    />
  )
}
function Pad({ pad, labels, root, pressed, current, next, miss, effect, cue, nextCue, landed }) {
  const { i, small, label, row, col } = pad,
    n = root + i
  const number = !effect && labels === 'numbers'
  const main = effect && labels !== 'keys' ? effect : number ? digit(i) : labels === 'keys' ? label : pitch(n)
  const shortcut = labels === 'keys' ? effect || name(n) : label
  return (
    <button
      data-note={i}
      title={effect}
      aria-label={(effect || name(n)) + ' · ' + label}
      aria-pressed={pressed}
      tabIndex={-1}
      className={[
        'pad',
        small ? 'half' : 'full',
        pitch(n).includes('♯') ? 'wide-name' : '',
        pressed ? 'pressed' : '',
        current ? 'current' : '',
        cue || nextCue ? 'target' : '',
        cue && landed ? 'on-beat' : '',
        next ? 'future' : '',
        miss ? 'miss' : '',
      ].join(' ')}
      style={{ '--r': row, '--c': col }}
    >
      <span className="well" />
      {[cue, nextCue].filter(Boolean).map((beat) => (
        <TimingRing key={beat.serial ?? beat.mode} cue={beat} small={small} />
      ))}
      <span className="padwall" />
      <span className="padtop">
        <b className={number ? 'num' : effect && labels !== 'keys' ? 'effect-key' : ''}>
          {number && i >= 12 && <span className="octdots">{i === 24 ? '••' : '•'}</span>}
          {main}
          {!small && !effect && labels === 'names' && <sub>{oct(n)}</sub>}
        </b>
        {!small && <span className="shortcut">{shortcut}</span>}
      </span>
    </button>
  )
}
const MemoPad = memo(Pad)
export default function Device(props) {
  const { skin, onKey, release, held, now, next, miss, root, labels } = props
  const touch = useRef(new Map())
  function toggle(e, first) {
    if (first && e.button !== 0) return
    const key = 'pad' + e.pointerId
    if (!first && !touch.current.has(key)) return
    if (first) {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-note]')
    const i = hit ? Number(hit.dataset.note) : null
    if (touch.current.get(key) === i) return
    if (touch.current.has(key)) release(key)
    touch.current.set(key, i)
    if (i !== null) onKey(key, root + i)
  }
  function up(e) {
    const key = 'pad' + e.pointerId
    if (!touch.current.has(key)) return
    touch.current.delete(key)
    release(key)
  }
  return (
    <div className="hardware" onContextMenu={(e) => e.preventDefault()}>
      <div className="lasso">
        <svg viewBox="0 0 114 120" overflow="visible">
          <defs>
            <linearGradient id="wire">
              <stop stopColor="#384047" />
              <stop offset=".3" stopColor="#151e25" />
              <stop offset=".8" stopColor="#374149" />
              <stop offset="1" stopColor="#12181d" />
            </linearGradient>
            <linearGradient id="steel" x2=".8" y2="1">
              <stop stopColor="#6e7680" />
              <stop offset=".23" stopColor="#edf3ff" />
              <stop offset=".48" stopColor="#848d99" />
              <stop offset=".72" stopColor="white" />
              <stop offset="1" stopColor="#636877" />
            </linearGradient>
          </defs>
          <path d="M-6 6 Q69 -12 76 68 Q69 28 -8 13" fill="none" stroke="url(#wire)" strokeWidth="4" />
          <rect
            x="69"
            y="60"
            rx="4"
            width="16"
            height="23"
            fill="url(#steel)"
            stroke="#53575c"
            transform="rotate(-9 78 72)"
          />
          <circle cx="79" cy="88" r="10" fill="none" stroke="#81858c" strokeWidth="5" />
          <circle cx="79" cy="88" r="10" fill="none" stroke="url(#steel)" strokeWidth="3.6" />
        </svg>
        <div className="charm">
          <Charm skin={skin} />
        </div>
        <svg viewBox="0 0 114 120" overflow="visible" className="link">
          <path d="M79 90c-9 0-6 20 0 19s7-16 2-18" stroke="#76797e" strokeWidth="5" fill="none" />
          <path d="M79 90c-9 0-6 20 0 19s7-16 2-18" stroke="url(#steel)" strokeWidth="3.6" fill="none" />
        </svg>
      </div>
      <div className="chassis">
        <div className="jack" />
        <div className="port" />
        <div className="edge" />
        <div className="face">
          <i className="bolt tl" />
          <i className="bolt tr" />
          <i className="bolt bl" />
          <i className="bolt br" />
          <div className="wing left">
            <Knob left {...props} />
            <Speaker />
            <div className="stamp">
              <Mark />
              PocketPop
            </div>
          </div>
          <div className="wing right">
            <Knob {...props} />
            <Speaker />
            <div className="series">
              <i />
              <i />
              <i />
              01
            </div>
          </div>
          <div className="led">
            <i className={held.length ? 'lit' : ''} />
            ON
          </div>
          <div
            className={'keybed' + (props.report?.active ? ' rhythm-bed' : '')}
            onPointerDown={(e) => toggle(e, true)}
            onPointerMove={(e) => toggle(e, false)}
            onPointerUp={up}
            onPointerCancel={up}
            onLostPointerCapture={up}
          >
            {pads.map((pad) => (
              <MemoPad
                key={pad.i}
                effect={padLabel(voices[props.voice].id, pad.i)}
                pad={pad}
                root={root}
                labels={labels}
                pressed={held.includes(pad.i)}
                current={now.includes(pad.i)}
                cue={(props.playing ? next : now).includes(pad.i) ? props.cue : null}
                nextCue={next.includes(pad.i) ? props.nextCue : null}
                landed={!props.playing && now.includes(pad.i) && props.landed}
                next={next.includes(pad.i)}
                miss={miss === pad.i}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
