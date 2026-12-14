import { describe, expect, it } from 'vitest'
import { FLOW, layout, length, packetsAt, pointAt, VIEW, type Node, type Point } from './pipeline'

const steps = (...labels: string[]) => labels.map((label) => ({ label }))
const inside = ([x, y]: Point, node: Node) =>
  Math.abs(x - node.x) <= node.width / 2 && Math.abs(y - node.y) <= node.height / 2

describe('layout', () => {
  it('keeps every box inside the picture, without overlap', () => {
    for (const labels of [
      ['a', 'b'],
      ['prescription', 'calculator', 'category'],
      ['prescription', 'prescription', 'prescription', 'prescription'],
      ['sensors', 'engine', 'facts only', 'LLM', 'voice'],
      ['one', 'two', 'three', 'four', 'five', 'six'],
    ]) {
      const { nodes } = layout(steps(...labels))
      for (const node of nodes) {
        expect(node.x - node.width / 2).toBeGreaterThanOrEqual(0)
        expect(node.x + node.width / 2).toBeLessThanOrEqual(VIEW.width)
        expect(node.y - node.height / 2).toBeGreaterThanOrEqual(0)
        expect(node.y + node.height / 2).toBeLessThanOrEqual(VIEW.height)
      }
      for (const a of nodes) {
        for (const b of nodes) {
          if (a === b || a.y !== b.y) continue
          expect(Math.abs(a.x - b.x)).toBeGreaterThan((a.width + b.width) / 2)
        }
      }
    }
  })

  it('makes each box wide enough for its label', () => {
    const { nodes } = layout(steps('LLM', 'prescription'))
    expect(nodes[1]!.width).toBeGreaterThan(nodes[0]!.width)
    // 12 characters of 8.5px monospace are 61.2 units wide.
    expect(nodes[1]!.width).toBeGreaterThan(61.2)
  })

  it('draws one arrow between each pair of steps, all horizontal or vertical', () => {
    const { nodes, edges } = layout(steps('one', 'two', 'three', 'four', 'five'))
    expect(edges).toHaveLength(nodes.length - 1)
    for (const { from, to } of edges) {
      expect(from[0] === to[0] || from[1] === to[1]).toBe(true)
      expect(length([from, to])).toBeGreaterThan(0)
    }
  })

  it('starts and ends the arrow of a turn on the two boxes it links', () => {
    const { nodes, edges } = layout(steps('sensors', 'engine', 'facts only', 'LLM', 'voice'))
    const turn = edges[2]!
    expect(turn.from[0]).toBe(turn.to[0])
    expect(inside([turn.from[0], nodes[2]!.y], nodes[2]!)).toBe(true)
    expect(inside([turn.to[0], nodes[3]!.y], nodes[3]!)).toBe(true)
  })

  it('runs the track through every box, in order', () => {
    const { nodes, track } = layout(steps('one', 'two', 'three', 'four', 'five', 'six'))
    expect(track).toHaveLength(nodes.length)
    track.forEach((point, i) => expect(inside(point, nodes[i]!)).toBe(true))
  })

  it('puts the gate on the track, inside the box of the gate step', () => {
    const { nodes, track, gate } = layout([
      { label: 'sensors' },
      { label: 'engine' },
      { label: 'facts only', gate: true },
      { label: 'LLM' },
      { label: 'voice' },
    ])
    expect(gate).not.toBeNull()
    expect(inside(pointAt(track, gate!), nodes[2]!)).toBe(true)
    expect(layout(steps('a', 'b')).gate).toBeNull()
  })
})

describe('pointAt', () => {
  const line: Point[] = [
    [0, 0],
    [10, 0],
    [10, 20],
  ]
  it('follows the segments', () => {
    expect(pointAt(line, 0)).toEqual([0, 0])
    expect(pointAt(line, 4)).toEqual([4, 0])
    expect(pointAt(line, 15)).toEqual([10, 5])
  })
  it('stops at both ends', () => {
    expect(pointAt(line, -3)).toEqual([0, 0])
    expect(pointAt(line, 99)).toEqual([10, 20])
  })
})

describe('packetsAt', () => {
  const track: Point[] = [
    [0, 0],
    [300, 0],
  ]

  it('fills the track from the first frame, one packet per gap', () => {
    const packets = packetsAt({ gap: 30, keep: 3 }, track, null, 0)
    expect(packets).toHaveLength(11)
    expect(packets.every((packet) => packet.passed)).toBe(true)
  })

  it('moves every packet by the distance travelled', () => {
    const xs = (travelled: number) =>
      packetsAt(FLOW, track, null, travelled)
        .map((packet) => packet.x)
        .sort((a, b) => a - b)
    // Packets that are on the track in both frames have moved 7 units to the right.
    const before = xs(100).filter((x) => x + 7 <= 300)
    const after = xs(107).filter((x) => x >= 7)
    expect(after).toHaveLength(before.length)
    after.forEach((x, i) => expect(x).toBeCloseTo(before[i]! + 7))
  })

  it('lets one packet in `keep` through the gate', () => {
    const flow = { gap: 10, keep: 4 }
    const gate = 100
    // Count over a whole number of cycles so the phase does not matter.
    let before = 0
    let after = 0
    for (let travelled = 0; travelled < 400; travelled += 1) {
      for (const packet of packetsAt(flow, track, gate, travelled)) {
        if (packet.passed) after++
        else before++
      }
    }
    // 100 units before the gate, 200 after: twice the length, a quarter of the packets.
    expect(after / before).toBeCloseTo((200 / 100) * (1 / 4), 1)
  })

  it('never shows a packet that has not passed on the far side of the gate', () => {
    for (let travelled = 0; travelled < 200; travelled += 3) {
      for (const packet of packetsAt(FLOW, track, 120, travelled)) {
        expect(packet.passed).toBe(packet.x >= 120)
      }
    }
  })

  it('lets everything through when keep is 1', () => {
    expect(packetsAt({ gap: 30, keep: 1 }, track, 150, 0)).toHaveLength(11)
  })
})
