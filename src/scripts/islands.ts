// Loads the script of an animation only when its element comes into view.
// An element opts in with data-island="<name>". Visitors who asked for reduced
// motion keep the static picture: nothing is downloaded for them.
type Island = { mount: (element: never) => unknown }

const loaders: Record<string, () => Promise<Island>> = {
  lens: () => import('./lens'),
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

if (!reducedMotion && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        const name = (entry.target as HTMLElement | SVGElement).dataset.island ?? ''
        loaders[name]?.().then((island) => island.mount(entry.target as never))
      }
    },
    { rootMargin: '200px' },
  )
  document.querySelectorAll('[data-island]').forEach((element) => observer.observe(element))
}
