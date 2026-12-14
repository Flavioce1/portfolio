// Shared by the thumbnails that move by themselves: decides when they run, and makes
// them start and stop smoothly. What moves is up to the caller.
//
// A thumbnail runs for a few seconds when it first comes into view, then only while its
// project is hovered or holds the keyboard focus. It never runs off screen.

export type PlaybackSettings = {
  /** How long the thumbnail runs when it first comes into view, in ms. 0: never. */
  autoplay?: number
  /** Keeps it running, whatever the pointer does. */
  running?: boolean
}

export type Playback = {
  set(settings: PlaybackSettings): void
  /** Starts the frame loop if something asks for it. */
  wake(): void
  destroy(): void
}

// Time to reach about two thirds of full speed, and to lose as much.
const START_MS = 150
const STOP_MS = 350
// Share of the thumbnail that must be on screen before it plays by itself.
const IN_VIEW = 0.6

/**
 * `onFrame` is called on each frame with the time to advance by, in seconds. That time
 * is shorter than the real one while the thumbnail speeds up or slows down.
 */
export function playback(
  element: Element,
  motion: boolean,
  onFrame: (seconds: number) => void,
): Playback {
  // Hovering the whole project plays its thumbnail, not only hovering the picture.
  const host: Element = element.closest('.project') ?? element
  const settings: Required<PlaybackSettings> = { autoplay: 4000, running: false }

  // Current speed: 0 at rest, 1 when running.
  let rate = 0
  let frame = 0
  let last = 0
  let hovered = false
  let focused = false
  let visible = false
  let played = false
  let burst = 0

  const wanted = () => visible && (settings.running || hovered || focused || burst !== 0)

  function tick(now: number) {
    // A long gap between two frames (tab in the background) must not cause a jump.
    const dt = Math.min(50, now - last)
    last = now
    const target = wanted() ? 1 : 0
    rate += (target - rate) * (1 - Math.exp(-dt / (target ? START_MS : STOP_MS)))
    onFrame((rate * dt) / 1000)
    if (target === 0 && rate < 0.02) {
      rate = 0
      frame = 0
      return
    }
    frame = requestAnimationFrame(tick)
  }

  function wake() {
    if (!motion || frame !== 0 || !wanted()) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function play() {
    window.clearTimeout(burst)
    burst = 0
    if (settings.autoplay <= 0) return
    burst = window.setTimeout(() => (burst = 0), settings.autoplay)
    wake()
  }

  const onEnter = (event: Event) => {
    if ((event as PointerEvent).pointerType === 'touch') return
    hovered = true
    wake()
  }
  const onLeave = () => (hovered = false)
  const onFocusIn = () => {
    focused = true
    wake()
  }
  const onFocusOut = () => (focused = false)
  // On a touch screen there is no hover: a tap on the picture plays it again.
  const onTap = (event: Event) => {
    if ((event as PointerEvent).pointerType === 'touch') play()
  }

  host.addEventListener('pointerenter', onEnter)
  host.addEventListener('pointerleave', onLeave)
  host.addEventListener('focusin', onFocusIn)
  host.addEventListener('focusout', onFocusOut)
  element.addEventListener('pointerup', onTap)

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry!.isIntersecting
      if (visible && !played && entry!.intersectionRatio >= IN_VIEW) {
        played = true
        play()
      }
      wake()
    },
    { threshold: [0, IN_VIEW] },
  )
  observer.observe(element)

  return {
    set(next) {
      Object.assign(settings, next)
      wake()
    },
    wake,
    destroy() {
      cancelAnimationFrame(frame)
      window.clearTimeout(burst)
      observer.disconnect()
      host.removeEventListener('pointerenter', onEnter)
      host.removeEventListener('pointerleave', onLeave)
      host.removeEventListener('focusin', onFocusIn)
      host.removeEventListener('focusout', onFocusOut)
      element.removeEventListener('pointerup', onTap)
    },
  }
}
