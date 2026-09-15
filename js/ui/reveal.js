// @ts-check
/**
 * Scroll reveal — a one-shot entrance for content as it reaches the screen.
 *
 * One mechanism serves both moments the landing page needs. An
 * IntersectionObserver delivers an initial record the moment it starts
 * observing, so everything already above the fold arrives in a single batch and
 * cascades as the opening; everything below it arrives in smaller batches as the
 * reader scrolls. There is deliberately no separate code path for the first
 * frame — a second path would be a second thing to keep in step.
 *
 * Two constraints shaped the rest of this file.
 *
 * The first is that nothing may be left invisible. The rule is written out at
 * the `view-enter` block in css/builder.css: anything that stops the animation
 * clock — a background tab, throttling, an automation runtime — must not be able
 * to strand content. So the hiding is an inline style written by this module,
 * never a stylesheet rule, and it is written only after both capabilities it
 * depends on are confirmed present. Without JS, without an observer, or under
 * reduced motion, the page is simply legible. A timer backstops even that.
 *
 * The second is where the motion lives. This is a one-shot entrance, so it goes
 * through playEnter like every other entrance in the app, and inherits its
 * reduced-motion check — the global CSS rule in base.css reaches CSS animations
 * and cannot reach element.animate().
 */

import { playEnter, prefersReducedMotion } from './flip.js'

/**
 * How long a node may wait hidden before it is handed back regardless.
 *
 * This is the backstop for the case the capability checks cannot see: an
 * observer that exists but never reports, for whatever reason a browser may
 * have. Three seconds is far past any honest reveal and far short of a reader
 * concluding the page is broken.
 */
const SAFETY_MS = 3000

/**
 * The house cadence, shared with the keynote's block cascade.
 *
 * `step` is short on purpose: a cascade says "these belong together and there
 * are several of them", and past about 80ms a reader starts waiting for the last
 * row instead of reading the first. The negative bottom `rootMargin` holds a
 * block back until its top edge is properly inside the scroller rather than
 * firing on the first pixel.
 */
const DEFAULTS = Object.freeze({
  start: 0,
  step: 60,
  distance: 14,
  rootMargin: '0px 0px -8% 0px',
})

/**
 * The delay each member of one batch waits before entering, in reading order.
 *
 * Pure, and exported for the same reason flip.js exports its inversion maths:
 * the arithmetic of a cascade is worth testing without a DOM around it.
 *
 * @param {number} count
 * @param {{ start?: number, step?: number }} [options]
 * @returns {number[]}
 */
export function batchDelays(count, options = {}) {
  const { start = DEFAULTS.start, step = DEFAULTS.step } = options
  return Array.from({ length: Math.max(0, count) }, (_, index) => start + index * step)
}

/**
 * @typedef {Object} RevealOptions
 * @property {number} [start] Lead-in before the first node of a batch.
 * @property {number} [step] Gap between nodes of the same batch.
 * @property {number} [distance] How far each node rises, in pixels.
 * @property {string} [rootMargin]
 */

/**
 * Reveal each node once, the first time it reaches the screen.
 *
 * @param {Iterable<Element>} nodes In reading order — the cascade follows it.
 * @param {RevealOptions} [options]
 * @returns {() => void} Disposer. Safe to call more than once.
 */
export function revealOnScroll(nodes, options = {}) {
  const noop = () => {}

  // Every check comes before anything is hidden, so an environment that cannot
  // run the reveal never enters the state the reveal exists to leave.
  if (prefersReducedMotion()) return noop
  if (typeof IntersectionObserver !== 'function') return noop
  if (typeof requestAnimationFrame !== 'function') return noop
  // playEnter goes straight to element.animate(). Where that does not exist the
  // reveal would throw after the nodes were already hidden, which is the one
  // outcome this module may not produce. puppet.js guards its loops the same way.
  if (typeof Element.prototype.animate !== 'function') return noop

  const { start, step, distance, rootMargin } = { ...DEFAULTS, ...options }

  /** Reading position, so a batch can be ordered however the observer reports it. */
  const order = new Map()
  /** @type {Set<HTMLElement>} */
  const pending = new Set()

  let index = 0
  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) continue
    order.set(node, index)
    pending.add(node)
    node.style.opacity = '0'
    index += 1
  }

  if (pending.size === 0) return noop

  /** @param {HTMLElement} node */
  const show = (node) => node.style.removeProperty('opacity')

  const first = /** @type {HTMLElement | undefined} */ ([...pending][0])

  /** @type {IntersectionObserver | null} */
  let observer = null

  /** @param {IntersectionObserverEntry[]} entries */
  const onIntersect = (entries) => {
    const arrived = entries
      .map((entry) => (entry.isIntersecting ? entry.target : null))
      .filter(
        /** @returns {node is HTMLElement} */
        (node) => node instanceof HTMLElement && pending.has(node)
      )
      .sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))

    const delays = batchDelays(arrived.length, { start, step })

    arrived.forEach((node, position) => {
      pending.delete(node)

      /*
       * playEnter first, then the inline style, and in that order. `fill:
       * 'backwards'` means the animation already holds its opening keyframe
       * through the delay, and a Web Animations API animation outranks an
       * inline style — so the node is never exposed in between. When the
       * animation ends there is no forwards fill, which leaves the resting
       * state to CSS: visible.
       */
      playEnter(node, { delay: delays[position], distance })
      show(node)
      observer?.unobserve(node)
    })
  }

  /*
   * The document does not scroll — #app owns the viewport and .page scrolls
   * inside it — so the scroller is the honest root, and rootMargin is then
   * measured against it rather than against a viewport that still counts the
   * header. Resolving it here rather than at call time is what makes that
   * possible: a view builds its tree detached and main.js attaches it
   * afterwards, so this frame is the first moment `closest` can find anything.
   * A null root (the viewport) is a correct fallback either way, because the
   * intersection rect is clipped by ancestors that hide their overflow.
   */
  const startObserving = () => {
    observer = new IntersectionObserver(onIntersect, {
      root: first?.closest('.page') ?? null,
      rootMargin,
      threshold: 0,
    })
    for (const node of pending) observer.observe(node)
  }

  // Declared before it is assigned, and never reassigned from inside the
  // callback: a frame callback that runs synchronously would otherwise touch
  // the binding while this very initialiser is still evaluating. Cancelling a
  // handle that has already fired is a no-op, so the disposer needs no flag.
  let frame = 0
  frame = requestAnimationFrame(startObserving)

  /*
   * Hands the content back, but leaves the observer connected: playEnter writes
   * its own opacity, so a reveal that arrives late still animates. The backstop
   * costs visibility nothing and costs the animation nothing either.
   */
  const safety = setTimeout(() => {
    for (const node of pending) show(node)
  }, SAFETY_MS)

  return () => {
    cancelAnimationFrame(frame)
    clearTimeout(safety)
    observer?.disconnect()
    observer = null
    for (const node of pending) show(node)
    pending.clear()
  }
}
