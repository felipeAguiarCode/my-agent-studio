// @ts-check
/**
 * An agent's character, drawn from its class's sprite sheet.
 *
 * Each sheet is twelve square frames in a row (see POSES in data/avatars.js), so
 * one element shows one pose by sizing the sheet to twelve times its own width
 * and sliding it along. Changing pose or class is a style change on the same
 * element, which is what lets the builder swap a pose without rebuilding the
 * stage around it.
 *
 * The frames are pixel art upscaled with nearest neighbour, and they are drawn
 * with `image-rendering: pixelated` for the same reason: smoothing them at any
 * size other than 270px would blur every edge the art depends on.
 */

import { h } from '../lib/dom.js'
import { POSES, getAvatar, getPose } from '../data/avatars.js'

/**
 * @typedef {Object} CharacterOptions
 * @property {number} [size] Edge of the square, in CSS pixels. Defaults to 96.
 * @property {import('../data/avatars.js').PoseId} [pose] Defaults to idle.
 * @property {string} [label] When given, the sprite is an image with this name.
 *   Without one it is decoration, because the agent's name is almost always
 *   written right next to it.
 * @property {boolean} [bob] Breathe in place. CSS, so reduced motion stops it.
 * @property {string} [class] Extra classes.
 */

/**
 * @param {string | undefined} avatarId
 * @param {CharacterOptions} [options]
 * @returns {HTMLSpanElement}
 */
export function characterSprite(avatarId, options = {}) {
  const size = options.size ?? 96
  const classes = ['character', options.bob ? 'character--bob' : '', options.class ?? '']
    .filter(Boolean)
    .join(' ')

  const el = h('span', {
    class: classes,
    role: options.label ? 'img' : null,
    'aria-label': options.label ?? null,
    'aria-hidden': options.label ? null : 'true',
    style: { width: `${size}px`, height: `${size}px` },
  })

  setCharacter(el, avatarId)
  setPose(el, options.pose ?? 'idle')
  return el
}

/**
 * @param {HTMLElement} el A sprite made by characterSprite.
 * @param {string | undefined} avatarId
 * @returns {void}
 */
export function setCharacter(el, avatarId) {
  const avatar = getAvatar(avatarId)
  el.dataset.avatar = avatar.id
  el.style.backgroundImage = `url("${avatar.sprite}")`
}

/**
 * @param {HTMLElement} el A sprite made by characterSprite.
 * @param {import('../data/avatars.js').PoseId} pose
 * @returns {void}
 */
export function setPose(el, pose) {
  const index = POSES.indexOf(getPose(pose))
  el.dataset.pose = POSES[index].id
  el.style.backgroundPosition = `${(index / (POSES.length - 1)) * 100}% center`
}
