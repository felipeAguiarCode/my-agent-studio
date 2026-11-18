// @ts-check
/**
 * Confetti, for the moment a mission is complete.
 *
 * Pure decoration: hidden from assistive technology (the toast that goes with it
 * is what gets announced), gone after two seconds, and never drawn at all for
 * someone who asked the system for reduced motion. The pieces are a CSS
 * animation, so even a leftover would be caught by the global reduced-motion
 * rule, but there is no reason to build them in the first place.
 */

import { h } from '../lib/dom.js'
import { prefersReducedMotion } from './flip.js'

const COLORS = ['#7C3AED', '#FFD15C', '#39D7DF', '#FF94AD', '#A0EF9E', '#FCAF45']
const PIECES = 42
const LIFETIME_MS = 2200

/** @returns {void} */
export function confetti() {
  if (prefersReducedMotion()) return

  const layer = h(
    'div',
    { class: 'confetti', 'aria-hidden': 'true' },
    ...Array.from({ length: PIECES }, (_, index) =>
      h('i', {
        class: 'confetti__piece',
        style: {
          left: `${Math.random() * 100}vw`,
          background: COLORS[index % COLORS.length],
          animationDelay: `${Math.random() * 0.42}s`,
          animationDuration: `${0.9 + Math.random() * 0.75}s`,
        },
      })
    )
  )

  document.body.append(layer)
  setTimeout(() => layer.remove(), LIFETIME_MS)
}
