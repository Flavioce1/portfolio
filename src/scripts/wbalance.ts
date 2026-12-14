// Scrolls the chart of <WBalanceThumb />.
// The model and the drawing are in src/lib/wbalance.ts, and when the chart runs is decided
// in ./playback.ts. This file links the two.
import { chart, cpLine, DEMO, ride, type Rider } from '../lib/wbalance'
import { playback, type PlaybackSettings } from './playback'

export type WBalanceSettings = PlaybackSettings &
  Partial<Rider> & {
    /** Seconds of ride per second of animation. */
    scale?: number
    /** Seconds of ride shown across the chart. */
    span?: number
  }

export type WBalanceControls = {
  set(settings: WBalanceSettings): void
  /** Lowest and highest balance of the lap, as shares of W′. */
  range(): [low: number, high: number]
  destroy(): void
}

export function mount(svg: SVGSVGElement, options: { motion?: boolean } = {}): WBalanceControls {
  const part = <T extends SVGElement>(name: string) => svg.querySelector<T>(`.${name}`)!
  const parts = {
    power: part('power'),
    spent: part('spent'),
    balance: part('balance'),
    reserve: part('reserve'),
    cp: part('cp'),
    cpLabel: part('cp-label'),
    nowPower: part('now-power'),
    nowBalance: part('now-balance'),
  }

  const rider = { ...DEMO.rider }
  let scale = DEMO.scale
  let span = DEMO.span
  let lap = ride(rider, DEMO.segments)
  let t = DEMO.start

  function draw() {
    const { power, spent, balance, reserve, now } = chart(lap, t, span)
    parts.power.setAttribute('d', power)
    parts.spent.setAttribute('d', spent)
    parts.balance.setAttribute('d', balance)
    parts.reserve.setAttribute('d', reserve)
    parts.nowPower.setAttribute('cy', String(now.power))
    parts.nowBalance.setAttribute('cy', String(now.balance))
  }

  const player = playback(svg, options.motion ?? true, (seconds) => {
    t = (t + scale * seconds) % lap.period
    draw()
  })

  return {
    set({ cp, wPrime, scale: nextScale, span: nextSpan, ...rest }) {
      if (nextScale !== undefined) scale = nextScale
      if (nextSpan !== undefined) span = nextSpan
      if (cp !== undefined || wPrime !== undefined) {
        rider.cp = cp ?? rider.cp
        rider.wPrime = wPrime ?? rider.wPrime
        lap = ride(rider, DEMO.segments)
        const y = String(cpLine(rider))
        parts.cp.setAttribute('y1', y)
        parts.cp.setAttribute('y2', y)
        parts.cpLabel.setAttribute('y', y)
      }
      draw()
      player.set(rest)
    },
    range() {
      const shares = lap.balance.map((balance) => balance / rider.wPrime)
      return [Math.min(...shares), Math.max(...shares)]
    },
    destroy: player.destroy,
  }
}
