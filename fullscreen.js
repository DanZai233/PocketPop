import { useEffect, useState } from 'react'

const nativeElement = () => document.fullscreenElement || document.webkitFullscreenElement
const distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)

// The same keyboard stays mounted so its pointer capture, audio and cue timers
// survive both native fullscreen changes and the in-page fallback on phones.
export function useKeyboardScreen() {
  const [instrumentOnly, setInstrumentOnly] = useState(false)
  async function enter() {
    const root = document.documentElement
    const request = root.requestFullscreen || root.webkitRequestFullscreen
    setInstrumentOnly(true)
    if (!request) return
    try {
      await request.call(root, { navigationUI: 'hide' })
    } catch {
      // The keyboard still occupies the entire available page.
    }
  }
  useEffect(() => {
    if (!instrumentOnly) return
    const root = document.documentElement
    const restore = () => {
      if (!nativeElement()) setInstrumentOnly(false)
    }
    async function leave() {
      const exit = document.exitFullscreen || document.webkitExitFullscreen
      try {
        if (nativeElement() && exit) await exit.call(document)
      } catch {
        // Browser Escape and the gesture can finish concurrently.
      }
      setInstrumentOnly(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') leave()
    }

    // Only two separate short taps on empty space count. A press on a pad,
    // a glissando or a second finger must never be interpreted as an exit.
    let down, last
    const clear = () => {
      down = last = null
    }
    function start(e) {
      if (!e.isPrimary || e.button !== 0 || e.target.closest('.pad, .rotor, dialog')) return clear()
      down = e
    }
    function move(e) {
      if (down && (e.pointerId !== down.pointerId || distance(e, down) > 12)) clear()
    }
    function end(e) {
      if (
        !down ||
        e.pointerId !== down.pointerId ||
        e.timeStamp - down.timeStamp > 420 ||
        distance(e, down) > 12 ||
        document.elementFromPoint(e.clientX, e.clientY)?.closest('.pad, .rotor, dialog')
      )
        return clear()
      down = null
      if (last && e.timeStamp - last.timeStamp < 400 && distance(e, last) < 32) {
        // Some mobile browsers dispatch a click to the newly exposed toolbar.
        // Discard only this tap, never the user's next press.
        const guard = new AbortController()
        const remove = () => guard.abort()
        const options = { capture: true, signal: guard.signal }
        document.addEventListener('pointerdown', remove, options)
        document.addEventListener(
          'click',
          (click) => {
            if (distance(e, click) < 32) {
              click.preventDefault()
              click.stopImmediatePropagation()
            }
            remove()
          },
          options,
        )
        setTimeout(remove, 550)
        leave()
      } else last = e
    }
    const listeners = {
      fullscreenchange: restore,
      webkitfullscreenchange: restore,
      keydown: onKey,
      pointerdown: start,
      pointerup: end,
      pointermove: move,
      pointercancel: clear,
    }
    root.classList.add('keys-open')
    for (const [event, fn] of Object.entries(listeners)) document.addEventListener(event, fn, true)
    return () => {
      root.classList.remove('keys-open')
      for (const [event, fn] of Object.entries(listeners)) document.removeEventListener(event, fn, true)
    }
  }, [instrumentOnly])
  return { instrumentOnly, enter }
}
