// @ts-check
/**
 * An agent's face wherever it appears outside the builder: the home list,
 * library cards, the team bench and the office.
 *
 * It is the agent's emoji (data/emojis.js), the same one its character sheet
 * shows and its AGENT.md carries in the frontmatter, so the face someone rolled
 * while creating the agent is the one they find on every other screen.
 *
 * Decorative: the agent's name is always written right beside it.
 */

import { h } from '../lib/dom.js'
import { emojiOrDefault } from '../data/emojis.js'

/**
 * @param {string | undefined} emoji
 * @param {number} [size] Edge of the disc, in CSS pixels.
 * @returns {HTMLSpanElement}
 */
export function avatarArt(emoji, size = 96) {
  return h(
    'span',
    {
      class: 'avatar-art',
      'aria-hidden': 'true',
      style: {
        width: `${size}px`,
        height: `${size}px`,
        fontSize: `${Math.round(size * 0.56)}px`,
      },
    },
    emojiOrDefault(emoji)
  )
}
