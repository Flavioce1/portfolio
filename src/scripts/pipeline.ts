// Moves the packets of <PipelineThumb /> along its arrows.
// Where the packets are is computed in src/lib/pipeline.ts, and when the stream runs is
// decided in ./playback.ts. This file links the two.
import { FLOW, packetsAt, START, type Flow, type Point } from '../lib/pipeline'
import { playback, type PlaybackSettings } from './playback'

export type PipelineSettings = Partial<Flow> &
  PlaybackSettings & {
    /** Speed of the packets, in viewBox units per second. */
    speed?: number
  }

export type PipelineControls = {
  set(settings: PipelineSettings): void
  destroy(): void
}

const SVG = 'http://www.w3.org/2000/svg'

export function mount(svg: SVGSVGElement, options: { motion?: boolean } = {}): PipelineControls {
  const { track, gate }: { track: Point[]; gate: number | null } = JSON.parse(svg.dataset.flow ?? '{}')
  const group = svg.querySelector<SVGGElement>('.packets')!
  const flow = { ...FLOW }
  let speed = 36
  let travelled = START

  function draw() {
    const packets = packetsAt(flow, track, gate, travelled)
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

  const player = playback(svg, options.motion ?? true, (seconds) => {
    // The picture repeats every `keep` packets: keep the number small.
    travelled = (travelled + speed * seconds) % (flow.gap * flow.keep)
    draw()
  })

  return {
    set({ speed: nextSpeed, gap, keep, ...rest }) {
      if (nextSpeed !== undefined) speed = nextSpeed
      if (gap !== undefined) flow.gap = Math.max(4, gap)
      if (keep !== undefined) flow.keep = Math.max(1, Math.round(keep))
      draw()
      player.set(rest)
    },
    destroy: player.destroy,
  }
}
