// Shows how a language model splits a piece of text, while the pointer is over it.
// The token list comes from data-tokens, written at build time by Tokens.astro.
// Outside of a hover the element holds its plain text, exactly as the page shipped it.
type Token = [text: string, ids: number[]]

export type TokenSettings = {
  /** Delay between two pieces lighting up, in ms. */
  step?: number
  /** Strength of the background colour, in percent. */
  tint?: number
  /** How long the tokens stay visible after a tap, in ms. */
  hold?: number
  /** Keeps the tokens visible without a pointer. Used by /lab. */
  pinned?: boolean
}

const HUES = 4 // --tok-0 to --tok-3, defined in global.css
const FADE_MS = 180
const INTENT_MS = 90 // a pointer that only passes over the text shows nothing

export function mount(element: HTMLElement, { motion = true }: { motion?: boolean } = {}) {
  const settings = { step: 45, tint: 20, hold: 2600, pinned: false }
  let tokens: Token[] = JSON.parse(element.dataset.tokens ?? '[]')
  let text = (element.textContent ?? '').trim()
  let timer = 0

  element.style.setProperty('--fade', `${FADE_MS}ms`)

  function split() {
    const pieces = tokens.map(([piece], index) => {
      const span = document.createElement('span')
      span.className = 'tk'
      span.style.setProperty('--tk', `var(--tok-${index % HUES})`)
      span.style.setProperty('--i', String(index))
      span.textContent = piece
      return span
    })

    // The IDs, in the same order and colours as the pieces. Hidden from screen readers.
    const ids = document.createElement('span')
    ids.className = 'ids'
    ids.setAttribute('aria-hidden', 'true')
    tokens.forEach(([, tokenIds], index) => {
      const span = document.createElement('span')
      span.style.setProperty('--tk', `var(--tok-${index % HUES})`)
      span.textContent = tokenIds.join('+')
      ids.append(span, ' ')
    })
    const encoding = document.createElement('span')
    encoding.className = 'enc'
    encoding.textContent = `· ${element.dataset.encoding ?? ''}`
    ids.append(encoding)

    element.replaceChildren(...pieces, ids)
  }

  function selectionInside() {
    const selection = document.getSelection()
    return !!selection && !selection.isCollapsed && selection.containsNode(element, true)
  }

  function restore() {
    // Leave the pieces in place while the visitor is selecting them: swapping the
    // text back would drop the selection. Without the colours they look the same.
    if (element.classList.contains('on') || selectionInside()) return
    element.textContent = text
  }

  function show() {
    window.clearTimeout(timer)
    if (!element.querySelector('.tk')) split()
    void element.offsetWidth // lets the browser see the "off" state before the transition
    element.classList.add('on')
  }

  function hide() {
    window.clearTimeout(timer)
    if (settings.pinned) return
    element.classList.remove('on')
    timer = window.setTimeout(restore, motion ? FADE_MS + 20 : 0)
  }

  function onEnter(event: PointerEvent) {
    if (event.pointerType === 'touch') return
    window.clearTimeout(timer)
    timer = window.setTimeout(show, INTENT_MS)
  }
  function onLeave(event: PointerEvent) {
    if (event.pointerType !== 'touch') hide()
  }
  // No hover on a touch screen: a tap shows the tokens for a moment. Listening to the
  // end of the touch leaves scrolling alone: a finger that drags never gets there.
  function onTap(event: PointerEvent) {
    if (event.pointerType !== 'touch') return
    show()
    timer = window.setTimeout(hide, settings.hold)
  }

  element.addEventListener('pointerenter', onEnter)
  element.addEventListener('pointerleave', onLeave)
  element.addEventListener('pointerup', onTap)

  function apply() {
    element.style.setProperty('--step', `${settings.step}ms`)
    element.style.setProperty('--tint', `${settings.tint}%`)
    if (settings.pinned) show()
    else if (!element.matches(':hover')) hide()
  }

  return {
    set(next: TokenSettings) {
      Object.assign(settings, next)
      apply()
    },
    /** Replaces the text and its tokens. Used by /lab for free text. */
    update(nextText: string, nextTokens: Token[]) {
      text = nextText
      tokens = nextTokens
      const visible = element.classList.contains('on')
      element.textContent = text
      if (visible) show()
    },
    destroy() {
      window.clearTimeout(timer)
      element.removeEventListener('pointerenter', onEnter)
      element.removeEventListener('pointerleave', onLeave)
      element.removeEventListener('pointerup', onTap)
      element.classList.remove('on')
      element.textContent = text
    },
  }
}
