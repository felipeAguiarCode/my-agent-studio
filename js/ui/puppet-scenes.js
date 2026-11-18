// @ts-check
/**
 * The scenery.
 *
 * Most of it belongs to the keynote's second track, which talks about systems
 * rather than about steps: a model that answers and forgets, a rail someone
 * painted in advance, a loop the puppet drives itself, three gates, a bridge of
 * planks. Those are stages of the same figure, so they belong to the same
 * drawing, but each one needs props that the narrating track never had.
 *
 * The first track, which narrates Pinocchio's story one part of an agent per
 * slide, has a scene for every one of its stages too (see "the narrating
 * track" below): the workshop, the wish, the Blue Fairy, the whale, the school,
 * the road out. `neural` is the slide after the artificial brain, where his
 * head is opened up and looked inside.
 *
 * They live here instead of in ui/puppet.js for one reason only: that file is
 * already the whole figure, and thirteen more scenes inline would bury it. The
 * split is by *scenery*, not by figure. `puppet()` stays the single entry point,
 * which is what keeps the FLIP morph working: one <svg>, one stable viewBox, the
 * same body flying from composition to composition.
 *
 * Each builder returns four things:
 *
 *   behind          drawn before the body, so it reads as the world he is in
 *   front           drawn after it, so it reads as something he holds or wears
 *   motions         idle loops, registered by puppet.js so they stay cancellable
 *   figureTransform a static wrapper transform, for scenes that need the body
 *                   smaller or shifted to make room for the props
 *
 * Objects go through `ctx.sticker()`, which cuts them out with a white border
 * and a shadow and gives them an entrance (ui/sticker.js): a lantern pops out of
 * a puff of smoke, a page is slapped onto the slide. What only explains something
 * is drawn straight onto the page and stays flat: strings, dashed trails, an
 * orbit, ropes, the sea, and the lights that run along them. And every sticker
 * moves, if only by a little paper sway. Two exceptions, both on purpose: the
 * empty crate in `stateless`, which is the one still thing in the deck, and the
 * ground under his feet in `workshop` and `arc`, which he would slide off.
 *
 * Everything is purely illustrative. The narration is in the slide text and the
 * whole drawing is aria-hidden, so nothing here has to be readable as language.
 */

import { s } from '../lib/dom.js'
import { BLINK, BLINK_PERIOD } from './sticker.js'

/**
 * Same anchoring trick as ui/puppet.js: `transform-box: view-box` is what makes
 * the origin read in viewBox units, so a signpost can creak around its foot
 * rather than around the middle of its own bounding box.
 *
 * @param {string} origin `transform-origin`, in viewBox units.
 * @param {(SVGElement | null)[]} children
 * @returns {SVGGElement}
 */
function pivot(origin, children) {
  return s(
    'g',
    { style: { transformBox: 'view-box', transformOrigin: origin } },
    children.filter(Boolean)
  )
}

/**
 * @typedef {Object} SceneMotion
 * @property {Element | null} target
 * @property {Keyframe[]} keyframes
 * @property {import('./puppet.js').IdleOptions} options
 */

/**
 * @typedef {Object} Scene
 * @property {SVGElement[]} [behind] Drawn before the body.
 * @property {SVGElement[]} [front] Drawn after the body.
 * @property {SVGElement[]} [inFigure] The body itself, for a stage in
 *   `HEAD_ONLY` (ui/puppet.js). These go inside the figure group rather than
 *   beside it, so they carry `data-role="figure"` and the idle: on those slides
 *   the scene's drawing is not scenery around a puppet, it is the puppet.
 * @property {SceneMotion[]} [motions]
 * @property {string} [figureTransform] Static transform for the body wrapper.
 *   Only ever scales *down*. `.puppet` is `overflow: visible` (css/keynote.css,
 *   required by the FLIP maths), so nothing is clipped to the viewBox: a scene
 *   that scaled the body up would paint its legs over the copy column and the
 *   nav. A scene that wants something bigger than life draws it here as scenery
 *   instead, where every coordinate is its own.
 */

/**
 * @typedef {Object} SceneContext
 * @property {{ body: string, shade: string, light: string }} colors
 * @property {string} gradientId Id of the glow filter puppet.js defines.
 * @property {string} wood
 * @property {string} woodDark
 * @property {string} spark
 * @property {(el: SVGElement, options: import('./sticker.js').StickerOptions) => SVGGElement} sticker
 *   Cut `el` out as a sticker. Draw the returned wrapper and keep animating `el`:
 *   the wrapper's transform belongs to the entrance.
 */

/* ----------------------------- shared colours ----------------------------- */

const INK = '#1B1B1F'
const PAPER = '#FBFAF5'
const LINE = '#C9CDD4'
const RAIL = '#B9BEC7'
const WATER = '#7FA1F2'
const LEAF = '#2FA36B'
const FLAME = '#FCAF45'
const PLUM = '#7C3AED'
const ROSE = '#E1306C'

/* -------------------------------- helpers -------------------------------- */

/**
 * @param {Element | null} target
 * @param {Keyframe[]} keyframes
 * @param {import('./puppet.js').IdleOptions} options
 * @returns {SceneMotion}
 */
function motion(target, keyframes, options) {
  return { target, keyframes, options }
}

/**
 * A paper sway: a cut-out that is not doing anything still rocks a little on
 * its pivot, the way a sticker on a page that someone is holding does.
 * @param {Element | null} target
 * @param {number} degrees Either side of rest.
 * @param {number} duration
 * @param {number} [delay]
 * @returns {SceneMotion}
 */
function sway(target, degrees, duration, delay = 0) {
  return motion(
    target,
    [{ transform: `rotate(${-degrees}deg)` }, { transform: `rotate(${degrees}deg)` }],
    { duration, delay }
  )
}

/**
 * A chase: one light travelling around a fixed set of markers.
 *
 * Each marker runs the same period, offset by its position, and the keyframes
 * are on for a quarter of it. Written as one non-alternating loop per marker
 * rather than as a single animation moving one element, because the markers sit
 * at unrelated coordinates and interpolating between them would cut corners.
 *
 * @param {(Element | null)[]} markers
 * @param {number} beat Milliseconds each marker stays lit.
 * @returns {SceneMotion[]}
 */
function chase(markers, beat) {
  const period = beat * markers.length
  // A lone marker has nothing to hand the light to, so it pulses instead: on for
  // most of the beat, off for the rest. Its share of the period would otherwise
  // be all of it, and the off keyframe would land past the end.
  const share = markers.length === 1 ? 0.6 : 1 / markers.length
  return markers.map((marker, index) =>
    motion(
      marker,
      [
        { opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.08 },
        { opacity: 1, offset: share - 0.04 },
        { opacity: 0, offset: share + 0.04 },
        { opacity: 0, offset: 1 },
      ],
      { duration: period, delay: -index * beat, direction: 'normal', easing: 'linear' }
    )
  )
}

/**
 * A run of dashed paths, drawn twice.
 *
 * A faint copy that is always there, and a bright copy that lights in turn.
 * Chasing a single copy was the first attempt and it was wrong: between beats the
 * diagram vanished, so the shape it exists to explain was missing most of the
 * time. The faint layer is the shape; the bright one is the beat.
 *
 * @param {string[]} paths
 * @param {number} beat
 * @param {string} color
 * @returns {{ nodes: SVGElement[], motions: SceneMotion[] }}
 */
function litTrail(paths, beat, color) {
  const base = paths.map((d) =>
    s('path', {
      d,
      stroke: LINE,
      'stroke-width': 1.8,
      'stroke-dasharray': '4 5',
      fill: 'none',
      opacity: 0.5,
    })
  )

  const lit = paths.map((d) =>
    s('path', {
      d,
      stroke: color,
      'stroke-width': 2.2,
      'stroke-dasharray': '4 5',
      fill: 'none',
      opacity: 0,
    })
  )

  return { nodes: [...base, ...lit], motions: chase(lit, beat) }
}

/**
 * Reveal a set of marks one after another, keeping every one that has appeared,
 * then start over.
 *
 * The difference from `chase` is the whole point wherever it is used: a diary
 * being written and a checklist being ticked off are about accumulation, and one
 * line visible at a time would say the opposite.
 *
 * @param {(Element | null)[]} marks
 * @param {number} beat Milliseconds between marks.
 * @returns {SceneMotion[]}
 */
function write(marks, beat) {
  // A pause at the end, so the finished state is what the eye rests on.
  const period = beat * (marks.length + 3)
  return marks.map((mark, index) => {
    const at = (beat * index) / period
    return motion(
      mark,
      [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: at },
        { opacity: 1, offset: Math.min(1, at + 0.04) },
        { opacity: 1, offset: 1 },
      ],
      { duration: period, direction: 'normal', easing: 'linear' }
    )
  })
}

/**
 * The cricket, at any size. The conscience shows up in three of these scenes,
 * so it is worth one function.
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @returns {SVGGElement}
 */
function cricket(cx, cy, r) {
  return pivot(`${cx}px ${cy}px`, [
    s('circle', { cx, cy, r, fill: LEAF }),
    s('circle', { cx: cx - r * 0.33, cy: cy - r * 0.22, r: Math.max(1.2, r * 0.22), fill: '#0F2E1E' }),
    s('path', {
      d: `M${cx + r * 0.7} ${cy - r * 0.7} l${r * 0.9} -${r * 0.8} M${cx + r * 0.7} ${cy} l${r} -${r * 0.12}`,
      stroke: LEAF,
      'stroke-width': Math.max(1.2, r * 0.22),
      'stroke-linecap': 'round',
    }),
  ])
}

/**
 * A sheet of paper with lines of writing on it. Returns the group and the lines
 * separately, because several scenes want to reveal the lines one at a time.
 * @param {{ x: number, y: number, width: number, height: number, rows: number, tilt?: number }} config
 * @returns {{ group: SVGGElement, rows: SVGPathElement[] }}
 */
function sheet({ x, y, width, height, rows, tilt = 0 }) {
  const step = (height - 22) / rows
  /** @type {SVGPathElement[]} */
  const lines = []

  for (let i = 0; i < rows; i += 1) {
    const at = y + 16 + i * step
    // Alternating lengths so it reads as prose rather than as a form.
    const run = i % 3 === 2 ? width * 0.42 : width * 0.68
    lines.push(
      s('path', {
        d: `M${x + 8} ${at} h${run}`,
        stroke: LINE,
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
      })
    )
  }

  const group = pivot(`${x + width / 2}px ${y + height / 2}px`, [
    s('rect', {
      x,
      y,
      width,
      height,
      rx: 3,
      fill: PAPER,
      stroke: LINE,
      'stroke-width': 1.2,
      transform: tilt ? `rotate(${tilt} ${x + width / 2} ${y + height / 2})` : null,
    }),
    ...lines.map((line) =>
      tilt
        ? s('g', { transform: `rotate(${tilt} ${x + width / 2} ${y + height / 2})` }, line)
        : line
    ),
  ])

  return { group, rows: lines }
}

/**
 * Two undulating lines. The open sea, and the water under the plank bridge.
 * @param {number} y
 * @param {string} color
 * @returns {SVGGElement}
 */
function waves(y, color = WATER) {
  return pivot(`100px ${y}px`, [
    s('path', {
      d: `M-20 ${y} q14 -6 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0`,
      stroke: color,
      'stroke-width': 2,
      fill: 'none',
      'stroke-linecap': 'round',
    }),
    s('path', {
      d: `M-20 ${y + 9} q14 6 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0`,
      stroke: color,
      'stroke-width': 2,
      fill: 'none',
      opacity: 0.6,
      'stroke-linecap': 'round',
    }),
  ])
}

/**
 * A small arrowhead, pointing along a direction given in degrees.
 * @param {number} x
 * @param {number} y
 * @param {number} angle
 * @param {string} color
 * @param {number} [size]
 * @returns {SVGPathElement}
 */
function arrowHead(x, y, angle, color, size = 7) {
  return s('path', {
    d: `M0 0 L-${size} -${size * 0.55} L-${size} ${size * 0.55} Z`,
    fill: color,
    transform: `translate(${x} ${y}) rotate(${angle})`,
  })
}

/* --------------------------------- scenes --------------------------------- */

/**
 * 1. A stateless call: it answers out loud, and nothing of it stays.
 *
 * The puffs of speech pulse in and out on their own beats, and the crate beside
 * him is drawn open, empty and perfectly still. Everything else in this deck
 * breathes; the box that should hold state does not, which is the whole point.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function stateless(ctx) {
  const puffs = [0, 1, 2].map((index) =>
    s('ellipse', {
      cx: 142 + index * 18,
      cy: index % 2 === 0 ? 104 : 96,
      rx: 7,
      ry: 5.5,
      fill: [ROSE, FLAME, PLUM][index],
      style: {
        transformBox: 'view-box',
        transformOrigin: `${142 + index * 18}px ${index % 2 === 0 ? 104 : 96}px`,
      },
    })
  )

  // Drawn in his own timber, dashed and at half strength: it is a real crate on
  // a real bench, and it holds nothing.
  const crate = pivot('44px 200px', [
    s('path', {
      d: 'M22 186 L66 186 L66 214 L22 214 Z',
      fill: 'none',
      stroke: ctx.colors.shade,
      'stroke-width': 1.8,
      'stroke-dasharray': '4 4',
      opacity: 0.55,
    }),
    // The lid, propped open. There is nothing to close it on.
    s('path', {
      d: 'M22 186 L14 174',
      stroke: ctx.colors.shade,
      'stroke-width': 1.8,
      'stroke-dasharray': '4 4',
      opacity: 0.55,
    }),
  ])

  return {
    // The crate is not a sticker: it is drawn as an outline of a box, not a box.
    behind: [crate],
    // Already arriving and leaving on their own loop, so no entrance on top.
    front: puffs.map((puff, index) =>
      ctx.sticker(puff, { at: [142 + index * 18, index % 2 === 0 ? 104 : 96], entrance: 'none' })
    ),
    motions: puffs.map((puff, index) =>
      motion(
        puff,
        [
          { transform: 'translateX(-6px) scale(0.5)', opacity: 0.95 },
          { transform: 'translateX(12px) scale(1.2)', opacity: 0 },
        ],
        { duration: 760, delay: -index * 240 }
      )
    ),
  }
}

/**
 * 2. The augmented model: a lantern, a book and a notebook, all at once.
 *
 * The three props are the three additions from the article, and the dashed arcs
 * exist so they read as feeding one head rather than as three separate gadgets.
 * The lit network stays visible because the point is that this is still the same
 * model underneath, only reachable now.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function augmented(ctx) {
  const lantern = pivot('146px 164px', [
    s('line', { x1: 146, y1: 164, x2: 146, y2: 178, stroke: ctx.colors.shade, 'stroke-width': 2 }),
    s('rect', { x: 135, y: 178, width: 22, height: 22, rx: 4, fill: FLAME }),
    s('rect', { x: 140, y: 183, width: 12, height: 12, rx: 2, fill: '#FFF3D6' }),
  ])

  const openBook = pivot('42px 132px', [
    s('path', {
      d: 'M42 118 L14 124 L14 146 L42 140 Z',
      fill: PAPER,
      stroke: LINE,
      'stroke-width': 1.2,
    }),
    s('path', {
      d: 'M42 118 L70 124 L70 146 L42 140 Z',
      fill: PAPER,
      stroke: LINE,
      'stroke-width': 1.2,
    }),
    s('path', {
      d: 'M20 130 h16 M20 136 h11 M48 131 h16 M48 137 h11',
      stroke: LINE,
      'stroke-width': 1.3,
      'stroke-linecap': 'round',
    }),
    s('path', { d: 'M42 118 v22', stroke: ctx.spark, 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
  ])

  const notebook = pivot('44px 196px', [
    s('rect', { x: 28, y: 182, width: 32, height: 26, rx: 3, fill: PLUM }),
    s('path', { d: 'M44 182 v26 M32 190 h8 M48 190 h8', stroke: '#E6DCFF', 'stroke-width': 1.5 }),
  ])

  // The wiring: each prop reaches the same head.
  const feeds = litTrail(
    ['M44 122 Q60 96 76 90', 'M42 186 Q64 160 76 106', 'M146 170 Q140 130 126 100'],
    520,
    ctx.spark
  )

  const network = pivot('100px 84px', [
    s('path', {
      d: 'M84 82 L100 74 L116 82 M84 82 L92 92 L108 92 L116 82 M92 92 L100 74 L108 92',
      stroke: ctx.spark,
      'stroke-width': 1.6,
      fill: 'none',
      opacity: 0.8,
    }),
    ...[
      [100, 74],
      [84, 82],
      [116, 82],
      [92, 92],
      [108, 92],
    ].map(([cx, cy]) => s('circle', { cx, cy, r: 3, fill: ctx.spark, filter: `url(#${ctx.gradientId})` })),
  ])

  return {
    behind: [
      ...feeds.nodes,
      ctx.sticker(openBook, { at: [42, 132] }),
      ctx.sticker(notebook, { at: [44, 195] }),
    ],
    // The network is light inside his head, not an object, so it stays flat.
    front: [network, ctx.sticker(lantern, { at: [146, 189] })],
    motions: [
      ...feeds.motions,
      motion(lantern, [{ transform: 'rotate(-8deg)' }, { transform: 'rotate(9deg)' }], {
        duration: 940,
        delay: -200,
      }),
      motion(
        openBook,
        [
          { transform: 'translateY(2px) rotate(-3deg)' },
          { transform: 'translateY(-3px) rotate(3deg)' },
        ],
        { duration: 1380 }
      ),
      motion(
        notebook,
        [
          { transform: 'translateY(3px) rotate(-4deg)' },
          { transform: 'translateY(-3px) rotate(4deg)' },
        ],
        { duration: 1520, delay: -300 }
      ),
      motion(
        network,
        [
          { transform: 'scale(0.94)', opacity: 0.55 },
          { transform: 'scale(1.07)', opacity: 1 },
        ],
        { duration: 900 }
      ),
    ],
  }
}

/**
 * 3. A workflow: the path was painted before he took a step.
 *
 * The control cross is Geppetto's, the stations are numbered by their order and
 * not by anything he decides, and the travelling dot never reverses. That last
 * detail is the whole difference from the next scene, so the loop is deliberately
 * non-alternating.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function workflow(ctx) {
  const rig = pivot('100px 0', [
    // Geppetto's cross is a thing in a hand; the strings hanging off it are not.
    ctx.sticker(
      s('g', null, [
        s('rect', { x: 52, y: 8, width: 96, height: 7, rx: 3.5, fill: ctx.woodDark }),
        s('rect', { x: 96.5, y: 0, width: 7, height: 26, rx: 3.5, fill: ctx.wood }),
      ]),
      { at: [100, 12], entrance: 'slap' }
    ),
    ...[78, 122].map((x) =>
      s('line', {
        x1: x,
        y1: 14,
        x2: x,
        y2: 62,
        stroke: '#C9CDD4',
        'stroke-width': 1.5,
        'stroke-dasharray': '3 4',
      })
    ),
  ])

  const stops = [30, 76, 122, 168]

  const railArt = s('g', null, [
    s('rect', { x: 10, y: 226, width: 180, height: 5, rx: 2.5, fill: RAIL }),
    ...stops.flatMap((x, index) => [
      s('circle', { cx: x, cy: 228.5, r: 6, fill: index === 0 ? ctx.wood : '#FFFFFF', stroke: RAIL, 'stroke-width': 2 }),
      index < stops.length - 1
        ? s('path', {
            d: `M${x + 12} 224 l6 4.5 -6 4.5`,
            stroke: RAIL,
            'stroke-width': 1.6,
            fill: 'none',
            'stroke-linecap': 'round',
          })
        : null,
    ]),
  ])

  const runner = s('circle', {
    cx: 30,
    cy: 228.5,
    r: 3.6,
    fill: ROSE,
    filter: `url(#${ctx.gradientId})`,
    style: { transformBox: 'view-box', transformOrigin: '30px 228.5px' },
  })

  /*
   * The runner rides inside the rail's sway, so the light never lifts off the
   * track it is travelling. It stays outside the sticker: it is a light on the
   * rail, not a piece of it.
   */
  const rail = pivot('100px 228px', [ctx.sticker(railArt, { at: [100, 231], entrance: 'slap' }), runner])

  return {
    behind: [rail, rig],
    motions: [
      motion(rig, [{ transform: 'rotate(-1.2deg)' }, { transform: 'rotate(1.2deg)' }], {
        duration: 2100,
      }),
      sway(rail, 0.6, 2600, -900),
      motion(
        runner,
        [
          { transform: 'translateX(0px)', offset: 0 },
          { transform: 'translateX(46px)', offset: 0.3 },
          { transform: 'translateX(92px)', offset: 0.6 },
          { transform: 'translateX(138px)', offset: 0.9 },
          { transform: 'translateX(138px)', offset: 1 },
        ],
        { duration: 3200, direction: 'normal', easing: 'ease-in-out' }
      ),
    ],
  }
}

/**
 * 4. The turn: he takes the control cross himself.
 *
 * The strings run from the bar up to his own shoulders, which is the image the
 * article's "control flow handed to the model" needs. The orbit turns one way
 * only, forever, because a loop that reverses is not a loop.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function loop(ctx) {
  /*
   * A plain bar rather than the cross of the `harness` stage, and it has to be
   * read against his own belly: same timber, overlapping the torso. So it is
   * filled light, outlined dark, and long enough to stick out well past both
   * hands. The ends are what make it a held object instead of a belt.
   */
  const cross = pivot('100px 170px', [
    s('rect', {
      x: 38,
      y: 166,
      width: 124,
      height: 8,
      rx: 4,
      fill: ctx.colors.light,
      stroke: ctx.woodDark,
      'stroke-width': 1.8,
    }),
    s('rect', { x: 96.5, y: 154, width: 7, height: 16, rx: 3.5, fill: ctx.woodDark }),
  ])

  // Up from the bar's ends, past the head, and back to his own shoulders.
  const selfStrings = s('path', {
    d: 'M46 166 Q34 104 74 116 M154 166 Q166 104 126 116',
    stroke: '#9AA0A8',
    'stroke-width': 1.6,
    'stroke-dasharray': '3 4',
    fill: 'none',
  })

  const orbit = pivot('100px 130px', [
    s('path', {
      d: 'M100 22 A 84 108 0 1 1 32 176',
      stroke: ROSE,
      'stroke-width': 2,
      fill: 'none',
      'stroke-dasharray': '7 6',
      opacity: 0.75,
    }),
    arrowHead(32, 176, 118, ROSE, 8),
  ])

  return {
    behind: [orbit],
    front: [selfStrings, ctx.sticker(cross, { at: [100, 174], entrance: 'slap' })],
    motions: [
      motion(orbit, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
        duration: 9000,
        direction: 'normal',
        easing: 'linear',
      }),
      motion(
        cross,
        [
          { transform: 'rotate(-2.5deg) translateY(1px)' },
          { transform: 'rotate(2.5deg) translateY(-2px)' },
        ],
        { duration: 1180 }
      ),
    ],
  }
}

/**
 * 5. One turn of the loop: perceive, reason, act, observe.
 *
 * Four lanterns in a ring, lighting in order. The fourth leg is drawn solid and
 * in accent while the other three are dashed, because observation is the one
 * that closes the circle: without it the ring is a queue.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function cycle(ctx) {
  const nodes = [
    { x: 32, y: 66 },
    { x: 168, y: 66 },
    { x: 176, y: 186 },
    { x: 24, y: 186 },
  ]

  // The three forward legs, then the return leg drawn differently.
  const legs = [
    s('path', {
      d: 'M46 62 Q100 44 154 62',
      stroke: LINE,
      'stroke-width': 1.8,
      'stroke-dasharray': '4 5',
      fill: 'none',
    }),
    s('path', {
      d: 'M176 80 Q186 132 176 172',
      stroke: LINE,
      'stroke-width': 1.8,
      'stroke-dasharray': '4 5',
      fill: 'none',
    }),
    s('path', {
      d: 'M162 192 Q100 210 38 192',
      stroke: LINE,
      'stroke-width': 1.8,
      'stroke-dasharray': '4 5',
      fill: 'none',
    }),
  ]

  const returnLeg = s('g', null, [
    s('path', {
      d: 'M20 172 Q8 120 24 80',
      stroke: ROSE,
      'stroke-width': 2.4,
      fill: 'none',
      'stroke-linecap': 'round',
    }),
    arrowHead(25, 78, -72, ROSE, 7),
  ])

  const glyphs = nodes.map(({ x, y }, index) => {
    if (index === 0) {
      // An eye: perceive.
      return s('g', null, [
        s('path', { d: `M${x - 6} ${y} q6 -5 12 0 q-6 5 -12 0`, fill: '#FFFFFF' }),
        s('circle', { cx: x, cy: y, r: 2, fill: INK }),
      ])
    }
    if (index === 1) {
      // A small network: reason.
      return s('path', {
        d: `M${x - 5} ${y + 4} L${x} ${y - 5} L${x + 5} ${y + 4} M${x - 5} ${y + 4} h10`,
        stroke: '#FFFFFF',
        'stroke-width': 1.8,
        fill: 'none',
        'stroke-linejoin': 'round',
      })
    }
    if (index === 2) {
      // A bolt: act.
      return s('path', { d: `M${x + 2} ${y - 6} L${x - 4} ${y + 1} h5 l-2 6 l7 -8 h-5 z`, fill: '#FFFFFF' })
    }
    // A curved arrow: observe.
    return s('g', null, [
      s('path', {
        d: `M${x - 5} ${y + 3} a6 6 0 1 1 8 -4`,
        stroke: '#FFFFFF',
        'stroke-width': 1.8,
        fill: 'none',
        'stroke-linecap': 'round',
      }),
      arrowHead(x + 3, y - 1, -50, '#FFFFFF', 4),
    ])
  })

  const halos = nodes.map(({ x, y }) =>
    s('circle', {
      cx: x,
      cy: y,
      r: 15,
      fill: 'none',
      stroke: ROSE,
      'stroke-width': 2.5,
      opacity: 0,
      filter: `url(#${ctx.gradientId})`,
    })
  )

  /*
   * Each station is one sticker, disc and glyph cut out together, and pops in in
   * loop order. The halo rides in the same bobbing group so the light stays
   * centred on its disc, but outside the sticker: it is a light, not a part.
   */
  const stations = nodes.map(({ x, y }, index) =>
    pivot(`${x}px ${y + 12}px`, [
      ctx.sticker(
        s('g', null, [s('circle', { cx: x, cy: y, r: 12, fill: ctx.colors.shade }), glyphs[index]]),
        { at: [x, y] }
      ),
      halos[index],
    ])
  )

  return {
    behind: [...legs, returnLeg, ...stations],
    motions: [
      ...chase(halos, 620),
      ...stations.map((station, index) =>
        motion(
          station,
          [
            { transform: 'translateY(0px) scale(1.03, 0.97)' },
            { transform: 'translateY(-2.5px) scale(0.98, 1.02)' },
          ],
          { duration: 760 + index * 60, delay: -index * 190 }
        )
      ),
    ],
    figureTransform: 'translate(20, 24) scale(0.8)',
  }
}

/**
 * 6. Four ways out of a turn.
 *
 * Final answer, tool call, handoff, continued thought. The handoff branch ends
 * in a second small puppet rather than in an icon, because that is the only one
 * of the four where the work changes hands.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function decisions(ctx) {
  const branches = litTrail(
    [
      'M112 128 Q136 100 152 76',
      'M116 142 Q142 138 166 130',
      'M114 156 Q140 174 154 186',
      'M92 126 Q68 100 50 82',
    ],
    620,
    ROSE
  )

  // A door standing open: the run is over and he walks out of it. It rocks on
  // its threshold, the way a paper door propped up on a page would.
  const door = pivot('153px 80px', [
    s('rect', {
      x: 142,
      y: 46,
      width: 22,
      height: 34,
      rx: 2,
      fill: PAPER,
      stroke: ctx.woodDark,
      'stroke-width': 2,
    }),
    s('path', { d: 'M164 46 l10 -5 v34 l-10 5 z', fill: FLAME, opacity: 0.5 }),
    s('circle', { cx: 147, cy: 64, r: 1.8, fill: ctx.woodDark }),
  ])

  // The lantern, which this deck and the first one both already use for a tool.
  const lantern = pivot('172px 122px', [
    s('line', { x1: 172, y1: 112, x2: 172, y2: 122, stroke: ctx.colors.shade, 'stroke-width': 2 }),
    s('rect', { x: 162, y: 122, width: 20, height: 20, rx: 4, fill: FLAME }),
    s('rect', { x: 167, y: 127, width: 10, height: 10, rx: 2, fill: '#FFF3D6' }),
  ])

  // A second, smaller puppet: the specialist the work is handed to.
  const other = pivot('162px 202px', [
    s('rect', { x: 154, y: 182, width: 16, height: 15, rx: 5, fill: ctx.wood }),
    s('circle', { cx: 159, cy: 188, r: 1.6, fill: INK }),
    s('circle', { cx: 165, cy: 188, r: 1.6, fill: INK }),
    s('path', { d: 'M170 190 l7 2 l-7 2 z', fill: ctx.colors.shade }),
    s('rect', { x: 156, y: 197, width: 12, height: 14, rx: 3, fill: ctx.wood }),
    s('path', {
      d: 'M158 211 l-2 9 M166 211 l2 9',
      stroke: ctx.colors.shade,
      'stroke-width': 3,
      'stroke-linecap': 'round',
    }),
  ])

  // A thought bubble: a turn that is only reasoning, and leads nowhere yet.
  const thought = pivot('40px 74px', [
    s('circle', { cx: 60, cy: 96, r: 2.5, fill: LINE }),
    s('circle', { cx: 53, cy: 88, r: 3.5, fill: LINE }),
    s('ellipse', { cx: 34, cy: 70, rx: 22, ry: 16, fill: PAPER, stroke: LINE, 'stroke-width': 1.4 }),
    s('path', {
      d: 'M24 76 L30 62 L36 76 M24 76 h12',
      stroke: ctx.spark,
      'stroke-width': 1.8,
      fill: 'none',
      'stroke-linejoin': 'round',
    }),
    s('circle', { cx: 44, cy: 70, r: 2.4, fill: ctx.spark }),
  ])

  return {
    behind: branches.nodes,
    front: [
      ctx.sticker(door, { at: [153, 80], entrance: 'slap' }),
      ctx.sticker(lantern, { at: [172, 132] }),
      ctx.sticker(other, { at: [162, 202] }),
      ctx.sticker(thought, { at: [38, 76] }),
    ],
    motions: [
      ...branches.motions,
      sway(door, 1.4, 1900, -500),
      motion(
        other,
        [
          { transform: 'translateY(0) scale(1, 1)' },
          { transform: 'translateY(-4px) scale(0.97, 1.04)' },
        ],
        { duration: 720 }
      ),
      motion(lantern, [{ transform: 'rotate(-7deg)' }, { transform: 'rotate(8deg)' }], {
        duration: 900,
        delay: -180,
      }),
      motion(
        thought,
        [
          { transform: 'translateY(2px) scale(0.97)' },
          { transform: 'translateY(-3px) scale(1.03)' },
        ],
        { duration: 1600 }
      ),
    ],
    figureTransform: 'translate(6, 22) scale(0.8)',
  }
}

/**
 * 7. ReAct: the cricket keeps the diary.
 *
 * The lines are written one after another and the page never resets, so the
 * trace reads as an accumulating record. That is exactly what the pattern
 * produces, and it is why the block beside this slide is a log and not a table.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function react(ctx) {
  const page = sheet({ x: 8, y: 88, width: 78, height: 108, rows: 6, tilt: -3 })

  // The cricket sits on the top corner of the page, not on the puppet's cheek,
  // with the quill in front of him so it is clear who is writing.
  const scribe = cricket(24, 80, 9)

  const quill = pivot('44px 96px', [
    s('path', {
      d: 'M44 96 L58 70',
      stroke: ctx.colors.shade,
      'stroke-width': 3,
      'stroke-linecap': 'round',
    }),
    s('path', { d: 'M58 70 q10 -11 5 -19 q-12 6 -12 17 z', fill: FLAME }),
  ])

  return {
    behind: [ctx.sticker(page.group, { at: [47, 196], entrance: 'slap' })],
    front: [ctx.sticker(scribe, { at: [24, 80] }), ctx.sticker(quill, { at: [52, 82] })],
    motions: [
      // Written, not chased: the page has to fill up.
      ...write(page.rows, 620),
      motion(
        page.group,
        [
          { transform: 'translateY(2px) rotate(-1deg)' },
          { transform: 'translateY(-2px) rotate(1deg)' },
        ],
        { duration: 1700 }
      ),
      motion(
        scribe,
        [
          { transform: 'translateY(0px) scale(1, 1)' },
          { transform: 'translateY(-5px) scale(0.95, 1.05)' },
        ],
        { duration: 520 }
      ),
      motion(quill, [{ transform: 'rotate(-9deg)' }, { transform: 'rotate(7deg)' }], {
        duration: 560,
      }),
    ],
    figureTransform: 'translate(48, 18) scale(0.78)',
  }
}

/**
 * 8. Guardrails: three gates, a cricket on each.
 *
 * Input, every tool, and the final answer. The middle arch carries a padlock
 * because that is the gate the article treats as non-negotiable, and the nose is
 * long on this stage: the one limit nobody can hide.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function gates(ctx) {
  const centers = [40, 100, 160]

  // Each arch rocks on its own feet, a little out of step with the others.
  const arches = centers.map((cx) =>
    pivot(`${cx}px 230px`, [
      s('path', {
        d: `M${cx - 24} 230 L${cx - 24} 198 Q${cx} 176 ${cx + 24} 198 L${cx + 24} 230`,
        stroke: ctx.wood,
        'stroke-width': 5,
        fill: 'none',
        'stroke-linecap': 'round',
      }),
    ])
  )

  // Hung by its shackle, so it swings from the top rather than from its middle.
  const padlock = pivot('100px 204px', [
    s('path', {
      d: 'M94 206 a6 6 0 0 1 12 0 v4',
      stroke: ctx.woodDark,
      'stroke-width': 2.2,
      fill: 'none',
    }),
    s('rect', { x: 91, y: 209, width: 18, height: 14, rx: 3, fill: FLAME }),
    s('circle', { cx: 100, cy: 216, r: 2.2, fill: ctx.woodDark }),
  ])

  const guards = [cricket(40, 190, 7), cricket(100, 168, 7), cricket(160, 190, 7)]

  return {
    behind: arches.map((arch, index) =>
      ctx.sticker(arch, { at: [centers[index], 230], entrance: 'slap' })
    ),
    front: [
      ctx.sticker(padlock, { at: [100, 216] }),
      ...guards.map((guard, index) =>
        ctx.sticker(guard, { at: [centers[index], index === 1 ? 168 : 190] })
      ),
    ],
    motions: [
      ...arches.map((arch, index) => sway(arch, 1.1, 1700 + index * 230, -index * 400)),
      sway(padlock, 6, 1300, -300),
      ...guards.map((guard, index) =>
        motion(
          guard,
          [
            { transform: 'translateY(0px) scale(1, 1)' },
            { transform: 'translateY(-7px) scale(0.94, 1.06)' },
          ],
          { duration: 470, delay: -index * 160 }
        )
      ),
    ],
    figureTransform: 'translate(28, 4) scale(0.72)',
  }
}

/**
 * 9. Compounding error: a bridge of planks.
 *
 * Every plank holds on its own. The far ones are drawn cracked and fading, which
 * is the multiplication in the article made visible: the chain does not fail at
 * a step, it fails at its length.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function chain(ctx) {
  const planks = [0, 1, 2, 3, 4, 5, 6].map((index) => {
    const x = 14 + index * 26
    // Confidence decays down the bridge, and the drawing decays with it.
    const opacity = Math.max(0.22, 1 - index * 0.13)
    return pivot(`${x + 11}px 214px`, [
      s('rect', { x, y: 210, width: 22, height: 7, rx: 2, fill: ctx.wood, opacity }),
      index > 2
        ? s('path', {
            d: `M${x + 8} 210 l3 3.5 -3 3.5`,
            stroke: ctx.woodDark,
            'stroke-width': 1.4,
            fill: 'none',
            opacity,
          })
        : null,
    ])
  })

  // The bindings, under the deck. Above it they cut straight through his shins.
  const ropes = s('path', {
    d: 'M8 220 Q100 213 192 220',
    stroke: LINE,
    'stroke-width': 1.4,
    fill: 'none',
    opacity: 0.7,
  })

  return {
    /*
     * Laid down one plank at a time from the near bank, which is the order he
     * walks them. Each fading plank takes its border with it, because the
     * sticker's edge is cut from the plank's own alpha.
     */
    behind: [
      waves(228),
      ropes,
      ...planks.map((plank, index) =>
        ctx.sticker(plank, { at: [25 + index * 26, 217], entrance: 'slap' })
      ),
    ],
    motions: planks.map((plank, index) =>
      motion(
        plank,
        [
          { transform: `rotate(${-0.5 - index * 0.7}deg) translateY(0px)` },
          { transform: `rotate(${0.5 + index * 0.7}deg) translateY(${index * 0.5}px)` },
        ],
        { duration: 1500 - index * 90, delay: -index * 180 }
      )
    ),
    figureTransform: 'translate(-22, 32) scale(0.8)',
  }
}

/**
 * 10. The harness: the bench does half the work.
 *
 * A list nailed up before any carving starts, a sheet of progress that survives
 * the session, and a rope tied back to the bench so there is always a way home.
 * Those are the three structures from the Anthropic experiment, as furniture.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function workshop(ctx) {
  const bench = s('g', null, [
    s('rect', { x: 0, y: 212, width: 200, height: 9, rx: 3, fill: ctx.wood }),
    s('rect', { x: 18, y: 221, width: 8, height: 19, fill: ctx.colors.shade }),
    s('rect', { x: 174, y: 221, width: 8, height: 19, fill: ctx.colors.shade }),
  ])

  /*
   * Drawn at full strength and driven to zero by the write loop, not the other
   * way round. Under prefers-reduced-motion nothing animates, and a checklist
   * whose resting state is "no items done" would be saying the opposite of what
   * this scene is about.
   */
  const ticks = [0, 1, 2, 3].map((index) =>
    s('path', {
      d: `M14 ${60 + index * 14} l4 4 l7 -8`,
      stroke: LEAF,
      'stroke-width': 2,
      fill: 'none',
      'stroke-linecap': 'round',
    })
  )

  // Nailed up at the top, so it swings from there.
  const board = pivot('34px 46px', [
    s('rect', { x: 6, y: 44, width: 56, height: 66, rx: 4, fill: PAPER, stroke: ctx.woodDark, 'stroke-width': 2 }),
    ...[0, 1, 2, 3].map((index) =>
      s('path', {
        d: `M29 ${62 + index * 14} h26`,
        stroke: LINE,
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
      })
    ),
    ...ticks,
  ])

  const progress = sheet({ x: 148, y: 52, width: 46, height: 60, rows: 4, tilt: 4 })
  const pin = s('circle', { cx: 171, cy: 54, r: 3.4, fill: ROSE })

  const rope = s('path', {
    d: 'M112 176 Q152 200 178 218',
    stroke: FLAME,
    'stroke-width': 2.4,
    fill: 'none',
    'stroke-linecap': 'round',
    style: { transformBox: 'view-box', transformOrigin: '178px 218px' },
  })

  /*
   * Stickers arrive in the order they are cut, so this is the order the bench
   * assembles in: the bench, the list nailed above it, the sheet, and the pin
   * that holds the sheet up.
   *
   * The bench is a sticker but does not sway: it is the floor under his feet,
   * and he would slide off it.
   */
  const benchSticker = ctx.sticker(bench, { at: [100, 221], entrance: 'slap' })
  const boardSticker = ctx.sticker(board, { at: [34, 110], entrance: 'slap' })

  // The sheet hangs from its pin and swings from there, pin and all.
  const pinned = pivot('171px 54px', [
    ctx.sticker(progress.group, { at: [171, 112], entrance: 'slap' }),
    ctx.sticker(pin, { at: [171, 54] }),
  ])

  return {
    behind: [benchSticker, boardSticker, pinned],
    // Tied to him from the start, so it is already there when he lands.
    front: [ctx.sticker(rope, { at: [178, 218], entrance: 'none' })],
    motions: [
      sway(board, 1.5, 2300, -700),
      // Ticked off in order and left ticked: a checklist that only ever shows one
      // item done is not a checklist.
      ...write(ticks, 700),
      sway(pinned, 1.8, 2000),
      motion(rope, [{ transform: 'rotate(-1.6deg)' }, { transform: 'rotate(1.6deg)' }], {
        duration: 1600,
      }),
    ],
    figureTransform: 'translate(6, 6) scale(0.92)',
  }
}

/**
 * 11. The wrong tool: a painted rail on one side, open sea on the other.
 *
 * The signpost has no words on it because the choice is not a label, it is the
 * shape of the ground: one side is measured out in advance, the other is not.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function crossroads(ctx) {
  /*
   * He stands on the left, at the fork. The signpost is off to his right rather
   * than under him: at this scale a post through the middle of the composition
   * lands on his shins and both boards read as belt buckles.
   */
  const rail = pivot('31px 181px', [
    s('path', { d: 'M56 158 L6 204', stroke: RAIL, 'stroke-width': 5, 'stroke-linecap': 'round' }),
    ...[0, 1, 2].map((index) =>
      s('path', {
        d: `M${46 - index * 15} ${167 + index * 14} l-8 6`,
        stroke: RAIL,
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
      })
    ),
  ])

  const sea = s('g', null, [
    s('path', {
      d: 'M70 160 Q132 180 198 192',
      stroke: WATER,
      'stroke-width': 4,
      fill: 'none',
      'stroke-linecap': 'round',
      opacity: 0.5,
    }),
    waves(212),
  ])

  const signpost = pivot('149px 176px', [
    s('rect', { x: 146, y: 108, width: 6, height: 68, rx: 2, fill: ctx.woodDark }),
    // Grey pennant back toward the rail, accent pennant out to sea.
    s('path', { d: 'M146 118 L120 118 L112 123 L120 128 L146 128 Z', fill: RAIL }),
    s('path', { d: 'M152 138 L180 138 L188 143 L180 148 L152 148 Z', fill: ROSE }),
  ])

  return {
    // The sea is not a sticker: it is open water, not a thing anyone put there.
    behind: [ctx.sticker(rail, { at: [31, 181], entrance: 'slap' }), sea],
    // Planted, so it pops up out of the ground rather than out of the air.
    front: [ctx.sticker(signpost, { at: [149, 176] })],
    motions: [
      sway(rail, 0.6, 2700, -1100),
      motion(signpost, [{ transform: 'rotate(-2deg)' }, { transform: 'rotate(2deg)' }], {
        duration: 1900,
      }),
      motion(sea, [{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }], {
        duration: 2400,
      }),
    ],
    figureTransform: 'translate(-26, -30) scale(0.82)',
  }
}

/**
 * 12. The whole arc, as four steps up.
 *
 * A log that talks, the same log with a lantern, the puppet on a painted rail,
 * the puppet holding its own cross. He stands on the top one, which is the only
 * step in the deck he reached by deciding to.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function arc(ctx) {
  /*
   * The run is tight rather than sprawling so the top tread lands under the
   * figure's feet. It is worth the fiddliness: a puppet standing next to the
   * step he is meant to be standing on undoes the whole image.
   */
  const TREAD = 54
  const steps = [
    { x: 8, y: 216 },
    { x: 40, y: 190 },
    { x: 72, y: 164 },
    { x: 104, y: 138 },
  ]

  const treads = steps.map(({ x, y }) =>
    s('rect', { x, y, width: TREAD, height: 8, rx: 3, fill: ctx.wood })
  )

  const lights = steps.map(({ x, y }) =>
    s('rect', {
      x,
      y,
      width: TREAD,
      height: 8,
      rx: 3,
      fill: ROSE,
      opacity: 0,
      filter: `url(#${ctx.gradientId})`,
    })
  )

  /*
   * An emblem above each of the first three steps: a log that talks, the lantern
   * that was added to it, the rail it was walked along. The fourth step has no
   * emblem because the figure is standing on it, holding its own bar. Drawing one
   * there put a control cross across his shins.
   */
  const emblems = [
    pivot('33px 213px', [
      s('rect', { x: 21, y: 204, width: 24, height: 9, rx: 4, fill: ctx.colors.shade }),
    ]),
    pivot('60.5px 187px', [
      s('rect', { x: 54, y: 174, width: 13, height: 13, rx: 2, fill: FLAME }),
      s('rect', { x: 57, y: 177, width: 7, height: 7, rx: 1, fill: '#FFF3D6' }),
    ]),
    pivot('99px 157px', [
      s('rect', { x: 78, y: 152, width: 42, height: 3.5, rx: 1.75, fill: RAIL }),
      ...[82, 96, 110].map((cx) =>
        s('circle', { cx, cy: 153.75, r: 3, fill: '#FFFFFF', stroke: RAIL, 'stroke-width': 1.6 })
      ),
    ]),
  ]
  const emblemBases = [
    [33, 213],
    [60.5, 187],
    [99, 157],
  ]

  return {
    /*
     * The treads are slapped down from the bottom step up, the way he climbed
     * them, and then hold still: he is standing on the top one. The lights stay
     * outside the stickers, laid over the treads, so the chase is a glow on the
     * step and not a step changing shape.
     */
    behind: [
      ...treads.map((tread, index) =>
        ctx.sticker(tread, {
          at: [steps[index].x + TREAD / 2, steps[index].y + 8],
          entrance: 'slap',
        })
      ),
      ...lights,
      ...emblems.map((emblem, index) =>
        ctx.sticker(emblem, { at: /** @type {[number, number]} */ (emblemBases[index]) })
      ),
    ],
    motions: [
      ...chase(lights, 700),
      ...emblems.map((emblem, index) =>
        motion(
          emblem,
          [
            { transform: 'translateY(0px) rotate(-3deg) scale(1.03, 0.97)' },
            { transform: 'translateY(-2.5px) rotate(3deg) scale(0.98, 1.02)' },
          ],
          { duration: 820 + index * 110, delay: -index * 260 }
        )
      ),
    ],
    figureTransform: 'translate(70, 6) scale(0.6)',
  }
}

/**
 * The zoom into his head, with the model lit inside it.
 *
 * This is the one scene here that does not belong to the agentic track. It is
 * the slide right after "O cérebro artificial", where the story stops being
 * "there is a brain in there" and becomes "here is what it looks like, and here
 * is whose you can buy".
 *
 * The head is the whole drawing here. It goes back through `inFigure`, so it is
 * the figure rather than scenery beside one, and there is no body: this slide is
 * about what is inside his head, and a puppet standing next to it was one thing
 * too many in a column 156 pixels wide.
 *
 * It is drawn from scratch rather than by scaling the real head up, and that is
 * not a stylistic preference. `.puppet` is `overflow: visible` (css/keynote.css,
 * required by the FLIP maths), so nothing is clipped to the viewBox and the rest
 * of the body would paint over the copy column; the idle is a translate in the
 * figure's own user space, so the same scale turns breathing into bouncing; and
 * the band above his eyes is about four units tall against fifty two wide, which
 * no three layer network is legible in.
 *
 * Drawing it costs one head shape and buys every coordinate, including a skull
 * tall enough to hold a network and a face low enough to leave it room. The
 * eyes, the wedge of a nose and the mouth are the same three marks in the same
 * arrangement as the puppet's, which is all it takes for it to still read as his.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function neural(ctx) {
  const HEAD = { x: 20, y: 18, w: 160, h: 192, rx: 44 }
  const PANEL = { x: 36, y: 40, w: 128, h: 94 }

  // Three columns, all centred on the panel's middle so the mesh reads as a
  // funnel narrowing to an answer rather than as a grid.
  const COLUMNS = [
    { x: 56, ys: [56, 77, 97, 118] },
    { x: 100, ys: [56, 71, 87, 103, 118] },
    { x: 144, ys: [56, 87, 118] },
  ]

  /*
   * Every link, as one path with many subpaths.
   *
   * Thirty five separate <path> elements would be thirty five nodes to build and
   * lay out for a drawing nobody reads line by line. The brain on the previous
   * slide already does it this way (see the link path in ui/puppet.js), and the
   * two heads look like the same network at two magnifications because of it.
   */
  const mesh = COLUMNS.slice(0, -1)
    .flatMap((column, index) =>
      column.ys.flatMap((from) =>
        COLUMNS[index + 1].ys.map(
          (to) => `M${column.x} ${from} L${COLUMNS[index + 1].x} ${to}`
        )
      )
    )
    .join(' ')

  /*
   * Three routes across, lit in turn. A signal has to arrive somewhere to read
   * as a signal, so each one runs input to hidden to output in a single stroke
   * instead of lighting a layer at a time.
   */
  /*
   * Three routes across, lit in turn. A signal has to arrive somewhere to read
   * as a signal, so each one runs input to hidden to output in a single stroke
   * rather than lighting a layer at a time.
   *
   * Not `litTrail`, which is the helper for exactly this shape: it draws its own
   * faint dashed copy underneath, and here the mesh above already is that layer.
   * Both at once put three sets of lines in one small box and the diagram went
   * muddy. Only the bright copy is wanted.
   */
  const routes = [
    'M56 77 L100 56 L144 56',
    'M56 97 L100 87 L144 87',
    'M56 56 L100 103 L144 118',
  ].map(
    (d) =>
      s('path', {
        d,
        stroke: ctx.spark,
        'stroke-width': 2.6,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        fill: 'none',
        opacity: 0,
      })
  )

  const nodes = COLUMNS.flatMap((column) =>
    column.ys.map((y) =>
      s('circle', { cx: column.x, cy: y, r: 6, fill: ctx.spark, filter: `url(#${ctx.gradientId})` })
    )
  )

  // Haloes on the middle column only. On every node at once it was a christmas
  // tree; on the middle one it reads as the layer that is doing the work.
  const haloes = COLUMNS[1].ys.map((y) =>
    s('circle', { cx: COLUMNS[1].x, cy: y, r: 13, fill: ctx.spark, opacity: 0 })
  )

  /*
   * His head, drawn large and in section.
   *
   * The cranium is taller here than on the real figure and the face sits low in
   * it. That is a liberty, and it is the whole reason the drawing works: on the
   * puppet's own proportions the band above the eyes is about four units tall
   * against fifty two wide, and no three layer network is legible in a strip
   * that shape. Sat low, the face leaves a nearly square skull to draw into and
   * still reads as him, because the eyes, the wedge of a nose and the mouth are
   * the same three marks in the same arrangement.
   */
  // The same eyes as the figure's, a catch of light in each, and they blink.
  const eyes = pivot('100px 160px', [
    s('circle', { cx: 64, cy: 160, r: 12, fill: INK }),
    s('circle', { cx: 136, cy: 160, r: 12, fill: INK }),
    s('circle', { cx: 60, cy: 155.5, r: 3.6, fill: '#FFFFFF' }),
    s('circle', { cx: 132, cy: 155.5, r: 3.6, fill: '#FFFFFF' }),
  ])

  const head = [
    s('rect', {
      x: HEAD.x,
      y: HEAD.y,
      width: HEAD.w,
      height: HEAD.h,
      rx: HEAD.rx,
      fill: ctx.colors.body,
    }),

    // The cutaway: the head is open, and this is the recess behind the panel.
    s('rect', {
      x: PANEL.x,
      y: PANEL.y,
      width: PANEL.w,
      height: PANEL.h,
      rx: 10,
      fill: INK,
      opacity: 0.11,
    }),
    s('rect', {
      x: PANEL.x,
      y: PANEL.y,
      width: PANEL.w,
      height: PANEL.h,
      rx: 10,
      fill: 'none',
      stroke: ctx.woodDark,
      'stroke-width': 1.6,
      opacity: 0.5,
    }),

    s('path', { d: mesh, stroke: ctx.spark, 'stroke-width': 1.4, fill: 'none', opacity: 0.4 }),
    ...routes,
    ...haloes,
    ...nodes,

    // The same three marks the puppet has, in the same arrangement, which is all
    // it takes for the head to still be read as his.
    eyes,
    s('path', { d: 'M100 166 L134 174 L100 182 Z', fill: ctx.colors.shade }),
    s('path', {
      d: 'M78 192 Q100 204 122 192',
      stroke: INK,
      'stroke-width': 3.5,
      fill: 'none',
      'stroke-linecap': 'round',
    }),
  ]

  /*
   * What the slide says it is, one sentence long: a model trained on a great
   * deal of text that predicts, one word at a time, what comes next. The books
   * in one corner are the text; the bubble in the other is the next word on its
   * way, its three dots lighting in turn. Both sit in the corners the head's
   * rounding leaves free.
   */
  const dots = [176, 184, 192].map((cx) =>
    s('circle', { cx, cy: 21, r: 2.4, fill: ctx.spark, style: { transformBox: 'view-box', transformOrigin: `${cx}px 21px` } })
  )
  const bubble = pivot('172px 34px', [
    s('path', {
      d: 'M166 10 h32 a6 6 0 0 1 6 6 v10 a6 6 0 0 1 -6 6 h-22 l-8 7 l1 -7 h-3 a6 6 0 0 1 -6 -6 v-10 a6 6 0 0 1 6 -6 Z',
      fill: PAPER,
      stroke: ctx.woodDark,
      'stroke-width': 1.4,
      'stroke-linejoin': 'round',
    }),
    ...dots,
  ])

  const books = pivot('20px 232px', [
    s('rect', { x: 4, y: 218, width: 34, height: 9, rx: 2, fill: ROSE, stroke: ctx.woodDark, 'stroke-width': 1.2 }),
    s('rect', { x: 8, y: 209, width: 30, height: 9, rx: 2, fill: ctx.spark, stroke: ctx.woodDark, 'stroke-width': 1.2 }),
    s('rect', { x: 2, y: 200, width: 32, height: 9, rx: 2, fill: FLAME, stroke: ctx.woodDark, 'stroke-width': 1.2 }),
    s('path', { d: 'M8 222.5 h24 M12 213.5 h22 M6 204.5 h24', stroke: PAPER, 'stroke-width': 1.2, opacity: 0.8 }),
  ])

  return {
    inFigure: head,
    front: [ctx.sticker(bubble, { at: [172, 34] }), ctx.sticker(books, { at: [20, 232] })],
    motions: [
      sway(bubble, 5, 1500),
      sway(books, 1.5, 2200),
      ...dots.map((dot, index) =>
        motion(dot, [{ transform: 'scale(0.7)', opacity: 0.35 }, { transform: 'scale(1.15)', opacity: 1 }], {
          duration: 420,
          delay: -index * 140,
        })
      ),
      ...chase(routes, 700),
      ...chase(haloes, 430),
      motion(eyes, BLINK, { duration: BLINK_PERIOD, delay: -1300, direction: 'normal', easing: 'linear' }),
    ],
  }
}

/* ------------------------- the narrating track ------------------------- */

/*
 * The first track tells Pinocchio's story, one part of an agent per slide, and
 * each slide gets the place that part of the story happens in: the workshop,
 * the night of the wish, the Blue Fairy, the whale, the school, the road out.
 *
 * Most of the free canvas is at the sides, the top corners and the ground: the
 * figure owns the middle column, and on the stages still on strings the strings
 * own the top of it. Those stages also never scale the figure down, because the
 * strings are drawn outside it and would stop meeting his head.
 */

const SKIN_TONE = '#F3C9A2'
const SKY = '#DCE6FF'
const MOUTH = '#C2557A'
const RIB = '#F0C2D2'

/**
 * Specks that drift and fade: sawdust, sparks, bubbles, confetti. Doodles, not
 * stickers, because they are air rather than objects. Every speck runs the same
 * loop offset by its place in the list, so the stream never pulses in unison;
 * at rest, as under reduced motion, they are specks where they were drawn.
 *
 * @param {ReadonlyArray<[number, number]>} points
 * @param {Object} config
 * @param {string | ReadonlyArray<string>} config.color One, or one per speck in turn.
 * @param {number} [config.dx]
 * @param {number} [config.dy] Negative rises, positive falls.
 * @param {number} [config.duration]
 * @param {number} [config.size]
 * @param {'dot' | 'ring' | 'chip'} [config.shape]
 * @returns {{ nodes: SVGElement[], motions: SceneMotion[] }}
 */
function drift(points, { color, dx = 0, dy = -22, duration = 2600, size = 1.8, shape = 'dot' }) {
  /** @param {number} index */
  const paint = (index) => (typeof color === 'string' ? color : color[index % color.length])

  const nodes = points.map(([x, y], index) => {
    const style = { transformBox: 'view-box', transformOrigin: `${x}px ${y}px` }
    if (shape === 'chip') {
      return s('rect', {
        x: x - size,
        y: y - size * 0.6,
        width: size * 2,
        height: size * 1.2,
        rx: 0.6,
        fill: paint(index),
        style,
      })
    }
    if (shape === 'ring') {
      return s('circle', { cx: x, cy: y, r: size, fill: 'none', stroke: paint(index), 'stroke-width': 1.2, style })
    }
    return s('circle', { cx: x, cy: y, r: size, fill: paint(index), style })
  })

  const turn = shape === 'chip' ? 220 : 0
  const motions = nodes.map((node, index) =>
    motion(
      node,
      [
        { offset: 0, opacity: 0, transform: 'translate(0px, 0px) scale(0.6) rotate(0deg)' },
        { offset: 0.2, opacity: 1 },
        { offset: 1, opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(1) rotate(${turn}deg)` },
      ],
      {
        duration: duration + (index % 3) * 180,
        delay: -(index * duration) / nodes.length,
        direction: 'normal',
        easing: 'ease-out',
      }
    )
  )

  return { nodes, motions }
}

/**
 * A four-pointed twinkle, the shape every sparkle in the deck uses.
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {string} color
 * @returns {SVGPathElement}
 */
function sparkle(x, y, r, color) {
  return s('path', {
    d: `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`,
    fill: color,
    style: { transformBox: 'view-box', transformOrigin: `${x}px ${y}px` },
  })
}

/**
 * Sparkles that breathe in and out, each on its own beat.
 * @param {ReadonlyArray<[number, number, number]>} spots x, y and size.
 * @param {string | ReadonlyArray<string>} color
 * @returns {{ nodes: SVGElement[], motions: SceneMotion[] }}
 */
function twinkles(spots, color) {
  const nodes = spots.map(([x, y, r], index) =>
    sparkle(x, y, r, typeof color === 'string' ? color : color[index % color.length])
  )
  const motions = nodes.map((node, index) =>
    motion(
      node,
      [
        { transform: 'scale(0.45) rotate(0deg)', opacity: 0.35 },
        { transform: 'scale(1.1) rotate(45deg)', opacity: 1 },
      ],
      { duration: 900 + (index % 4) * 170, delay: -index * 310 }
    )
  )
  return { nodes, motions }
}

/**
 * Geppetto's bench, under the feet of the three workshop stages. Ground, so it
 * never sways: he stands on it.
 * @param {SceneContext} ctx
 * @returns {SVGGElement}
 */
function workbench(ctx) {
  return ctx.sticker(
    s('g', null, [
      s('rect', { x: 2, y: 221, width: 196, height: 8, rx: 3, fill: ctx.wood }),
      s('path', {
        d: 'M10 225 h40 M80 225 h30 M140 225 h46',
        stroke: ctx.colors.light,
        'stroke-width': 1.2,
        'stroke-linecap': 'round',
        opacity: 0.8,
      }),
      s('rect', { x: 14, y: 229, width: 7, height: 11, fill: ctx.woodDark }),
      s('rect', { x: 179, y: 229, width: 7, height: 11, fill: ctx.woodDark }),
    ]),
    { at: [100, 229], entrance: 'slap' }
  )
}

/**
 * A lamp hanging from the ceiling, swinging a little on its cord.
 * @param {number} x
 * @param {SceneContext} ctx
 * @returns {{ lamp: SVGGElement, glow: SVGElement }}
 */
function hangingLamp(x, ctx) {
  const glow = s('circle', {
    cx: x,
    cy: 40,
    r: 12,
    fill: '#FFF3D6',
    opacity: 0.9,
    filter: `url(#${ctx.gradientId})`,
    style: { transformBox: 'view-box', transformOrigin: `${x}px 40px` },
  })
  const lamp = pivot(`${x}px 0px`, [
    s('line', { x1: x, y1: 0, x2: x, y2: 22, stroke: ctx.woodDark, 'stroke-width': 1.6 }),
    glow,
    s('path', { d: `M${x - 13} 22 L${x + 13} 22 L${x + 8} 34 L${x - 8} 34 Z`, fill: FLAME }),
    s('rect', { x: x - 3, y: 18, width: 6, height: 5, rx: 1.5, fill: ctx.woodDark }),
  ])
  return { lamp, glow }
}

/**
 * 1. The block of wood on the bench, with the tools that are about to shape it.
 *
 * The opening slide says he is capable but has no direction yet, so the room is
 * all potential: a rack of tools, a lamp on, shavings already curling off him.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function wood(ctx) {
  const rack = pivot('30px 38px', [
    s('rect', { x: 8, y: 36, width: 46, height: 6, rx: 3, fill: ctx.woodDark }),
    // A hammer and a chisel, hung up by their handles.
    s('line', { x1: 20, y1: 42, x2: 20, y2: 80, stroke: ctx.wood, 'stroke-width': 4, 'stroke-linecap': 'round' }),
    s('rect', { x: 11, y: 78, width: 18, height: 9, rx: 2, fill: RAIL }),
    s('rect', { x: 37, y: 42, width: 6, height: 24, rx: 2, fill: FLAME }),
    s('path', { d: 'M38 66 h4 v14 l-2 4 l-2 -4 z', fill: '#C9CDD4' }),
  ])

  const { lamp, glow } = hangingLamp(166, ctx)

  const mallet = pivot('176px 216px', [
    s('rect', { x: 152, y: 204, width: 22, height: 13, rx: 3, fill: ctx.woodDark }),
    s('rect', { x: 172, y: 208, width: 24, height: 5, rx: 2.5, fill: ctx.colors.light }),
  ])

  const curls = [
    [36, 216],
    [56, 218],
    [142, 218],
  ].map(([x, y]) =>
    pivot(`${x}px ${y}px`, [
      s('path', {
        d: `M${x - 6} ${y} q3 -7 8 -3 q3 3 -1 5 q-3 1 -3 -2`,
        stroke: ctx.colors.light,
        'stroke-width': 2.2,
        fill: 'none',
        'stroke-linecap': 'round',
      }),
    ])
  )

  const dust = drift(
    [
      [44, 214],
      [70, 216],
      [128, 215],
      [150, 213],
      [60, 212],
      [138, 216],
    ],
    { color: ctx.colors.light, dy: -30, dx: 6, size: 1.6 }
  )

  return {
    behind: [
      workbench(ctx),
      ctx.sticker(rack, { at: [30, 38], entrance: 'slap' }),
      ctx.sticker(lamp, { at: [166, 0] }),
      ...dust.nodes,
    ],
    front: [
      ctx.sticker(mallet, { at: [174, 216] }),
      ...curls.map((curl, index) => ctx.sticker(curl, { at: [[36, 56, 142][index], 216] })),
    ],
    motions: [
      sway(rack, 2.2, 2300),
      sway(lamp, 5, 1900, -500),
      motion(glow, [{ transform: 'scale(0.85)', opacity: 0.6 }, { transform: 'scale(1.15)', opacity: 1 }], {
        duration: 1300,
      }),
      motion(mallet, [{ transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }], { duration: 1500 }),
      ...curls.map((curl, index) => sway(curl, 9, 900 + index * 140, -index * 220)),
      ...dust.motions,
    ],
  }
}

/**
 * 2. The brain arrives in a crate, already made, and is fitted in.
 *
 * The sparks run from the open crate to his head along one dashed arc, which is
 * the slide's whole claim drawn once: the model came from somewhere else, ready.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function brain(ctx) {
  const crate = pivot('31px 222px', [
    s('rect', { x: 8, y: 194, width: 46, height: 28, rx: 3, fill: ctx.wood, stroke: ctx.woodDark, 'stroke-width': 1.8 }),
    s('path', { d: 'M8 203 h46 M8 212 h46', stroke: ctx.woodDark, 'stroke-width': 1.2, opacity: 0.6 }),
    // The lid, thrown back on its hinge.
    s('rect', {
      x: 2,
      y: 182,
      width: 30,
      height: 6,
      rx: 2,
      fill: ctx.colors.light,
      stroke: ctx.woodDark,
      'stroke-width': 1.4,
      transform: 'rotate(-28 8 194)',
    }),
    // A network badge on the side: the label on the box.
    s('circle', { cx: 31, cy: 208, r: 7, fill: PAPER }),
    s('path', {
      d: 'M27 210 L31 204 L35 210 Z',
      stroke: ctx.spark,
      'stroke-width': 1.4,
      fill: 'none',
      'stroke-linejoin': 'round',
    }),
  ])

  const route = litTrail(['M34 190 Q34 128 78 96'], 900, ctx.spark)

  const sparks = drift(
    [
      [26, 192],
      [34, 190],
      [40, 192],
      [30, 194],
    ],
    { color: ctx.spark, dy: -34, dx: 10, size: 1.8, duration: 1900 }
  )

  const blueprint = sheet({ x: 150, y: 146, width: 42, height: 54, rows: 3, tilt: 6 })
  const glyph = s('path', {
    d: 'M161 182 L171 172 L181 182 M161 182 h20',
    stroke: ctx.spark,
    'stroke-width': 1.6,
    fill: 'none',
    'stroke-linejoin': 'round',
    transform: 'rotate(6 171 173)',
  })
  const pinned = pivot('171px 146px', [
    ctx.sticker(s('g', null, [blueprint.group, glyph]), { at: [171, 200], entrance: 'slap' }),
  ])

  const shine = twinkles(
    [
      [60, 70, 5],
      [150, 84, 4],
      [168, 124, 3],
    ],
    [ctx.spark, FLAME]
  )

  return {
    behind: [workbench(ctx), ...route.nodes, ctx.sticker(crate, { at: [31, 222], entrance: 'slap' }), pinned],
    front: [...sparks.nodes, ...shine.nodes],
    motions: [
      ...route.motions,
      ...sparks.motions,
      ...shine.motions,
      motion(crate, [{ transform: 'rotate(-1.5deg)' }, { transform: 'rotate(1.5deg)' }], { duration: 700 }),
      sway(pinned, 2, 2100),
    ],
  }
}

/**
 * 2b. The production line: brains coming off a belt, one after another, every
 * one already made. His head is open, with an empty socket in it, and the belt
 * beside the slide (ui/keynote-blocks.js, `assembly`) is where one is picked to
 * go in. The brains here only ride past: they are the factory, not the choice.
 *
 * The belt is the ground he stands on, so it never sways; what moves is what a
 * belt moves: its rollers turn, its chevrons travel, and its load goes by.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function assembly(ctx) {
  const BELT = '#3A3D45'
  const BRAIN = '#F4A6C6'
  const BRAIN_DARK = '#D9709C'

  const rollers = [16, 52, 88, 124, 160, 184].map((x) =>
    s('g', { style: { transformBox: 'view-box', transformOrigin: `${x}px 228px` } }, [
      s('circle', { cx: x, cy: 228, r: 4.2, fill: '#5A5E68', stroke: '#8D929C', 'stroke-width': 1 }),
      s('path', { d: `M${x - 3} 228 h6 M${x} 225 v6`, stroke: '#C9CDD4', 'stroke-width': 1 }),
    ])
  )

  // The chevrons on the belt's face, one group sliding by exactly one gap so the
  // loop has no seam.
  const chevrons = s(
    'g',
    null,
    Array.from({ length: 13 }, (_, index) => {
      const x = 2 + index * 16
      return s('path', {
        d: `M${x} 223 l5 3 -5 3`,
        stroke: '#6B7080',
        'stroke-width': 1.3,
        fill: 'none',
        'stroke-linecap': 'round',
      })
    })
  )

  // Unique per figure, like the glow it is named after: two figures of this
  // stage in the document at once (a FLIP, a menu card) must not share it.
  const clipId = `${ctx.gradientId}-belt`
  const belt = s('g', null, [
    s('clipPath', { id: clipId }, [s('rect', { x: 4, y: 220, width: 192, height: 16, rx: 8 })]),
    s('rect', { x: 4, y: 220, width: 192, height: 16, rx: 8, fill: BELT }),
    s('rect', { x: 8, y: 221, width: 184, height: 2, rx: 1, fill: '#5A5E68' }),
    s('g', { 'clip-path': `url(#${clipId})` }, [chevrons]),
    ...rollers,
  ])

  /**
   * One brain on the belt: two lobes and a fold.
   * @param {number} x
   * @returns {SVGGElement}
   */
  const load = (x) =>
    s('g', { style: { transformBox: 'view-box', transformOrigin: `${x}px 212px` } }, [
      s('circle', { cx: x - 4, cy: 213, r: 6.5, fill: BRAIN }),
      s('circle', { cx: x + 4, cy: 213, r: 6.5, fill: BRAIN }),
      s('path', {
        d: `M${x - 6} 211 q2 -3 4 0 t4 0 t4 0 M${x} 207 v12`,
        stroke: BRAIN_DARK,
        'stroke-width': 1.2,
        fill: 'none',
        'stroke-linecap': 'round',
      }),
    ])
  const riders = [0, 1, 2].map(() => load(18))

  /**
   * A gear: a hub, eight teeth and a hole.
   * @param {number} cx
   * @param {number} cy
   * @param {number} r
   * @param {string} fill
   * @returns {SVGGElement}
   */
  const gear = (cx, cy, r, fill) =>
    s('g', { style: { transformBox: 'view-box', transformOrigin: `${cx}px ${cy}px` } }, [
      ...Array.from({ length: 8 }, (_, index) =>
        s('rect', {
          x: cx - r * 0.22,
          y: cy - r - r * 0.32,
          width: r * 0.44,
          height: r * 0.5,
          rx: 1,
          fill,
          transform: `rotate(${index * 45} ${cx} ${cy})`,
        })
      ),
      s('circle', { cx, cy, r, fill }),
      s('circle', { cx, cy, r: r * 0.38, fill: PAPER }),
    ])
  const bigGear = gear(30, 46, 11, '#9AA1AE')
  const smallGear = gear(48, 62, 7, ctx.wood)

  const shine = twinkles(
    [
      [72, 62, 4],
      [130, 60, 5],
      [150, 96, 3],
    ],
    [ctx.spark, FLAME]
  )

  return {
    behind: [
      ctx.sticker(s('g', null, [bigGear, smallGear]), { at: [38, 54], entrance: 'pop' }),
      belt,
      ...riders,
    ],
    front: [...shine.nodes],
    motions: [
      ...rollers.map((roller) =>
        motion(roller, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
          duration: 1400,
          direction: 'normal',
          easing: 'linear',
        })
      ),
      motion(chevrons, [{ transform: 'translateX(0px)' }, { transform: 'translateX(16px)' }], {
        duration: 700,
        direction: 'normal',
        easing: 'linear',
      }),
      // The load rides the whole belt and fades at both ends, so nothing
      // travels off the drawing and over the copy beside it.
      ...riders.map((rider, index) =>
        motion(
          rider,
          [
            { transform: 'translateX(0px)', opacity: 0, offset: 0 },
            { transform: 'translateX(16px)', opacity: 1, offset: 0.1 },
            { transform: 'translateX(148px)', opacity: 1, offset: 0.9 },
            { transform: 'translateX(164px)', opacity: 0, offset: 1 },
          ],
          { duration: 5400, delay: -index * 1800, direction: 'normal', easing: 'linear' }
        )
      ),
      motion(bigGear, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
        duration: 6000,
        direction: 'normal',
        easing: 'linear',
      }),
      motion(smallGear, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-360deg)' }], {
        duration: 3800,
        direction: 'normal',
        easing: 'linear',
      }),
      ...shine.motions,
    ],
  }
}

/**
 * 3. The naming: a sign over the bench and a name tag, in a little shower of
 * confetti. The letters are scribbles on purpose: this is a picture of a name,
 * not one particular name.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function named(ctx) {
  const sign = pivot('34px 16px', [
    s('path', { d: 'M16 16 L12 36 M52 16 L56 36', stroke: ctx.woodDark, 'stroke-width': 1.4 }),
    s('rect', { x: 6, y: 34, width: 56, height: 26, rx: 4, fill: ctx.colors.light, stroke: ctx.woodDark, 'stroke-width': 2 }),
    s('path', {
      d: 'M14 49 q3 -8 6 0 t6 0 t6 0 t6 0 t6 0 t6 0',
      stroke: INK,
      'stroke-width': 2,
      fill: 'none',
      'stroke-linecap': 'round',
    }),
  ])

  const tag = pivot('171px 152px', [
    s('rect', { x: 150, y: 138, width: 42, height: 30, rx: 5, fill: PAPER, stroke: LINE, 'stroke-width': 1.2 }),
    s('rect', { x: 150, y: 138, width: 42, height: 9, rx: 4, fill: ROSE }),
    s('path', { d: 'M157 158 q3 -5 6 0 t6 0 t6 0 t6 0', stroke: INK, 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }),
  ])

  const confetti = drift(
    [
      [12, 8],
      [40, 4],
      [64, 10],
      [150, 6],
      [176, 2],
      [196, 10],
      [28, 2],
      [186, 14],
    ],
    { color: [ROSE, FLAME, PLUM, LEAF], dy: 70, dx: 6, size: 2.4, shape: 'chip', duration: 2800 }
  )

  const shine = twinkles(
    [
      [60, 86, 5],
      [146, 80, 6],
      [160, 116, 3],
    ],
    FLAME
  )

  return {
    behind: [workbench(ctx), ...confetti.nodes, ctx.sticker(sign, { at: [34, 16], entrance: 'slap' })],
    front: [ctx.sticker(tag, { at: [171, 152] }), ...shine.nodes],
    motions: [
      sway(sign, 3, 2000),
      motion(
        tag,
        [
          { transform: 'translateY(0px) rotate(-5deg)' },
          { transform: 'translateY(-4px) rotate(4deg)' },
        ],
        { duration: 1300 }
      ),
      ...confetti.motions,
      ...shine.motions,
    ],
  }
}

/**
 * 4. The wish upon a star: a night with a moon, a candle on the sill, and the
 * wish travelling from the star down to him.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function purpose(ctx) {
  const moon = pivot('30px 36px', [
    s('path', { d: 'M38 14 a22 22 0 1 0 0 44 a17 17 0 1 1 0 -44 Z', fill: '#FFD966' }),
    s('circle', { cx: 22, cy: 40, r: 2.2, fill: '#F2CF7A' }),
    s('circle', { cx: 28, cy: 50, r: 1.6, fill: '#F2CF7A' }),
  ])

  const cloud = (/** @type {number} */ x, /** @type {number} */ y) =>
    pivot(`${x}px ${y}px`, [
      s('path', {
        d: `M${x - 18} ${y + 6} q-2 -10 9 -10 q3 -8 12 -4 q8 -4 12 4 q8 0 6 10 Z`,
        fill: PAPER,
        stroke: LINE,
        'stroke-width': 1.2,
      }),
    ])
  const clouds = [cloud(22, 96), cloud(176, 104)]

  const candle = pivot('174px 224px', [
    s('ellipse', { cx: 174, cy: 222, rx: 14, ry: 4, fill: ctx.woodDark }),
    s('rect', { x: 168, y: 196, width: 12, height: 26, rx: 2, fill: PAPER, stroke: LINE, 'stroke-width': 1 }),
  ])
  const flame = s('path', {
    d: 'M174 182 q6 8 0 14 q-6 -6 0 -14 Z',
    fill: FLAME,
    style: { transformBox: 'view-box', transformOrigin: '174px 196px' },
  })

  const wish = litTrail(['M150 66 Q170 110 120 150'], 760, ROSE)

  const stars = twinkles(
    [
      [72, 22, 3.5],
      [130, 14, 3],
      [188, 34, 4],
      [10, 74, 3],
      [184, 70, 2.5],
      [60, 120, 2.5],
    ],
    [FLAME, ctx.spark]
  )

  return {
    behind: [
      ...stars.nodes,
      ...wish.nodes,
      ctx.sticker(moon, { at: [30, 36] }),
      ...clouds.map((cloudy, index) => ctx.sticker(cloudy, { at: [[22, 176][index], 100], entrance: 'slap' })),
    ],
    front: [ctx.sticker(candle, { at: [174, 224], entrance: 'slap' }), flame],
    motions: [
      ...stars.motions,
      ...wish.motions,
      motion(moon, [{ transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }], { duration: 2600 }),
      ...clouds.map((cloudy, index) =>
        motion(cloudy, [{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }], {
          duration: 2600 + index * 500,
          delay: -index * 900,
        })
      ),
      motion(
        flame,
        [
          { transform: 'scale(0.9, 1.05) rotate(-4deg)' },
          { transform: 'scale(1.1, 0.92) rotate(4deg)' },
        ],
        { duration: 260 }
      ),
    ],
  }
}

/**
 * 5. The Blue Fairy, wand raised, and the life she gives running down to the
 * heart in a trail of sparkles.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function soul(ctx) {
  const fairy = pivot('34px 44px', [
    s('ellipse', { cx: 26, cy: 34, rx: 6, ry: 11, fill: SKY, opacity: 0.95 }),
    s('ellipse', { cx: 42, cy: 34, rx: 6, ry: 11, fill: SKY, opacity: 0.95 }),
    s('path', { d: 'M22 60 L34 32 L46 60 Z', fill: WATER }),
    s('circle', { cx: 34, cy: 26, r: 7, fill: SKIN_TONE }),
    s('path', { d: 'M27 24 q7 -10 14 0', stroke: '#F2CF7A', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }),
    s('line', { x1: 44, y1: 40, x2: 58, y2: 28, stroke: FLAME, 'stroke-width': 2, 'stroke-linecap': 'round' }),
    sparkle(60, 26, 5, FLAME),
  ])

  const gift = litTrail(['M62 30 Q96 64 100 140'], 640, ctx.spark)

  const halo = twinkles(
    [
      [150, 66, 5],
      [168, 112, 4],
      [28, 116, 4],
      [164, 172, 3],
      [40, 176, 3.5],
      [130, 40, 3],
    ],
    [WATER, FLAME, ctx.spark]
  )

  const motes = drift(
    [
      [60, 222],
      [86, 226],
      [118, 224],
      [146, 222],
      [100, 228],
    ],
    { color: WATER, dy: -60, dx: -4, size: 1.8, duration: 3000 }
  )

  const glow = s('ellipse', {
    cx: 100,
    cy: 222,
    rx: 52,
    ry: 8,
    fill: WATER,
    opacity: 0.25,
    style: { transformBox: 'view-box', transformOrigin: '100px 222px' },
  })

  return {
    behind: [glow, ...motes.nodes, ...gift.nodes, ...halo.nodes],
    front: [ctx.sticker(fairy, { at: [34, 44] })],
    motions: [
      motion(
        fairy,
        [
          { transform: 'translateY(0px) rotate(-3deg)' },
          { transform: 'translateY(-6px) rotate(3deg)' },
        ],
        { duration: 1100 }
      ),
      motion(glow, [{ transform: 'scale(0.9)', opacity: 0.18 }, { transform: 'scale(1.08)', opacity: 0.32 }], {
        duration: 1400,
      }),
      ...gift.motions,
      ...halo.motions,
      ...motes.motions,
    ],
  }
}

/**
 * 6. Curious, impulsive, easy to convince: three speech bubbles that keep
 * changing their minds, a butterfly he cannot help following, and a mirror.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function personality(ctx) {
  /**
   * @param {number} x
   * @param {number} y
   * @param {SVGElement} glyph
   * @param {number} tail Which way the little tail circle points, -1 or 1.
   */
  const bubble = (x, y, glyph, tail) =>
    pivot(`${x}px ${y}px`, [
      s('circle', { cx: x - 10 * tail, cy: y + 16, r: 2.6, fill: PAPER, stroke: LINE, 'stroke-width': 1 }),
      s('ellipse', { cx: x, cy: y, rx: 15, ry: 12, fill: PAPER, stroke: LINE, 'stroke-width': 1.3 }),
      glyph,
    ])

  const question = s('path', {
    d: 'M22 60 q0 -6 6 -6 q6 0 6 5 q0 4 -5 5 v3 M29 71 v0.5',
    stroke: PLUM,
    'stroke-width': 2.2,
    fill: 'none',
    'stroke-linecap': 'round',
  })
  const exclaim = s('path', {
    d: 'M172 52 v10 M172 67 v0.5',
    stroke: ROSE,
    'stroke-width': 2.6,
    fill: 'none',
    'stroke-linecap': 'round',
  })
  const note = s('path', {
    d: 'M174 120 v-11 l7 -2 v11 M174 120 a2.5 2.5 0 1 1 -0.1 0 M181 118 a2.5 2.5 0 1 1 -0.1 0',
    stroke: ctx.spark,
    'stroke-width': 1.8,
    fill: 'none',
    'stroke-linecap': 'round',
  })

  const bubbles = [bubble(28, 62, question, -1), bubble(172, 60, exclaim, 1), bubble(176, 116, note, 1)]

  const butterfly = pivot('164px 192px', [
    s('ellipse', { cx: 159, cy: 188, rx: 6, ry: 8, fill: ROSE, transform: 'rotate(-20 159 188)' }),
    s('ellipse', { cx: 169, cy: 188, rx: 6, ry: 8, fill: PLUM, transform: 'rotate(20 169 188)' }),
    s('line', { x1: 164, y1: 182, x2: 164, y2: 198, stroke: INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
  ])

  const mirror = pivot('24px 222px', [
    s('line', { x1: 24, y1: 196, x2: 24, y2: 222, stroke: ctx.woodDark, 'stroke-width': 3 }),
    s('rect', { x: 14, y: 219, width: 20, height: 4, rx: 2, fill: ctx.woodDark }),
    s('ellipse', { cx: 24, cy: 178, rx: 14, ry: 19, fill: '#E8F0FF', stroke: ctx.woodDark, 'stroke-width': 3 }),
    s('path', { d: 'M16 172 q3 -8 9 -9', stroke: '#FFFFFF', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }),
  ])

  return {
    behind: [ctx.sticker(mirror, { at: [24, 222], entrance: 'slap' })],
    front: [
      ...bubbles.map((speech, index) =>
        ctx.sticker(speech, { at: [[28, 172, 176][index], [62, 60, 116][index]] })
      ),
      ctx.sticker(butterfly, { at: [164, 192] }),
    ],
    motions: [
      ...bubbles.map((speech, index) =>
        motion(
          speech,
          [
            { transform: 'translateY(0px) scale(0.94)' },
            { transform: 'translateY(-5px) scale(1.06)' },
          ],
          { duration: 820 + index * 160, delay: -index * 300 }
        )
      ),
      // Fluttering, and wandering a loop it never quite closes.
      motion(
        butterfly,
        [
          { offset: 0, transform: 'translate(0px, 0px) scale(1, 1)' },
          { offset: 0.25, transform: 'translate(-8px, -10px) scale(0.6, 1)' },
          { offset: 0.5, transform: 'translate(4px, -18px) scale(1, 1)' },
          { offset: 0.75, transform: 'translate(12px, -6px) scale(0.6, 1)' },
          { offset: 1, transform: 'translate(0px, 0px) scale(1, 1)' },
        ],
        { duration: 2400, direction: 'normal', easing: 'ease-in-out' }
      ),
      sway(mirror, 1.5, 2200),
    ],
  }
}

/**
 * 7. The lie that shows: a warning sign, a fence along the path, and leaves
 * sprouting at the end of the nose, which is the part of the story everybody
 * remembers.
 *
 * Everything here is drawn in front of the figure. The glossary checks that its
 * last term's figure is moving by reading the first <g> in the drawing, and this
 * is the stage that term uses, so nothing behind the body may be a group.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function guardrails(ctx) {
  const shadow = s('ellipse', { cx: 100, cy: 224, rx: 64, ry: 6, fill: INK, opacity: 0.06 })

  const sign = pivot('178px 224px', [
    s('rect', { x: 176, y: 152, width: 5, height: 72, rx: 2, fill: ctx.woodDark }),
    s('path', {
      d: 'M178.5 124 L198 158 L159 158 Z',
      fill: FLAME,
      stroke: ctx.woodDark,
      'stroke-width': 2,
      'stroke-linejoin': 'round',
    }),
    s('path', { d: 'M178.5 134 v12 M178.5 151 v0.5', stroke: INK, 'stroke-width': 3, 'stroke-linecap': 'round' }),
  ])

  const fence = s('g', null, [
    s('rect', { x: 2, y: 204, width: 64, height: 5, rx: 2.5, fill: ctx.colors.light }),
    s('rect', { x: 2, y: 214, width: 64, height: 5, rx: 2.5, fill: ctx.colors.light }),
    ...[8, 30, 52].map((x) => s('rect', { x, y: 196, width: 6, height: 30, rx: 2, fill: ctx.wood })),
  ])

  // Leaves at the tip of the grown nose (ui/puppet.js puts it at x 162).
  const leaves = pivot('160px 104px', [
    s('path', { d: 'M160 104 q2 -12 12 -12 q-2 10 -12 12 Z', fill: LEAF }),
    s('path', { d: 'M158 104 q-8 -8 -4 -16 q6 6 4 16 Z', fill: '#5CC28A' }),
  ])

  const whoosh = ['M168 96 h10', 'M170 106 h14', 'M168 116 h10'].map((d) =>
    s('path', { d, stroke: LINE, 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0 })
  )

  return {
    behind: [shadow],
    front: [
      ctx.sticker(sign, { at: [178, 224] }),
      ctx.sticker(fence, { at: [34, 226], entrance: 'slap' }),
      ctx.sticker(leaves, { at: [160, 104] }),
      ...whoosh,
    ],
    motions: [
      sway(sign, 2, 1700),
      motion(leaves, [{ transform: 'rotate(-10deg)' }, { transform: 'rotate(8deg)' }], { duration: 900 }),
      ...chase(whoosh, 260),
    ],
  }
}

/**
 * 8. Inside the whale: teeth overhead, ribs at the sides, water underfoot, and
 * the lantern he brought being the only reason he can see the way out.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function tools(ctx) {
  /*
   * The upper jaw is an arch, and the teeth hang along it. A straight band read
   * as a theatre curtain; the curve is what makes it a mouth seen from inside.
   */
  /** @param {number} t */
  const arch = (t) => ({ x: -2 + 204 * t, y: (1 - t) ** 2 * 18 + 2 * (1 - t) * t * 44 + t ** 2 * 18 })
  const teeth = Array.from({ length: 9 }, (_, index) => {
    const left = arch((index + 0.12) / 9)
    const right = arch((index + 0.88) / 9)
    const tip = arch((index + 0.5) / 9)
    const r = (/** @type {number} */ n) => Math.round(n * 10) / 10
    return `M${r(left.x)} ${r(left.y - 1)} L${r(tip.x)} ${r(tip.y + 11)} L${r(right.x)} ${r(right.y - 1)} Z`
  }).join(' ')

  const jaw = s('g', null, [
    s('path', { d: 'M-2 8 Q100 -10 202 8 V18 Q100 44 -2 18 Z', fill: MOUTH }),
    s('path', { d: teeth, fill: PAPER, stroke: LINE, 'stroke-width': 1, 'stroke-linejoin': 'round' }),
  ])

  // The dark of the belly, so the ribs read as the inside of something.
  const belly = s('path', {
    d: 'M10 30 Q100 54 190 30 Q204 130 186 226 H14 Q-4 130 10 30 Z',
    fill: '#3B4A86',
    opacity: 0.08,
  })

  const ribs = [
    pivot('8px 40px', [
      s('path', { d: 'M8 40 Q38 120 8 206', stroke: RIB, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }),
    ]),
    pivot('192px 40px', [
      s('path', { d: 'M192 40 Q162 120 192 206', stroke: RIB, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }),
    ]),
  ]

  const raft = s('g', null, [
    s('rect', { x: 52, y: 219, width: 96, height: 8, rx: 3, fill: ctx.wood }),
    s('path', { d: 'M70 219 v8 M90 219 v8 M110 219 v8 M130 219 v8', stroke: ctx.woodDark, 'stroke-width': 1.2 }),
  ])

  const fish = pivot('30px 236px', [
    s('ellipse', { cx: 30, cy: 236, rx: 8, ry: 4.5, fill: FLAME }),
    s('path', { d: 'M22 236 l-6 -4 v8 Z', fill: FLAME }),
    s('circle', { cx: 34, cy: 235, r: 1, fill: INK }),
  ])

  const bubbles = drift(
    [
      [24, 226],
      [176, 228],
      [168, 222],
      [40, 220],
      [186, 220],
    ],
    { color: WATER, dy: -70, size: 2.6, shape: 'ring', duration: 3200 }
  )

  const glow = s('circle', {
    cx: 144,
    cy: 188,
    r: 22,
    fill: FLAME,
    opacity: 0.22,
    filter: `url(#${ctx.gradientId})`,
    style: { transformBox: 'view-box', transformOrigin: '144px 188px' },
  })

  return {
    behind: [
      belly,
      ...ribs.map((rib, index) => ctx.sticker(rib, { at: [[8, 192][index], 40], entrance: 'slap' })),
      ctx.sticker(jaw, { at: [100, 0], entrance: 'slap' }),
      glow,
      ...bubbles.nodes,
      waves(232),
      ctx.sticker(raft, { at: [100, 227], entrance: 'slap' }),
    ],
    front: [ctx.sticker(fish, { at: [30, 236] })],
    motions: [
      ...ribs.map((rib, index) => sway(rib, 1.5, 2400 + index * 300, -index * 700)),
      motion(glow, [{ transform: 'scale(0.85)', opacity: 0.14 }, { transform: 'scale(1.2)', opacity: 0.3 }], {
        duration: 900,
      }),
      motion(
        fish,
        [
          { offset: 0, transform: 'translateX(0px) scaleX(1)' },
          { offset: 0.45, transform: 'translateX(26px) scaleX(1)' },
          { offset: 0.5, transform: 'translateX(26px) scaleX(-1)' },
          { offset: 0.95, transform: 'translateX(0px) scaleX(-1)' },
          { offset: 1, transform: 'translateX(0px) scaleX(1)' },
        ],
        { duration: 4200, direction: 'normal', easing: 'ease-in-out' }
      ),
      ...bubbles.motions,
    ],
  }
}

/**
 * 9. The schoolbook he was meant to read, the school he was meant to walk to,
 * and the circus ticket he traded it for, fluttering just out of reach.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function knowledge(ctx) {
  const bell = pivot('28px 120px', [
    s('path', { d: 'M23 128 q0 -8 5 -8 q5 0 5 8 Z', fill: FLAME }),
    s('circle', { cx: 28, cy: 129, r: 1.4, fill: ctx.woodDark }),
  ])

  const school = s('g', null, [
    s('rect', { x: 20, y: 112, width: 16, height: 18, fill: PAPER, stroke: LINE, 'stroke-width': 1 }),
    bell,
    s('path', { d: 'M2 152 L28 130 L54 152 Z', fill: ROSE }),
    s('rect', { x: 7, y: 150, width: 42, height: 62, fill: PAPER, stroke: LINE, 'stroke-width': 1.2 }),
    s('rect', { x: 22, y: 186, width: 12, height: 26, rx: 1.5, fill: ctx.wood }),
    s('rect', { x: 12, y: 160, width: 11, height: 11, rx: 1, fill: SKY }),
    s('rect', { x: 33, y: 160, width: 11, height: 11, rx: 1, fill: SKY }),
  ])

  const path = s('path', {
    d: 'M28 214 Q60 226 90 222',
    stroke: LINE,
    'stroke-width': 1.8,
    'stroke-dasharray': '4 5',
    fill: 'none',
  })

  const ticket = pivot('175px 128px', [
    s('path', {
      d: 'M156 118 h38 v6 a3 3 0 0 0 0 8 v6 h-38 v-6 a3 3 0 0 0 0 -8 Z',
      fill: FLAME,
      stroke: ctx.woodDark,
      'stroke-width': 1.2,
    }),
    s('path', { d: 'M184 119 v18', stroke: ctx.woodDark, 'stroke-width': 1, 'stroke-dasharray': '2 2' }),
    sparkle(170, 128, 5, PAPER),
  ])

  const pages = drift(
    [
      [92, 150],
      [104, 148],
      [116, 151],
      [98, 152],
    ],
    { color: [PAPER, '#EDE7FF'], dy: -54, dx: 40, size: 3.4, shape: 'chip', duration: 2800 }
  )

  const letters = twinkles(
    [
      [72, 132, 3],
      [130, 128, 3],
      [150, 92, 4],
    ],
    [ctx.spark, PLUM]
  )

  return {
    behind: [path, ctx.sticker(school, { at: [28, 212], entrance: 'slap' })],
    front: [...pages.nodes, ...letters.nodes, ctx.sticker(ticket, { at: [175, 128] })],
    motions: [
      motion(bell, [{ transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }], { duration: 600 }),
      motion(
        ticket,
        [
          { transform: 'translateY(0px) rotate(-10deg)' },
          { transform: 'translateY(-8px) rotate(8deg)' },
        ],
        { duration: 1200 }
      ),
      ...pages.motions,
      ...letters.motions,
    ],
  }
}

/**
 * 10. Memories pinned on a line, a thought he has learned to have, and the fox
 * peeking out of a bush: the trick only worked because it was the first time.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function memory(ctx) {
  const line = s('path', { d: 'M2 26 Q100 50 198 26', stroke: LINE, 'stroke-width': 1.4, fill: 'none' })

  /**
   * @param {number} cx
   * @param {SVGElement[]} picture
   */
  const photo = (cx, picture) =>
    pivot(`${cx}px 30px`, [
      s('rect', { x: cx - 13, y: 32, width: 26, height: 30, rx: 2, fill: PAPER, stroke: LINE, 'stroke-width': 1.2 }),
      s('rect', { x: cx - 10, y: 35, width: 20, height: 18, rx: 1, fill: SKY }),
      ...picture,
      s('rect', { x: cx - 3, y: 28, width: 6, height: 6, rx: 1, fill: ctx.wood }),
    ])

  const whale = photo(26, [
    s('ellipse', { cx: 25, cy: 45, rx: 7, ry: 4, fill: WATER }),
    s('path', { d: 'M31 44 l4 -3 v6 Z', fill: WATER }),
  ])
  const star = photo(174, [sparkle(174, 44, 6, FLAME)])

  const thought = pivot('170px 104px', [
    s('circle', { cx: 148, cy: 124, r: 2.4, fill: LINE }),
    s('circle', { cx: 154, cy: 116, r: 3.4, fill: LINE }),
    s('ellipse', { cx: 172, cy: 100, rx: 18, ry: 14, fill: PAPER, stroke: LINE, 'stroke-width': 1.3 }),
    s('path', { d: 'M164 100 l5 5 l10 -10', stroke: LEAF, 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }),
  ])

  const bush = s('g', null, [
    s('circle', { cx: 166, cy: 214, r: 12, fill: LEAF }),
    s('circle', { cx: 184, cy: 210, r: 14, fill: '#5CC28A' }),
    s('circle', { cx: 196, cy: 218, r: 10, fill: LEAF }),
  ])

  const fox = pivot('178px 206px', [
    s('path', { d: 'M168 206 l4 -12 l6 8 l6 -8 l4 12 Z', fill: FLAME }),
    s('path', { d: 'M171 204 l2 -6 l2 4 Z M185 204 l-2 -6 l-2 4 Z', fill: PAPER }),
  ])

  const steps = [42, 58, 74].map((x, index) =>
    s('ellipse', { cx: x, cy: index % 2 === 0 ? 228 : 232, rx: 4, ry: 2.4, fill: ctx.colors.shade, opacity: 0.6 })
  )

  return {
    behind: [line, ...steps, ctx.sticker(fox, { at: [178, 206] }), ctx.sticker(bush, { at: [182, 224], entrance: 'slap' })],
    front: [
      ctx.sticker(whale, { at: [26, 30] }),
      ctx.sticker(star, { at: [174, 30] }),
      ctx.sticker(thought, { at: [170, 104] }),
    ],
    motions: [
      sway(whale, 5, 1600),
      sway(star, 5, 1800, -600),
      motion(
        thought,
        [
          { transform: 'translateY(2px) scale(0.97)' },
          { transform: 'translateY(-3px) scale(1.03)' },
        ],
        { duration: 1500 }
      ),
      // Ducks down and peeks up again.
      motion(
        fox,
        [
          { offset: 0, transform: 'translateY(8px)' },
          { offset: 0.35, transform: 'translateY(0px)' },
          { offset: 0.75, transform: 'translateY(0px)' },
          { offset: 1, transform: 'translateY(8px)' },
        ],
        { duration: 2600, direction: 'normal' }
      ),
      ...write(steps, 500),
    ],
  }
}

/**
 * 11. Out of the workshop for good: a sunrise, the road leading off, the house
 * he left small behind him, and the parcel he carries, which is the export.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function exportScene(ctx) {
  const rays = pivot('162px 150px', [
    ...Array.from({ length: 8 }, (_, index) => {
      const angle = (index * Math.PI) / 4
      const x1 = 162 + Math.cos(angle) * 26
      const y1 = 150 + Math.sin(angle) * 26
      const x2 = 162 + Math.cos(angle) * 34
      const y2 = 150 + Math.sin(angle) * 34
      return s('line', {
        x1: Math.round(x1),
        y1: Math.round(y1),
        x2: Math.round(x2),
        y2: Math.round(y2),
        stroke: FLAME,
        'stroke-width': 3,
        'stroke-linecap': 'round',
      })
    }),
  ])
  const sun = s('g', null, [rays, s('circle', { cx: 162, cy: 150, r: 20, fill: FLAME })])

  const horizon = s('path', { d: 'M0 172 H200', stroke: LINE, 'stroke-width': 1.4 })
  const road = s('path', {
    d: 'M70 240 L96 172 M130 240 L104 172',
    stroke: LINE,
    'stroke-width': 1.6,
    fill: 'none',
  })

  const house = s('g', null, [
    s('path', { d: 'M8 152 L26 138 L44 152 Z', fill: ctx.woodDark }),
    s('rect', { x: 12, y: 151, width: 28, height: 21, fill: ctx.wood }),
    s('rect', { x: 22, y: 158, width: 8, height: 8, rx: 1, fill: '#FFF3D6' }),
    s('rect', { x: 34, y: 136, width: 5, height: 10, fill: ctx.woodDark }),
  ])

  const smoke = drift(
    [
      [36, 132],
      [38, 128],
      [35, 130],
    ],
    { color: LINE, dy: -26, dx: 8, size: 2.6, duration: 2600 }
  )

  const birds = [
    s('path', { d: 'M60 40 q5 -5 10 0 q5 -5 10 0', stroke: INK, 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round', style: { transformBox: 'view-box', transformOrigin: '70px 40px' } }),
    s('path', { d: 'M132 26 q4 -4 8 0 q4 -4 8 0', stroke: INK, 'stroke-width': 1.4, fill: 'none', 'stroke-linecap': 'round', style: { transformBox: 'view-box', transformOrigin: '140px 26px' } }),
  ]

  const parcel = pivot('174px 224px', [
    s('rect', { x: 158, y: 198, width: 32, height: 26, rx: 3, fill: PLUM }),
    s('path', { d: 'M174 198 v26 M158 210 h32', stroke: FLAME, 'stroke-width': 3 }),
    s('path', { d: 'M174 198 q-8 -10 -12 -2 q4 4 12 2 q8 -10 12 -2 q-4 4 -12 2', stroke: FLAME, 'stroke-width': 2, fill: 'none' }),
  ])

  return {
    behind: [
      horizon,
      road,
      ctx.sticker(sun, { at: [162, 150] }),
      ...smoke.nodes,
      ctx.sticker(house, { at: [26, 172], entrance: 'slap' }),
      ...birds,
    ],
    front: [ctx.sticker(parcel, { at: [174, 224] })],
    motions: [
      motion(rays, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
        duration: 16000,
        direction: 'normal',
        easing: 'linear',
      }),
      ...smoke.motions,
      ...birds.map((bird, index) =>
        motion(
          bird,
          [
            { transform: 'translate(0px, 0px) scaleY(1)' },
            { transform: `translate(${index === 0 ? 10 : -8}px, -4px) scaleY(0.5)` },
          ],
          { duration: 700 + index * 160 }
        )
      ),
      motion(
        parcel,
        [
          { transform: 'translateY(0px) scale(1.03, 0.97)' },
          { transform: 'translateY(-5px) scale(0.98, 1.02)' },
        ],
        { duration: 760 }
      ),
    ],
  }
}

/**
 * 12. Your turn: a fresh block on a stool and the chisel beside it, a plus that
 * says "make one", and confetti for the boy who made it out.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function boy(ctx) {
  const stool = s('g', null, [
    s('rect', { x: 152, y: 200, width: 42, height: 6, rx: 3, fill: ctx.woodDark }),
    s('path', { d: 'M158 206 l-4 18 M188 206 l4 18', stroke: ctx.woodDark, 'stroke-width': 3, 'stroke-linecap': 'round' }),
    s('rect', { x: 160, y: 172, width: 26, height: 28, rx: 3, fill: ctx.wood, stroke: ctx.woodDark, 'stroke-width': 1.4 }),
    s('path', { d: 'M164 182 q9 4 18 0 M164 191 q9 4 18 0', stroke: '#E0AE79', 'stroke-width': 1.2, fill: 'none' }),
  ])

  const chisel = pivot('172px 160px', [
    s('rect', { x: 166, y: 146, width: 5, height: 16, rx: 2, fill: FLAME, transform: 'rotate(30 168 154)' }),
    s('path', { d: 'M172 160 l3 6 l-4 1 Z', fill: '#C9CDD4', transform: 'rotate(30 172 162)' }),
  ])

  const plus = pivot('30px 90px', [
    s('rect', { x: 14, y: 74, width: 32, height: 32, rx: 9, fill: PLUM }),
    s('path', { d: 'M30 82 v16 M22 90 h16', stroke: PAPER, 'stroke-width': 3.4, 'stroke-linecap': 'round' }),
  ])

  const confetti = drift(
    [
      [10, 6],
      [36, 2],
      [62, 8],
      [140, 4],
      [164, 10],
      [190, 2],
      [80, 0],
      [120, 6],
      [24, 14],
      [178, 16],
    ],
    { color: [ROSE, FLAME, PLUM, LEAF, WATER], dy: 90, dx: 8, size: 2.6, shape: 'chip', duration: 3000 }
  )

  const shine = twinkles(
    [
      [56, 150, 4],
      [150, 70, 5],
      [40, 196, 3],
    ],
    [FLAME, ctx.spark]
  )

  return {
    behind: [...confetti.nodes, ctx.sticker(stool, { at: [173, 224], entrance: 'slap' })],
    front: [ctx.sticker(chisel, { at: [170, 158] }), ctx.sticker(plus, { at: [30, 90] }), ...shine.nodes],
    motions: [
      ...confetti.motions,
      ...shine.motions,
      motion(chisel, [{ transform: 'rotate(-8deg)' }, { transform: 'rotate(6deg)' }], { duration: 800 }),
      motion(
        plus,
        [
          { transform: 'translateY(0px) rotate(-6deg) scale(1)' },
          { transform: 'translateY(-6px) rotate(6deg) scale(1.06)' },
        ],
        { duration: 1100 }
      ),
    ],
  }
}

/**
 * The closing definition: an agent perceives, reasons and acts on its own to
 * reach a goal, with little or no one holding the strings. So no strings, four
 * arms at work (drawn with the figure, ui/puppet.js) and, on the bench, the goal
 * itself: a target he is working towards. Sparks fly where the hammer lands.
 *
 * @param {SceneContext} ctx
 * @returns {Scene}
 */
function busy(ctx) {
  const target = pivot('176px 200px', [
    s('line', { x1: 176, y1: 200, x2: 176, y2: 221, stroke: ctx.woodDark, 'stroke-width': 2.4 }),
    s('circle', { cx: 176, cy: 186, r: 15, fill: PAPER, stroke: ROSE, 'stroke-width': 3 }),
    s('circle', { cx: 176, cy: 186, r: 9, fill: 'none', stroke: ROSE, 'stroke-width': 3 }),
    s('circle', { cx: 176, cy: 186, r: 3.4, fill: ROSE }),
  ])

  // A plank under the hammer: what he is building.
  const plank = s('rect', { x: 36, y: 212, width: 36, height: 8, rx: 2, fill: ctx.colors.light, stroke: ctx.woodDark, 'stroke-width': 1.4 })

  const sparks = drift(
    [
      [50, 208],
      [56, 206],
      [62, 209],
      [46, 210],
    ],
    { color: [FLAME, '#FFD45C'], dy: -18, dx: -6, size: 1.8, duration: 720 }
  )

  const shine = twinkles(
    [
      [30, 92, 4],
      [168, 92, 5],
      [124, 70, 3],
    ],
    [ctx.spark, FLAME]
  )

  return {
    behind: [workbench(ctx), ctx.sticker(target, { at: [176, 221], entrance: 'slap' }), plank],
    front: [...sparks.nodes, ...shine.nodes],
    motions: [sway(target, 2.5, 1800), ...sparks.motions, ...shine.motions],
  }
}

/* ------------------------------- the table -------------------------------- */

/**
 * @type {Readonly<Record<string, (ctx: SceneContext) => Scene>>}
 */
const SCENES = Object.freeze({
  wood,
  brain,
  assembly,
  named,
  purpose,
  soul,
  personality,
  guardrails,
  tools,
  knowledge,
  memory,
  export: exportScene,
  boy,
  neural,
  stateless,
  augmented,
  workflow,
  loop,
  cycle,
  decisions,
  react,
  gates,
  chain,
  workshop,
  crossroads,
  arc,
  busy,
})

/**
 * Every stage this module can draw.
 *
 * Exported for the tests, which pin it against PUPPET_STAGES in both directions:
 * a scene whose name is not a declared stage would never be reached, and a scene
 * drawn but shown by no slide is dead weight.
 *
 * @type {ReadonlyArray<string>}
 */
export const SCENE_STAGES = Object.freeze(Object.keys(SCENES))

/**
 * @param {string} stage
 * @param {SceneContext} ctx
 * @returns {Scene | null} null when the stage has no agentic scenery.
 */
export function sceneFor(stage, ctx) {
  const build = SCENES[stage]
  return build ? build(ctx) : null
}
