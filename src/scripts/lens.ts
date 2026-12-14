// Moves the lens of <LensBench /> and redraws the rays on each frame.
// The physics lives in src/lib/optics.ts. This file only handles time and input.
import { lensOutline, toPoints, traceBench, type Bench, type Lens } from '../lib/optics'

export type LensSettings = {
  lens?: Partial<Lens>
  rays?: number
  /** How far the lens follows the pointer. 0 turns it off, 1 is the default. */
  follow?: number
  /**
   * How long the lens moves by itself when it first comes into view, in ms.
   * 0 turns it off; Infinity keeps it going (used on /lab, where a checkbox stops it).
   */
  drift?: number
}

export type LensControls = {
  set(settings: LensSettings): void
  destroy(): void
}

// Largest shift of the lens, in viewBox units.
const SHIFT_X = 14
const SHIFT_Y = 7
// Time for the lens to cover about two thirds of the way to its target.
const EASE_MS = 220
// The lens goes back to rest once the pointer has been still for this long.
const IDLE_MS = 2500
// Movement that starts by itself must stop by itself within five seconds (WCAG 2.2.2).
const DRIFT_MS = 4000

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function mount(svg: SVGSVGElement, options: { motion?: boolean } = {}): LensControls {
  const motion = options.motion ?? true
  const base: Bench = JSON.parse(svg.dataset.bench ?? '{}')
  const rays = svg.querySelector<SVGGElement>('.rays')!
  const glass = svg.querySelector<SVGPathElement>('.glass')!

  let follow = 1
  let drift = DRIFT_MS
  // When the lens first came into view: the idle movement is timed from there.
  let seenAt = -1
  const offset = { x: 0, y: 0 }
  const pointer = { x: 0, y: 0, at: -Infinity, seen: false }
  let frame = 0
  let last = 0
  let visible = false

  function draw() {
    const bench: Bench = {
      ...base,
      lens: { ...base.lens, cx: base.lens.cx + offset.x, cy: base.lens.cy + offset.y },
    }
    const paths = traceBench(bench)
    while (rays.childElementCount < paths.length) {
      rays.append(document.createElementNS('http://www.w3.org/2000/svg', 'polyline'))
    }
    while (rays.childElementCount > paths.length) rays.lastElementChild!.remove()
    paths.forEach((path, i) => rays.children[i].setAttribute('points', toPoints(path)))
    glass.setAttribute('d', lensOutline(bench.lens))
  }

  const following = (now: number) => pointer.seen && follow > 0 && now - pointer.at < IDLE_MS
  const drifting = (now: number) => seenAt >= 0 && now - seenAt < drift

  // Where the lens should be right now: led by the pointer, moving by itself, or at rest.
  function target(now: number) {
    if (following(now)) {
      const box = svg.getBoundingClientRect()
      const nx = (pointer.x - (box.left + box.width / 2)) / (window.innerWidth / 2)
      const ny = (pointer.y - (box.top + box.height / 2)) / (window.innerHeight / 2)
      return {
        x: clamp(nx * follow, -1, 1) * SHIFT_X,
        y: clamp(ny * follow, -1, 1) * SHIFT_Y,
      }
    }
    if (!drifting(now)) return { x: 0, y: 0 }
    const elapsed = now - seenAt
    return {
      x: Math.sin(elapsed / 4100) * SHIFT_X * 0.45,
      y: Math.sin(elapsed / 5300) * SHIFT_Y * 0.45,
    }
  }

  function tick(now: number) {
    const dt = Math.min(now - last, 100)
    last = now
    const goal = target(now)
    const ease = 1 - Math.exp(-dt / EASE_MS)
    const dx = (goal.x - offset.x) * ease
    const dy = (goal.y - offset.y) * ease
    // Skip the redraw when nothing would move by a visible amount.
    if (Math.abs(dx) + Math.abs(dy) > 0.002) {
      offset.x += dx
      offset.y += dy
      draw()
    } else if (!following(now) && !drifting(now)) {
      // Back at rest, and nothing asks for movement: stop until the pointer moves again.
      frame = 0
      return
    }
    frame = requestAnimationFrame(tick)
  }

  function start() {
    if (frame || !motion || !visible || document.hidden) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
  }

  function onPointer(event: PointerEvent) {
    // A finger on a touch screen is not a cursor: keep the idle movement there.
    if (event.pointerType === 'touch') return
    pointer.x = event.clientX
    pointer.y = event.clientY
    pointer.at = performance.now()
    pointer.seen = true
    start()
  }

  const onVisibility = () => (document.hidden ? stop() : start())

  // The loop only runs while the picture is on screen.
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible && seenAt < 0) seenAt = performance.now()
    if (visible) start()
    else stop()
  })

  if (motion) {
    observer.observe(svg)
    window.addEventListener('pointermove', onPointer, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
  }

  return {
    set(settings) {
      if (settings.lens) Object.assign(base.lens, settings.lens)
      if (settings.rays !== undefined) base.rays = settings.rays
      if (settings.follow !== undefined) follow = settings.follow
      if (settings.drift !== undefined) drift = settings.drift
      draw()
      start()
    },
    destroy() {
      stop()
      observer.disconnect()
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
