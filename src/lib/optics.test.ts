import { describe, expect, it } from 'vitest'
import { backFocalDistance, paraxialBackFocalDistance, refract, traceRay, type Bench } from './optics'

const bench: Bench = {
  width: 480,
  height: 120,
  lens: { cx: 150, cy: 60, radius: 120, aperture: 42, edge: 2, index: 1.5 },
  rays: 9,
  axisY: 60,
  spread: 30,
}

const degrees = (value: number) => (value * Math.PI) / 180

describe('refract', () => {
  it('follows n1 sin(i) = n2 sin(r) on a flat surface', () => {
    const incidence = degrees(40)
    // Surface along the y axis, ray travelling to the right and downwards.
    const dir = { x: Math.cos(incidence), y: Math.sin(incidence) }
    const out = refract(dir, { x: -1, y: 0 }, 1 / 1.5)
    expect(out).not.toBeNull()
    const refraction = Math.atan2(out!.y, out!.x)
    expect(1.5 * Math.sin(refraction)).toBeCloseTo(Math.sin(incidence), 12)
    expect(Math.hypot(out!.x, out!.y)).toBeCloseTo(1, 12)
  })

  it('does not bend a ray that hits the surface head-on', () => {
    const out = refract({ x: 1, y: 0 }, { x: -1, y: 0 }, 1 / 1.5)
    expect(out).toEqual({ x: 1, y: 0 })
  })

  it('reports total internal reflection beyond the critical angle', () => {
    // Glass to air: the critical angle is asin(1 / 1.5), about 41.8 degrees.
    const at = (angle: number) =>
      refract({ x: Math.cos(degrees(angle)), y: Math.sin(degrees(angle)) }, { x: -1, y: 0 }, 1.5)
    expect(at(41)).not.toBeNull()
    expect(at(43)).toBeNull()
  })
})

describe('traceRay', () => {
  it('leaves the ray on the axis untouched', () => {
    const path = traceRay(bench, bench.lens.cy)
    expect(path.every((point) => Math.abs(point.y - bench.lens.cy) < 1e-9)).toBe(true)
  })

  it('lets a ray that misses the lens go straight through', () => {
    const y = bench.lens.cy + bench.lens.aperture + 5
    expect(traceRay(bench, y)).toEqual([
      { x: 0, y },
      { x: bench.width, y },
    ])
  })

  it('is symmetric about the axis', () => {
    const above = backFocalDistance(bench, bench.lens.cy - 20)
    const below = backFocalDistance(bench, bench.lens.cy + 20)
    expect(above).toBeCloseTo(below!, 9)
  })
})

describe('focus', () => {
  it('matches the thick-lens formula for a ray close to the axis', () => {
    const traced = backFocalDistance(bench, bench.lens.cy + 0.01)
    expect(traced).toBeCloseTo(paraxialBackFocalDistance(bench.lens), 3)
  })

  it('shows spherical aberration: outer rays focus closer to the lens', () => {
    const near = backFocalDistance(bench, bench.lens.cy + 5)!
    const far = backFocalDistance(bench, bench.lens.cy + 30)!
    expect(far).toBeLessThan(near)
  })
})
