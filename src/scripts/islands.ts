// Loads the script of an animation only when its element comes into view.
// An element opts in with data-island="<name>".
//
// Visitors who asked for reduced motion keep the static picture of anything that
// moves: nothing is downloaded for it. An effect that only changes colours still
// loads, and is told to skip its transitions.
type Island = { mount: (element: never, options: { motion: boolean }) => unknown }

const loaders: Record<string, { load: () => Promise<Island>; moves: boolean }> = {
  lens: { load: () => import('./lens'), moves: true },
  tokens: { load: () => import('./tokens'), moves: false },
  pipeline: { load: () => import('./pipeline'), moves: true },
  wbalance: { load: () => import('./wbalance'), moves: true },
}

const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        const name = (entry.target as HTMLElement | SVGElement).dataset.island ?? ''
        loaders[name]?.load().then((island) => island.mount(entry.target as never, { motion }))
      }
    },
    { rootMargin: '200px' },
  )
  document.querySelectorAll<HTMLElement | SVGElement>('[data-island]').forEach((element) => {
    const loader = loaders[element.dataset.island ?? '']
    if (loader && (motion || !loader.moves)) observer.observe(element)
  })
}
