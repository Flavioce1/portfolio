// Project thumbnails: where the steps of a pipeline go, and where its packets are.
// Pure functions: the same code draws the still picture at build time and moves the
// packets in the browser (src/scripts/pipeline.ts).

export type Point = [x: number, y: number]

export interface Step {
  label: string
  /** A gate filters the data: only some packets come out of it. */
  gate?: boolean
}

/** A step once placed. `x` and `y` are the centre of its box. */
export interface Node extends Step {
  x: number
  y: number
  width: number
  height: number
}

export interface Layout {
  nodes: Node[]
  /** One arrow per pair of consecutive steps, from border to border. */
  edges: { from: Point; to: Point }[]
  /** The line the packets follow. Each of its points lies inside the box of a step. */
  track: Point[]
  /** Distance along the track at which the gate filters, or null without a gate. */
  gate: number | null
}

export const VIEW = { width: 240, height: 150 }
export const NODE_HEIGHT = 26

const MARGIN = 8
const PER_ROW = 3
// Labels are set in 8.5px monospace: every character is 0.6 em wide.
const CHAR_WIDTH = 5.1
const PADDING = 12
const MIN_WIDTH = 34

/**
 * Places the steps on a "snake": left to right, then back right to left on the next row.
 * Each box fits its label and each row spans the full width, so the arrows between the
 * boxes are as long as the labels allow.
 */
export function layout(steps: Step[]): Layout {
  const rows: Step[][] = []
  for (let i = 0; i < steps.length; i += PER_ROW) rows.push(steps.slice(i, i + PER_ROW))
  const rowHeight = VIEW.height / rows.length
  const widthOf = (step: Step) => Math.max(MIN_WIDTH, step.label.length * CHAR_WIDTH + PADDING)

  const placed: Node[][] = rows.map((row, r) => {
    const widths = row.map(widthOf)
    const free = VIEW.width - 2 * MARGIN - widths.reduce((sum, width) => sum + width, 0)
    const gap = row.length > 1 ? free / (row.length - 1) : 0
    // Odd rows run right to left, starting under the last box of the row above.
    const reversed = r % 2 === 1
    let cursor = MARGIN
    return row.map((step, i) => {
      const width = widths[i]!
      const left = reversed ? VIEW.width - cursor - width : cursor
      cursor += width + gap
      return { ...step, x: left + width / 2, y: rowHeight * (r + 0.5), width, height: NODE_HEIGHT }
    })
  })

  const nodes = placed.flat()
  // The track goes through one point per step: its centre, or the corner of a turn.
  const track: Point[] = nodes.map((node) => [node.x, node.y])
  const edges: Layout['edges'] = []
  let index = 0
  placed.forEach((row, r) => {
    const direction = r % 2 === 1 ? -1 : 1
    row.forEach((node, i) => {
      const next = row[i + 1]
      if (!next) return
      edges.push({
        from: [node.x + (direction * node.width) / 2, node.y],
        to: [next.x - (direction * next.width) / 2, next.y],
      })
    })
    index += row.length
    const below = placed[r + 1]
    if (!below) return
    // The turn: both boxes touch the same side, and the arrow goes down through the
    // middle of the narrower one, so it starts and ends on a box.
    const last = row.at(-1)!
    const first = below[0]!
    const half = Math.min(last.width, first.width) / 2
    const x = direction === 1 ? VIEW.width - MARGIN - half : MARGIN + half
    track[index - 1] = [x, last.y]
    track[index] = [x, first.y]
    edges.push({ from: [x, last.y + NODE_HEIGHT / 2], to: [x, first.y - NODE_HEIGHT / 2] })
  })

  const gateIndex = nodes.findIndex((node) => node.gate)
  const gate = gateIndex === -1 ? null : length(track.slice(0, gateIndex + 1))
  return { nodes, edges, track, gate }
}

/** Length of a line made of straight segments. */
export function length(points: Point[]): number {
  let total = 0
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1])
  }
  return total
}

/** The point at a given distance from the start of a line. */
export function pointAt(points: Point[], distance: number): Point {
  let left = Math.max(0, distance)
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1]!
    const [x2, y2] = points[i]!
    const segment = Math.hypot(x2 - x1, y2 - y1)
    if (left <= segment && segment > 0) {
      const t = left / segment
      return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]
    }
    left -= segment
  }
  return points.at(-1)!
}

export interface Flow {
  /** Distance between two packets, in viewBox units. */
  gap: number
  /** One packet in `keep` comes out of the gate. */
  keep: number
}

export const FLOW: Flow = { gap: 30, keep: 3 }
/** Distance already travelled in the still picture: the first frame of the animation. */
export const START = 12

export interface Packet {
  x: number
  y: number
  /** False before the gate, true once through it (always true without a gate). */
  passed: boolean
}

/**
 * The packets on the track once the stream has moved by `travelled` units.
 * Packets are numbered: packet k is `travelled - k * gap` from the start. The stream has
 * no beginning, so the track is already full at `travelled = 0`.
 */
export function packetsAt(flow: Flow, track: Point[], gate: number | null, travelled: number): Packet[] {
  const total = length(track)
  const packets: Packet[] = []
  const first = Math.ceil((travelled - total) / flow.gap)
  const last = Math.floor(travelled / flow.gap)
  for (let k = first; k <= last; k++) {
    const distance = travelled - k * flow.gap
    const passed = gate === null || distance >= gate
    // The gate lets through packets 0, keep, 2 * keep…, and stops the others.
    if (gate !== null && passed && ((k % flow.keep) + flow.keep) % flow.keep !== 0) continue
    const [x, y] = pointAt(track, distance)
    packets.push({ x, y, passed })
  }
  return packets
}
