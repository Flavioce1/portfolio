// Moves the packets of <PipelineThumb /> along its arrows.
// Where the packets are is computed in src/lib/pipeline.ts. This file only handles time:
// when the stream runs, and how it starts and stops.
import { FLOW, packetsAt, START, type Flow, type Point } from '../lib/pipeline'

export type PipelineSettings = Partial<Flow> & {
  /** Speed of the packets, in viewBox units per second. */
  speed?: number
  /** How long the stream runs when the thumbnail first comes into view, in ms. 0: never. */
  autoplay?: number
  /** Keeps the stream running, whatever the pointer does. */
  running?: boolean
}

export type PipelineControls = {
  set(settings: PipelineSettings): void
  destroy(): void
}

const DEFAULTS: Required<PipelineSettings> = { ...FLOW, speed: 36, autoplay: 4000, running: false }
// Time for the stream to reach about two thirds of its speed, and to lose as much.
const START_MS = 150
const STOP_MS = 350
// Share of the thumbnail that must be on screen before it plays by itself.
const IN_VIEW = 0.6
const SVG = 'http://www.w3.org/2000/svg'

export function mount(svg: SVGSVGElement, options: { motion?: boolean } = {}): PipelineControls {
  const motion = options.motion ?? true
  const { track, gate }: { track: Point[]; gate: number | null } = JSON.parse(svg.dataset.flow ?? '{}')
  const group = svg.querySelector<SVGGElement>('.packets')!
  // Hovering the whole project plays its thumbnail, not only hovering the picture.
  const host: Element = svg.closest('.project') ?? svg
  const settings = { ...DEFAULTS }

  let travelled = START
  // Current speed, as a share of `settings.speed`: 0 at rest, 1 when running.
  let rate = 0
  let frame = 0
  let last = 0
  let hovered = false
  let focused = false
  let visible = false
  let played = false
  let burst = 0

  const wanted = () => visible && (settings.running || hovered || focused || burst !== 0)

  function draw() {
    const packets = packetsAt(settings, track, gate, travelled)
    while (group.childElementCount < packets.length) {
      const circle = document.createElementNS(SVG, 'circle')
      circle.setAttribute('r', '2.2')
      group.append(circle)
    }
    while (group.childElementCount > packets.length) group.lastElementChild!.remove()
    packets.forEach((packet, i) => {
      const circle = group.children[i]!
      circle.setAttribute('cx', packet.x.toFixed(1))
      circle.setAttribute('cy', packet.y.toFixed(1))
      circle.classList.toggle('passed', packet.passed)
    })
  }

  function tick(now: number) {
    // A long gap between two frames (tab in the background) must not make the packets jump.
    const dt = Math.min(50, now - last)
    last = now
    const target = wanted() ? 1 : 0
    rate += (target - rate) * (1 - Math.exp(-dt / (target ? START_MS : STOP_MS)))
    travelled += (settings.speed * rate * dt) / 1000
    // The picture repeats every `keep` packets: keep the number small.
    travelled %= settings.gap * settings.keep
    draw()
    if (target === 0 && rate < 0.02) {
      rate = 0
      frame = 0
      return
    }
    frame = requestAnimationFrame(tick)
  }

  function wake() {
    if (!motion || frame !== 0) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function play() {
    window.clearTimeout(burst)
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
  const onTap = (event: PointerEvent) => {
    if (event.pointerType === 'touch') play()
  }

  host.addEventListener('pointerenter', onEnter)
  host.addEventListener('pointerleave', onLeave)
  host.addEventListener('focusin', onFocusIn)
  host.addEventListener('focusout', onFocusOut)
  svg.addEventListener('pointerup', onTap)

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry!.isIntersecting
      if (visible && !played && entry!.intersectionRatio >= IN_VIEW) {
        played = true
        play()
      }
      if (visible) wake()
    },
    { threshold: [0, IN_VIEW] },
  )
  observer.observe(svg)

  return {
    set(next) {
      Object.assign(settings, next)
      settings.keep = Math.max(1, Math.round(settings.keep))
      settings.gap = Math.max(4, settings.gap)
      draw()
      wake()
    },
    destroy() {
      cancelAnimationFrame(frame)
      window.clearTimeout(burst)
      observer.disconnect()
      host.removeEventListener('pointerenter', onEnter)
      host.removeEventListener('pointerleave', onLeave)
      host.removeEventListener('focusin', onFocusIn)
      host.removeEventListener('focusout', onFocusOut)
      svg.removeEventListener('pointerup', onTap)
    },
  }
}
