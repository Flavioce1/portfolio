// 2D ray tracing through a biconvex lens.
//
// Pure functions, no DOM: the same code draws the static picture at build time
// and moves the rays in the browser. Units are those of the SVG viewBox.
// The y axis points down, as in SVG. Nothing below depends on that.

export type Vec = { x: number; y: number }

export type Lens = {
  /** Center of the lens. */
  cx: number
  cy: number
  /** Radius of curvature, the same for both faces. */
  radius: number
  /** Half of the lens height. */
  aperture: number
  /** Thickness left at the top and bottom edges. */
  edge: number
  /** Refractive index of the glass. The surrounding medium is air (1). */
  index: number
}

export type Bench = {
  width: number
  height: number
  lens: Lens
  /** Number of incoming rays, parallel to the axis. */
  rays: number
  /** The rays cover the band [axisY - spread, axisY + spread]. */
  axisY: number
  spread: number
}

/**
 * Snell's law in vector form.
 * `dir` is the unit direction of the incoming ray. `normal` is the unit normal
 * of the surface, pointing back towards the side the ray comes from.
 * `eta` is n1 / n2. Returns the refracted unit direction, or null when the ray
 * is totally reflected (only possible when leaving the denser medium).
 */
export function refract(dir: Vec, normal: Vec, eta: number): Vec | null {
  const cosI = -(dir.x * normal.x + dir.y * normal.y)
  const sin2T = eta * eta * (1 - cosI * cosI)
  if (sin2T > 1) return null
  const k = eta * cosI - Math.sqrt(1 - sin2T)
  return { x: eta * dir.x + k * normal.x, y: eta * dir.y + k * normal.y }
}

/** Sag of a face: how far its center bulges beyond its edge. */
function sag(lens: Lens): number {
  return lens.radius - Math.sqrt(lens.radius ** 2 - lens.aperture ** 2)
}

/** Thickness of the lens on its axis. */
export function centerThickness(lens: Lens): number {
  return 2 * sag(lens) + lens.edge
}

/** Centers of the two circles that carry the left and right faces. */
function faceCenters(lens: Lens): [Vec, Vec] {
  const half = centerThickness(lens) / 2
  return [
    { x: lens.cx - half + lens.radius, y: lens.cy },
    { x: lens.cx + half - lens.radius, y: lens.cy },
  ]
}

/**
 * Distance along the ray to a circle. A ray that crosses a circle meets it
 * twice: `far` picks the second meeting point instead of the first.
 */
function hitCircle(from: Vec, dir: Vec, center: Vec, radius: number, far: boolean): number | null {
  const ox = from.x - center.x
  const oy = from.y - center.y
  const b = ox * dir.x + oy * dir.y
  const disc = b * b - (ox * ox + oy * oy - radius * radius)
  if (disc < 0) return null
  const t = -b + (far ? 1 : -1) * Math.sqrt(disc)
  return t > 0 ? t : null
}

/** Extends a ray until it leaves the bench on the right. */
function toRightEdge(from: Vec, dir: Vec, width: number): Vec {
  if (dir.x <= 0) return from
  const t = (width - from.x) / dir.x
  return { x: width, y: from.y + t * dir.y }
}

/**
 * Path of one ray that enters from the left, parallel to the axis, at height y.
 * The result is a list of points: start, entry face, exit face, right edge.
 * A ray that misses the lens goes straight through the bench.
 */
export function traceRay(bench: Bench, y: number): Vec[] {
  const { lens, width } = bench
  const start: Vec = { x: 0, y }
  const dir: Vec = { x: 1, y: 0 }
  const [c1, c2] = faceCenters(lens)

  // First face: air to glass.
  const t1 = hitCircle(start, dir, c1, lens.radius, false)
  if (t1 === null) return [start, { x: width, y }]
  const p1: Vec = { x: start.x + t1 * dir.x, y: start.y + t1 * dir.y }
  if (Math.abs(p1.y - lens.cy) > lens.aperture) return [start, { x: width, y }]
  const n1: Vec = { x: (p1.x - c1.x) / lens.radius, y: (p1.y - c1.y) / lens.radius }
  const inside = refract(dir, n1, 1 / lens.index)
  if (inside === null) return [start, p1]

  // Second face: glass to air. The normal must face the incoming ray, so it points inwards.
  const t2 = hitCircle(p1, inside, c2, lens.radius, true)
  if (t2 === null) return [start, p1]
  const p2: Vec = { x: p1.x + t2 * inside.x, y: p1.y + t2 * inside.y }
  if (Math.abs(p2.y - lens.cy) > lens.aperture) return [start, p1, p2]
  const n2: Vec = { x: (c2.x - p2.x) / lens.radius, y: (c2.y - p2.y) / lens.radius }
  const out = refract(inside, n2, lens.index)
  if (out === null) return [start, p1, p2]

  return [start, p1, p2, toRightEdge(p2, out, width)]
}

/** Heights of the incoming rays, spread evenly around the axis of the bench. */
export function rayHeights(bench: Bench): number[] {
  const { rays, axisY, spread } = bench
  if (rays <= 1) return [axisY]
  return Array.from({ length: rays }, (_, i) => axisY - spread + (2 * spread * i) / (rays - 1))
}

export function traceBench(bench: Bench): Vec[][] {
  return rayHeights(bench).map((y) => traceRay(bench, y))
}

/**
 * Where the ray that enters at height y crosses the axis of the lens, as a
 * distance from the right vertex of the lens (the "back focal distance").
 */
export function backFocalDistance(bench: Bench, y: number): number | null {
  const path = traceRay(bench, y)
  if (path.length < 4) return null
  const [, , exit, end] = path
  if (end.y === exit.y) return null
  const t = (bench.lens.cy - exit.y) / (end.y - exit.y)
  const crossX = exit.x + t * (end.x - exit.x)
  return crossX - (bench.lens.cx + centerThickness(bench.lens) / 2)
}

/**
 * The same distance from the thick-lens formula, valid for rays close to the
 * axis: 1/f = (n-1) [1/R1 - 1/R2 + (n-1) d / (n R1 R2)], with R1 = R, R2 = -R.
 */
export function paraxialBackFocalDistance(lens: Lens): number {
  const { radius: r, index: n } = lens
  const d = centerThickness(lens)
  const power = (n - 1) * (2 / r - ((n - 1) * d) / (n * r * r))
  const focal = 1 / power
  return focal * (1 - ((n - 1) * d) / (n * r))
}

const round = (value: number) => Math.round(value * 100) / 100

/** SVG path of the lens outline. */
export function lensOutline(lens: Lens): string {
  const { cx, cy, radius: r, aperture: h } = lens
  const half = lens.edge / 2
  const top = round(cy - h)
  const bottom = round(cy + h)
  const left = round(cx - half)
  const right = round(cx + half)
  return (
    `M${left} ${top}A${r} ${r} 0 0 0 ${left} ${bottom}` +
    `L${right} ${bottom}A${r} ${r} 0 0 0 ${right} ${top}Z`
  )
}

/** Value of the `points` attribute of an SVG polyline. */
export function toPoints(path: Vec[]): string {
  return path.map((p) => `${round(p.x)},${round(p.y)}`).join(' ')
}
