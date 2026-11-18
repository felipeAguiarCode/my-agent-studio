// @ts-check
/**
 * The studio's own mark, on the home hero: the robot glyph knocked out in white
 * on a disc in the brand gradient, purple to magenta to pink.
 *
 * Geometry drawn at render time rather than a bitmap, so it stays crisp at any
 * size and costs nothing in page weight. It is the face the studio had before
 * agents got their own emoji, and stays the studio's face.
 */

import { s } from '../lib/dom.js'
import { ICON_SHAPES } from '../icons.data.js'

const VIEWBOX = 96
/** The 24x24 glyph is scaled 2x and centred inside the 96x96 disc. */
const GLYPH_SCALE = 2
const GLYPH_OFFSET = (VIEWBOX - 24 * GLYPH_SCALE) / 2
const GRADIENT = ['#7C3AED', '#D946EF', '#FF2D95']

/**
 * @param {number} [size]
 * @returns {SVGSVGElement}
 */
export function studioMark(size = 96) {
  // Gradient ids must be unique per document, or the first one wins everywhere.
  const gradientId = `studio-mark-${Math.round(size)}`

  return s(
    'svg',
    {
      class: 'studio-mark',
      width: size,
      height: size,
      viewBox: `0 0 ${VIEWBOX} ${VIEWBOX}`,
      'aria-hidden': 'true',
      focusable: 'false',
    },
    s(
      'defs',
      null,
      s(
        'linearGradient',
        { id: gradientId, x1: '0', y1: '0', x2: '1', y2: '1' },
        s('stop', { offset: '0', 'stop-color': GRADIENT[0] }),
        s('stop', { offset: '0.55', 'stop-color': GRADIENT[1] }),
        s('stop', { offset: '1', 'stop-color': GRADIENT[2] })
      )
    ),
    s('rect', { width: VIEWBOX, height: VIEWBOX, rx: VIEWBOX / 2, fill: `url(#${gradientId})` }),
    s(
      'g',
      {
        transform: `translate(${GLYPH_OFFSET} ${GLYPH_OFFSET}) scale(${GLYPH_SCALE})`,
        fill: 'none',
        stroke: '#ffffff',
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        opacity: '0.96',
      },
      ...ICON_SHAPES.bot.map((shape) => s(/** @type {keyof SVGElementTagNameMap} */ (shape.t), { ...shape.a }))
    )
  )
}
