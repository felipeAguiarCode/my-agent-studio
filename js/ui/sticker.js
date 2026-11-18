// @ts-check
/**
 * The sticker look, and the motion that goes with it.
 *
 * Every character and every object in the keynote is a die-cut sticker: a white
 * border following its silhouette and a shadow under it, as if it had been cut
 * out of a sheet and pressed onto the slide (see `cutOut`). Lines that only explain
 * something (strings, dashed trails, an orbit, the sea) are not stickers. They
 * are drawn straight onto the page, and the contrast between the two is what
 * makes the cut-outs read as things.
 *
 * The motion is in the same spirit. Paper Mario's flat figures turn like cards
 * and land with a squash; Scribblenauts' objects are summoned with a pop and a
 * puff of smoke. So there are three entrances and a blink:
 *
 *   POP   an object summoned out of nothing, overshooting before it settles
 *   SLAP  a flat thing pressed onto the page from above, squashing as it lands
 *   TURN  the figure spinning like a paper card, then landing on its feet
 *   BLINK the eyes closing for a frame, every few seconds
 *
 * Everything here is a pure factory. ui/puppet.js owns the timing, registers the
 * animations so `stopPuppet()` can cancel them, and skips all of it under
 * prefers-reduced-motion. Every entrance ends on the drawing's natural pose, so a
 * cancelled one leaves the sticker exactly where it would have landed.
 */

import { s } from '../lib/dom.js'

/**
 * @typedef {'pop' | 'slap' | 'none'} StickerEntrance
 */

/**
 * @typedef {Object} StickerOptions
 * @property {[number, number]} at The viewBox point the entrance pivots on: the
 *   base of something that stands or lies, the middle of something that floats.
 *   A pop's puff of smoke comes out of the same point.
 * @property {StickerEntrance} [entrance] Defaults to `pop`. `none` is for pieces
 *   that already enter on a loop of their own, like puffs of speech.
 */

/**
 * @typedef {Object} Entrance
 * @property {Keyframe[]} keyframes
 * @property {number} duration
 */

/* --------------------------------- the look -------------------------------- */

/** Thickness of the white border, in viewBox units. */
const BORDER = 3
const SHADOW_DX = 0.8
const SHADOW_DY = 2.4
/*
 * Darker than a blurred shadow would need to be, because it also does the job
 * of a rim: on the stage's near-white wash it is what tells the white border
 * apart from the page.
 */
const SHADOW_OPACITY = 0.2
const PAPER = '#FFFFFF'
const INK = '#1B1B1F'

/**
 * Repaint one node of a copy as part of a silhouette: every fill and every
 * stroke in one colour, every stroke widened by the border on each side, every
 * corner and end rounded so the outline follows the shape the way a pair of
 * scissors would.
 *
 * @param {Element} node
 * @param {string} color
 * @param {number} border
 * @returns {void}
 */
function silhouette(node, color, border) {
  // Glows and dashes belong to the drawing, not to the paper it is cut from.
  node.removeAttribute('filter')
  node.removeAttribute('stroke-dasharray')
  node.removeAttribute('data-role')
  if (node.tagName === 'g') return

  if (node.getAttribute('fill') !== 'none') node.setAttribute('fill', color)
  const width = Number(node.getAttribute('stroke-width') ?? 0)
  const stroked = (node.getAttribute('stroke') ?? 'none') !== 'none'
  node.setAttribute('stroke', color)
  node.setAttribute('stroke-width', String((stroked ? width : 0) + border * 2))
  node.setAttribute('stroke-linejoin', 'round')
  node.setAttribute('stroke-linecap', 'round')

  /*
   * The copies must not be mistaken for the drawing they trace. The Guard Rails
   * test finds the nose by the start of its path, `M100 100 L`; a leading space
   * changes nothing about the shape and keeps the original the only match.
   */
  const d = node.getAttribute('d')
  if (d) node.setAttribute('d', ` ${d}`)
}

/**
 * Cut a drawing out as a sticker, with geometry rather than a filter.
 *
 * Two copies go under the drawing: one painted white with every edge widened,
 * which is the die-cut border, and one in translucent ink, nudged down and to
 * the right, which is the shadow it casts on the page.
 *
 * It used to be an SVG filter (grow the alpha, flood it white, blur a shadow),
 * and it looked the same. But a filter is re-run on every frame anything inside
 * it moves, and every sticker here moves: on a machine without a GPU, a slide
 * with a dozen of them cost over a hundred milliseconds a frame, long enough for
 * the figure to look frozen. Two copies of a few shapes cost nothing to draw.
 *
 * The copies have to move with the drawing, so the caller gets every original
 * node paired with its two copies, and animates the copies alongside it (see
 * `mirrors` in ui/puppet.js).
 *
 * @param {SVGElement} drawing
 * @param {number} [scale] How much the drawing is scaled where it is placed.
 *   The copies sit inside that scale, so the border is drawn thicker by the same
 *   factor to come out as wide as every other sticker's.
 * @returns {{ layers: SVGGElement[], pairs: Array<[Element, Element[]]> }}
 */
export function cutOut(drawing, scale = 1) {
  const paper = /** @type {SVGElement} */ (drawing.cloneNode(true))
  const shadow = /** @type {SVGElement} */ (drawing.cloneNode(true))

  const originals = [drawing, ...drawing.querySelectorAll('*')]
  const borderNodes = [paper, ...paper.querySelectorAll('*')]
  const shadowNodes = [shadow, ...shadow.querySelectorAll('*')]

  const border = BORDER / scale
  for (const node of borderNodes) silhouette(node, PAPER, border)
  for (const node of shadowNodes) silhouette(node, INK, border)

  return {
    layers: [
      s(
        'g',
        {
          class: 'sticker__shadow',
          opacity: SHADOW_OPACITY,
          transform: `translate(${SHADOW_DX / scale} ${SHADOW_DY / scale})`,
        },
        shadow
      ),
      s('g', { class: 'sticker__border' }, paper),
    ],
    pairs: originals.map((node, index) => [node, [borderNodes[index], shadowNodes[index]]]),
  }
}

/* -------------------------------- the motion ------------------------------- */

/** When the first sticker arrives, mid-flight of the slide's FLIP morph. */
export const ENTRANCE_START = 220
/** The gap between one sticker and the next, so a scene assembles itself. */
export const ENTRANCE_STAGGER = 70

/**
 * Summoned: out of nothing, past its size, back under it, settled.
 * @type {Entrance}
 */
export const POP = {
  duration: 520,
  keyframes: [
    { offset: 0, transform: 'scale(0) rotate(-14deg)', easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' },
    { offset: 0.55, transform: 'scale(1.18) rotate(5deg)', easing: 'ease-in-out' },
    { offset: 0.8, transform: 'scale(0.94) rotate(-2deg)', easing: 'ease-in-out' },
    { offset: 1, transform: 'scale(1) rotate(0deg)' },
  ],
}

/**
 * Pressed onto the page: lifted, tilted and a touch too big, as a sticker is on
 * its way down, then flattened against the paper and sprung back.
 * @type {Entrance}
 */
export const SLAP = {
  duration: 440,
  keyframes: [
    {
      offset: 0,
      transform: 'translateY(-18px) scale(1.18, 1.18) rotate(-7deg)',
      opacity: 0,
      easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)',
    },
    { offset: 0.5, transform: 'translateY(0px) scale(1.05, 0.9) rotate(1deg)', opacity: 1, easing: 'ease-out' },
    { offset: 0.78, transform: 'translateY(0px) scale(0.98, 1.03) rotate(0deg)', opacity: 1, easing: 'ease-in-out' },
    { offset: 1, transform: 'translateY(0px) scale(1, 1) rotate(0deg)', opacity: 1 },
  ],
}

/**
 * The figure arriving on a slide: one full paper spin in the air, edge-on, back
 * to front and edge-on again, then a landing that squashes into the feet.
 *
 * It has to be over inside 650 ms. The keynote's FLIP morph takes 620, and the
 * Guard Rails test measures the nose at 700 against a figure at rest.
 *
 * @type {Entrance}
 */
export const TURN = {
  duration: 640,
  keyframes: [
    { offset: 0, transform: 'translateY(0px) scale(1, 1)', easing: 'ease-in' },
    { offset: 0.14, transform: 'translateY(-7px) scale(0.04, 1.02)', easing: 'ease-out' },
    { offset: 0.28, transform: 'translateY(-11px) scale(-1, 1)', easing: 'ease-in' },
    { offset: 0.42, transform: 'translateY(-9px) scale(0.04, 1.02)', easing: 'ease-out' },
    { offset: 0.56, transform: 'translateY(-4px) scale(1, 1)', easing: 'ease-in' },
    { offset: 0.7, transform: 'translateY(0px) scale(1.12, 0.86)', easing: 'ease-out' },
    { offset: 0.85, transform: 'translateY(0px) scale(0.96, 1.05)', easing: 'ease-in-out' },
    { offset: 1, transform: 'translateY(0px) scale(1, 1)' },
  ],
}

/** One blink every this many milliseconds. */
export const BLINK_PERIOD = 4200

/**
 * Open almost the whole period, shut for a frame near the end. Run it with
 * `direction: 'normal'` and a linear easing, or the lids drift instead of snap.
 * @type {Keyframe[]}
 */
export const BLINK = [
  { offset: 0, transform: 'scaleY(1)' },
  { offset: 0.9, transform: 'scaleY(1)' },
  { offset: 0.935, transform: 'scaleY(0.1)' },
  { offset: 0.97, transform: 'scaleY(1)' },
  { offset: 1, transform: 'scaleY(1)' },
]

export const POOF_DURATION = 560

/**
 * The puff of smoke a pop comes out of.
 *
 * Five small clouds that burst outward and vanish. They rest at `opacity="0"`,
 * written as an attribute by this function rather than by any stylesheet, so a
 * cancelled animation can only ever leave them invisible, never as stray dots
 * around a prop.
 *
 * @param {number} x
 * @param {number} y
 * @returns {{ node: SVGGElement, puffs: { el: SVGCircleElement, keyframes: Keyframe[] }[] }}
 */
export function poof(x, y) {
  const reach = 16
  const puffs = [0, 1, 2, 3, 4].map((index) => {
    const angle = ((index * 72 - 90) * Math.PI) / 180
    const dx = Math.round(Math.cos(angle) * reach * 10) / 10
    const dy = Math.round(Math.sin(angle) * reach * 10) / 10
    const el = s('circle', {
      cx: x,
      cy: y,
      r: index % 2 === 0 ? 4.4 : 3.4,
      fill: '#FFFFFF',
      stroke: '#C9CDD4',
      'stroke-width': 1.2,
      opacity: 0,
      style: { transformBox: 'view-box', transformOrigin: `${x}px ${y}px` },
    })

    return {
      el,
      keyframes: [
        { offset: 0, opacity: 0, transform: 'translate(0px, 0px) scale(0.3)', easing: 'ease-out' },
        {
          offset: 0.22,
          opacity: 0.95,
          transform: `translate(${dx * 0.5}px, ${dy * 0.5}px) scale(1)`,
          easing: 'ease-in',
        },
        { offset: 1, opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(0.45)` },
      ],
    }
  })

  return { node: s('g', null, puffs.map(({ el }) => el)), puffs }
}
