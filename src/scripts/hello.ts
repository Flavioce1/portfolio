// A note for whoever opens the browser console.
const lens = ['──────(  )──╲', '──────(  )───●  From lenses to LLMs', '──────(  )──╱'].join('\n')

console.log(
  `%c${lens}%c

You opened the console, so here is how this page works.

· Static HTML built with Astro. Each animation fetches its script when it scrolls into view.
· The lens bends every ray twice with Snell's law, once per face.
· The token IDs shown on hover are real: o200k_base, computed when the site is built.
· The W′ chart runs the update rule of Borduro's engine, on a made-up ride.

Each animation with its settings: ${location.origin}/lab/
Source: https://github.com/Flavioce1/portfolio
Cmd+K or Ctrl+K opens the command palette.`,
  'font: 13px ui-monospace, Menlo, monospace; line-height: 1.25',
  'font: 12px ui-monospace, Menlo, monospace',
)
