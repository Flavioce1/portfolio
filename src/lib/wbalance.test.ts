import { describe, expect, it } from 'vitest'
import { balanceAt, chart, DEMO, PLOT, powerAt, ride, update, type Segment } from './wbalance'

const rider = { cp: 250, wPrime: 20_000 }

describe('update', () => {
  it('spends the work done above CP, joule for joule', () => {
    // 100 W above CP for 30 s is 3 kJ.
    expect(update(20_000, 350, 30, rider)).toBe(17_000)
  })

  it('recovers towards W′ with the time constant of the model', () => {
    // 100 W below CP: tau = 546 * exp(-1) + 316 seconds.
    const tau = 546 * Math.exp(-1) + 316
    expect(update(10_000, 150, 1, rider)).toBeCloseTo(10_000 + 10_000 / tau, 6)
    // At CP exactly, the reserve still recovers, at the slowest rate.
    expect(update(10_000, 250, 1, rider)).toBeCloseTo(10_000 + 10_000 / 862, 6)
  })

  it('recovers faster the further power is below CP', () => {
    const easy = update(5_000, 100, 60, rider)
    const steady = update(5_000, 240, 60, rider)
    expect(easy).toBeGreaterThan(steady)
  })

  it('never goes above W′', () => {
    expect(update(19_999, 0, 3_600, rider)).toBe(20_000)
  })

  it('can go below zero when the effort outlasts the reserve', () => {
    expect(update(1_000, 450, 10, rider)).toBe(-1_000)
  })
})

describe('ride', () => {
  const segments: Segment[] = [
    [120, 180],
    [40, 380],
    [200, 170],
  ]
  const lap = ride(rider, segments)

  it('holds one balance per second of the lap', () => {
    expect(lap.period).toBe(360)
    expect(lap.balance).toHaveLength(360)
  })

  it('ends each lap where it started', () => {
    const end = update(lap.balance[359]!, powerAt(segments, 360, 359), 1, rider)
    expect(end).toBeCloseTo(lap.balance[0]!, 0)
  })

  it('drains during the effort and recovers after it', () => {
    expect(lap.balance[160]!).toBeLessThan(lap.balance[120]!)
    expect(lap.balance[359]!).toBeGreaterThan(lap.balance[160]!)
    // The effort costs 130 W for 40 s.
    expect(lap.balance[120]! - lap.balance[160]!).toBeCloseTo(130 * 40, 6)
  })

  it('reads power and balance at any time, lap after lap', () => {
    expect(powerAt(segments, 360, 130)).toBe(380)
    expect(powerAt(segments, 360, 130 + 360)).toBe(380)
    expect(powerAt(segments, 360, -1)).toBe(170)
    expect(balanceAt(lap, 130.5)).toBeCloseTo((lap.balance[130]! + lap.balance[131]!) / 2, 6)
    expect(balanceAt(lap, 130.5 + 720)).toBeCloseTo(balanceAt(lap, 130.5), 6)
  })
})

describe('the demo ride', () => {
  const lap = ride(DEMO.rider, DEMO.segments)

  it('keeps the reserve between empty and full', () => {
    const shares = lap.balance.map((balance) => balance / DEMO.rider.wPrime)
    expect(Math.min(...shares)).toBeGreaterThan(0.2)
    expect(Math.max(...shares)).toBeLessThan(0.9)
    // The picture needs a visible swing.
    expect(Math.max(...shares) - Math.min(...shares)).toBeGreaterThan(0.3)
  })
})

describe('chart', () => {
  const lap = ride(DEMO.rider, DEMO.segments)

  it('spans the plot from left to right', () => {
    const { power, balance, now } = chart(lap, DEMO.start, DEMO.span)
    expect(power.startsWith(`M${PLOT.left} `)).toBe(true)
    expect(power.endsWith(`H${PLOT.right}`)).toBe(true)
    expect(balance.startsWith(`M${PLOT.left} `)).toBe(true)
    expect(now.x).toBe(PLOT.right)
  })

  it('shades one area per effort above CP in view', () => {
    const count = (t: number) => chart(lap, t, DEMO.span).spent.split('Z').length - 1
    // Both efforts of the lap are in view in the still picture.
    expect(count(DEMO.start)).toBe(2)
    // A window that ends before the first effort and starts after the second one.
    expect(chart(lap, 230, 200).spent).toBe('')
  })

  it('repeats exactly after one lap', () => {
    expect(chart(lap, 123.4 + lap.period, DEMO.span)).toEqual(chart(lap, 123.4, DEMO.span))
  })

  it('puts the latest balance lower after an effort than before it', () => {
    // SVG y grows downwards: a lower reserve is a larger y.
    const before = chart(lap, 240, DEMO.span).now.balance
    const after = chart(lap, 310, DEMO.span).now.balance
    expect(after).toBeGreaterThan(before)
  })
})
