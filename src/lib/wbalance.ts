// W′ balance: the energy reserve of a cyclist above critical power (CP).
// The update rule is the one Borduro uses in its engine (src/engine/wBalance.ts in that
// repository): the reserve drains above CP and recovers below it, following Skiba's
// differential model. Pure functions: the same code draws the still picture at build time
// and scrolls the chart in the browser (src/scripts/wbalance.ts).

export interface Rider {
  /** Critical power, in watts. */
  cp: number
  /** W′, the reserve above CP, in joules. */
  wPrime: number
}

/** The balance after holding `power` watts for `dt` seconds. It can go below zero. */
export function update(balance: number, power: number, dt: number, rider: Rider): number {
  const { cp, wPrime } = rider
  if (power > cp) return balance - (power - cp) * dt
  // The further below CP, the faster the recovery.
  const tau = 546 * Math.exp(-0.01 * (cp - power)) + 316
  return Math.min(wPrime, balance + ((wPrime - balance) / tau) * dt)
}

/** A stretch of the ride at constant power. */
export type Segment = [seconds: number, watts: number]

/** A ride that repeats: the power of one lap, and the balance at each second of it. */
export interface Ride {
  rider: Rider
  segments: Segment[]
  /** Length of one lap, in seconds. */
  period: number
  /** Balance in joules at second 0, 1, 2… of a lap, once the laps repeat exactly. */
  balance: number[]
}

/** The power at time `t`, in seconds since the start of a lap. */
export function powerAt(segments: Segment[], period: number, t: number): number {
  let left = ((t % period) + period) % period
  for (const [seconds, watts] of segments) {
    if (left < seconds) return watts
    left -= seconds
  }
  return segments.at(-1)![1]
}

/**
 * Rides the same lap again and again until the balance at the end of a lap equals the
 * balance at its start. From then on the chart can loop without a jump.
 */
export function ride(rider: Rider, segments: Segment[]): Ride {
  const period = segments.reduce((sum, [seconds]) => sum + seconds, 0)
  let start = rider.wPrime
  let balance: number[] = []
  for (let lap = 0; lap < 200; lap++) {
    balance = [start]
    for (let second = 0; second < period; second++) {
      balance.push(update(balance[second]!, powerAt(segments, period, second), 1, rider))
    }
    const end = balance.pop()!
    const settled = Math.abs(end - start) < 0.5
    start = end
    if (settled) break
  }
  return { rider, segments, period, balance }
}

/** The balance at any time, read from the lap and interpolated between two seconds. */
export function balanceAt({ balance, period }: Ride, t: number): number {
  const position = ((t % period) + period) % period
  const second = Math.floor(position)
  const next = balance[(second + 1) % period]!
  return balance[second]! + (next - balance[second]!) * (position - second)
}

/**
 * What the thumbnail shows. Nothing here is a measurement: the rider is the made-up rider
 * of the example in Borduro's design notes, and the lap is made up for this chart
 * (two efforts above CP, long stretches below it).
 */
export const DEMO = {
  rider: { cp: 260, wPrime: 18_000 } satisfies Rider,
  segments: [
    [100, 185],
    [140, 150],
    [70, 365],
    [130, 140],
    [200, 190],
    [30, 410],
    [110, 150],
    [120, 185],
  ] satisfies Segment[],
  /** Seconds of ride shown across the chart. */
  span: 600,
  /** Time of the still picture: both efforts are in view, the second one just over. */
  start: 760,
  /** Seconds of ride per second of animation. */
  scale: 90,
}

// The chart: power on top, with CP as a dashed line, and the balance below.
export const VIEW = { width: 240, height: 150 }
/** Left and right edges of the plot. The labels sit on the left of it. */
export const PLOT = { left: 36, right: 232 }
const POWER = { top: 12, bottom: 70, min: 140, max: 440 }
const BALANCE = { top: 92, bottom: 138 }

export const powerY = (watts: number) =>
  POWER.bottom - ((watts - POWER.min) / (POWER.max - POWER.min)) * (POWER.bottom - POWER.top)
/** `share` is the balance as a share of W′: 1 is full, 0 is empty. */
export const balanceY = (share: number) =>
  BALANCE.bottom - Math.min(1, Math.max(0, share)) * (BALANCE.bottom - BALANCE.top)

export interface Chart {
  /** Power, as a stepped line (SVG path data). */
  power: string
  /** The area between the power line and CP, where power is above CP: the energy spent. */
  spent: string
  /** The balance, as a line (SVG path data). */
  balance: string
  /** The area under the balance line. */
  reserve: string
  /** The latest point of each line, on the right edge. */
  now: { x: number; power: number; balance: number }
}

const round = (value: number) => Math.round(value * 10) / 10

/**
 * The chart of the last `span` seconds of the ride, ending at time `t`.
 * The right edge is "now"; older samples scroll to the left.
 */
export function chart(ride: Ride, t: number, span: number): Chart {
  const { rider, segments, period } = ride
  const from = t - span
  const x = (time: number) => round(PLOT.left + ((time - from) / span) * (PLOT.right - PLOT.left))
  const cpY = round(powerY(rider.cp))

  // Find the segment that contains `from`, then walk the segments up to `t`.
  let index = 0
  let into = ((from % period) + period) % period
  while (into >= segments[index]![0]) into -= segments[index++]![0]
  let power = ''
  let spent = ''
  let time = from
  while (time < t) {
    const [seconds, watts] = segments[index]!
    const end = Math.min(t, time + seconds - into)
    const y = round(powerY(watts))
    power += power === '' ? `M${x(time)} ${y}` : `V${y}`
    power += `H${x(end)}`
    if (watts > rider.cp) spent += `M${x(time)} ${cpY}V${y}H${x(end)}V${cpY}Z`
    time = end
    into = 0
    index = (index + 1) % segments.length
  }

  // One point of the balance every few seconds, on a grid that scrolls with the ride.
  const STEP = 4
  const times = [from]
  for (let tick = Math.ceil(from / STEP) * STEP; tick < t; tick += STEP) {
    if (tick > from) times.push(tick)
  }
  times.push(t)
  const line = times
    .map((tick) => `${x(tick)} ${round(balanceY(balanceAt(ride, tick) / rider.wPrime))}`)
    .join('L')
  const floor = round(balanceY(0))

  return {
    power,
    spent,
    balance: `M${line}`,
    reserve: `M${x(from)} ${floor}L${line}L${x(t)} ${floor}Z`,
    now: {
      x: x(t),
      power: round(powerY(powerAt(segments, period, t - 1e-6))),
      balance: round(balanceY(balanceAt(ride, t) / rider.wPrime)),
    },
  }
}

/** Where CP is drawn. */
export const cpLine = (rider: Rider) => round(powerY(rider.cp))
/** The two ends of the balance scale: full and empty. */
export const balanceScale = { full: BALANCE.top, empty: BALANCE.bottom }
