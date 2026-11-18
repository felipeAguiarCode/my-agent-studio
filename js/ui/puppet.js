// @ts-check
/**
 * The wooden puppet that carries the keynote.
 *
 * One figure, rebuilt per slide with a different `stage`. Because the outer
 * <svg> element is the FLIP morph target and keeps a stable viewBox, the figure
 * appears to transform in place rather than cross-fade: the head that was small
 * and off to one side flies and grows into the next composition.
 *
 * Every stage also breathes on its own. The idle loop is deliberately
 * Scribblenauts-like: nothing translates in a straight line, everything squashes
 * and stretches around a planted origin, and each limb runs on its own period so
 * the figure never falls into a single mechanical beat. That is why the parts
 * are wrapped in <g> elements here rather than drawn flat — a group is the only
 * thing an SVG transform can be anchored to.
 *
 * He and every object around him are stickers (ui/sticker.js): a white die-cut
 * border and a soft shadow, as if pressed onto the slide. Each slide also
 * assembles itself the way Paper Mario and Scribblenauts do it. The figure spins
 * in like a paper card and lands with a squash, props pop in with a puff of
 * smoke, flat things are slapped down onto the page, and his eyes blink.
 *
 * Purely illustrative, so the narration lives in the slide text and the whole
 * thing is aria-hidden.
 */

import { s } from '../lib/dom.js'
import { prefersReducedMotion } from './flip.js'
import { sceneFor } from './puppet-scenes.js'
import {
  BLINK,
  BLINK_PERIOD,
  ENTRANCE_START,
  ENTRANCE_STAGGER,
  POOF_DURATION,
  POP,
  SLAP,
  TURN,
  cutOut,
  poof,
} from './sticker.js'

/**
 * Every figure the puppet can be, in narrative order.
 *
 * Exported as data, not only as a type, because three separate content files
 * (data/keynote.js, data/keynote-agentic.js and data/glossary.js) name these by
 * string. A typo there would draw the fallback figure silently; the tests
 * compare against this list so it fails loudly instead.
 *
 * The stages with scenery of their own are drawn by ui/puppet-scenes.js. They are
 * spelled out here rather than spread in from that module so this stays the one
 * place a stage name is declared.
 *
 * @type {ReadonlyArray<PuppetStage>}
 */
export const PUPPET_STAGES = Object.freeze([
  'wood',
  'brain',
  'assembly',
  'neural',
  'tokens',
  'named',
  'purpose',
  'soul',
  'personality',
  'guardrails',
  'harness',
  'tools',
  'knowledge',
  'memory',
  'export',
  'boy',
  'stateless',
  'augmented',
  'workflow',
  'loop',
  'cycle',
  'decisions',
  'react',
  'gates',
  'chain',
  'workshop',
  'crossroads',
  'arc',
  'busy',
])

/**
 * @typedef {'wood' | 'brain' | 'assembly' | 'neural' | 'tokens' | 'named' | 'purpose' | 'soul'
 *   | 'personality' | 'guardrails' | 'harness' | 'tools' | 'knowledge'
 *   | 'memory' | 'export' | 'boy' | 'stateless' | 'augmented' | 'workflow'
 *   | 'loop' | 'cycle' | 'decisions' | 'react' | 'gates' | 'chain'
 *   | 'workshop' | 'crossroads' | 'arc' | 'busy'} PuppetStage
 */

const WOOD_DARK = '#8A5524'
const WOOD = '#C08447'
const WOOD_LIGHT = '#E0AE79'
const SKIN = '#F3C9A2'
const SKIN_DARK = '#D89F73'
const SPARK = '#4C6FE8'

/** Stages where the figure is flesh rather than timber. */
const REAL_BOY = new Set(['export', 'boy'])

/**
 * Stages drawn before Gepeto put a hat on him. The three others are here for the
 * same reason as `wood` and `brain`: they are about the raw model, and a hat
 * would say someone had already started shaping it. On `neural` the hat would
 * also be the first thing the zoom cropped off.
 */
const BARE_HEAD = new Set(['wood', 'brain', 'assembly', 'neural', 'stateless', 'augmented'])

/**
 * Stages where the marionette is still on strings.
 *
 * The agentic track hangs him for its first three scenes and then never again:
 * `loop` is where he takes the cross himself, and from there the strings would
 * contradict the story. `workflow` and `loop` draw their own rigs in
 * ui/puppet-scenes.js, so they are deliberately absent here.
 */
const ON_STRINGS = new Set([
  'wood',
  'brain',
  'assembly',
  'tokens',
  'named',
  'purpose',
  'harness',
  'stateless',
  'augmented',
])

/**
 * Every idle animation started for a figure, so the keynote can cancel them all
 * when the slide it belongs to is swapped out. Without this, each discarded
 * figure would keep an infinite animation alive for the life of the dialog.
 * @type {WeakMap<Element, Animation[]>}
 */
const running = new WeakMap()

/**
 * The copies that draw each sticker's border and shadow (ui/sticker.js), keyed
 * by the node they trace. Whatever moves a node has to move its copies the same
 * way, or the border would stay behind while the arm swings; `idle` and `once`
 * look here and animate both.
 * @type {WeakMap<Element, Element[]>}
 */
const mirrors = new WeakMap()

/**
 * @param {Array<[Element, Element[]]>} pairs
 * @returns {void}
 */
function mirror(pairs) {
  for (const [original, copies] of pairs) mirrors.set(original, copies)
}

/**
 * Numbers every figure, so its filter ids are its own.
 *
 * The ids used to be derived from the stage, which repeats: two figures of the
 * same stage in the document at once (a FLIP from one to the next, a menu card
 * beside the slide) shared an id, and `url(#…)` resolves to whichever comes
 * first. It only worked because both copies happened to be identical.
 */
let serial = 0

/** Stages where the lie is showing. */
const LYING = new Set(['guardrails', 'gates'])

/**
 * Stages that are a head and nothing else, drawn by ui/puppet-scenes.js.
 *
 * The body is not hidden on these, it is never built: there are no arms to swing
 * and no feet to plant, so the idle loops below skip straight to a breathe.
 */
const HEAD_ONLY = new Set(['neural'])

/**
 * The nose length per stage. Growing it on the Guard Rails slide is the whole
 * point of the analogy: a limit you cannot hide. The agentic track reuses it on
 * `gates`, where the same image has to carry three checkpoints instead of one.
 * @param {PuppetStage} stage
 * @returns {number}
 */
function noseLength(stage) {
  if (stage === 'wood') return 0
  if (LYING.has(stage)) return 62
  return 14
}

/**
 * @param {PuppetStage} stage
 * @returns {{ body: string, shade: string, light: string }}
 */
function palette(stage) {
  return REAL_BOY.has(stage)
    ? { body: SKIN, shade: SKIN_DARK, light: '#FFE2C8' }
    : { body: WOOD, shade: WOOD_DARK, light: WOOD_LIGHT }
}

/**
 * A group that exists to be transformed.
 *
 * `transform-box: view-box` is what makes the origin below read in viewBox
 * units instead of the group's own bounding box, so an arm can pivot at the
 * shoulder even though the shoulder is not the centre of the arm.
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
 * @typedef {Object} IdleOptions
 * @property {number} duration Milliseconds for one half-cycle.
 * @property {number} [delay] Negative values start the loop mid-flight.
 * @property {PlaybackDirection} [direction] Defaults to alternate. The agentic
 *   scenes need `normal` for anything that travels: a pulse that runs the loop
 *   backwards on every other pass reads as indecision, not as a cycle.
 * @property {string} [easing] Defaults to ease-in-out.
 */

/**
 * Register one looping animation, by default alternating between two poses.
 * @param {Element} host The figure the animation belongs to.
 * @param {Element | null} target
 * @param {Keyframe[]} keyframes
 * @param {IdleOptions} options
 * @returns {void}
 */
function idle(host, target, keyframes, options) {
  if (!target || typeof target.animate !== 'function') return

  /** @type {KeyframeAnimationOptions} */
  const timing = {
    duration: options.duration,
    delay: options.delay ?? 0,
    iterations: Infinity,
    direction: options.direction ?? 'alternate',
    easing: options.easing ?? 'ease-in-out',
  }
  for (const node of [target, ...(mirrors.get(target) ?? [])]) {
    track(host, node.animate(keyframes, timing))
  }
}

/**
 * Register a one-shot animation: an entrance, a puff of smoke.
 *
 * `fill: 'backwards'` only covers the delay, so a sticker waiting its turn is
 * already in its first frame rather than sitting there finished. Nothing is held
 * after the end: every entrance finishes on the drawing's natural pose, and a
 * cancelled one snaps to it.
 *
 * @param {Element} host
 * @param {Element | null} target
 * @param {Keyframe[]} keyframes
 * @param {{ duration: number, delay?: number }} options
 * @returns {void}
 */
function once(host, target, keyframes, options) {
  if (!target || typeof target.animate !== 'function') return

  /** @type {KeyframeAnimationOptions} */
  const timing = {
    duration: options.duration,
    delay: options.delay ?? 0,
    easing: 'linear',
    fill: 'backwards',
  }
  for (const node of [target, ...(mirrors.get(target) ?? [])]) {
    track(host, node.animate(keyframes, timing))
  }
}

/**
 * @param {Element} host
 * @param {Animation} animation
 * @returns {void}
 */
function track(host, animation) {
  const list = running.get(host)
  if (list) list.push(animation)
  else running.set(host, [animation])
}

/**
 * Cancel a figure's idle loops. Safe to call on an element that has none.
 * @param {Element} el
 * @returns {void}
 */
export function stopPuppet(el) {
  const list = running.get(el)
  if (!list) return
  for (const animation of list) animation.cancel()
  running.delete(el)
}

/**
 * @param {PuppetStage} stage
 * @param {number} size
 * @returns {SVGSVGElement}
 */
export function puppet(stage, size = 320) {
  const colors = palette(stage)
  const nose = noseLength(stage)
  serial += 1
  const gradientId = `puppet-${serial}-glow`

  /**
   * Every sticker the scene asked for, in the order it asked, which is also the
   * order they arrive in.
   * @type {{ wrap: SVGGElement, entrance: import('./sticker.js').StickerEntrance, at: [number, number] }[]}
   */
  const stickers = []

  /**
   * Cut `el` out as a sticker.
   *
   * The wrapper holds the border and shadow copies under `el`, and carries the
   * entrance. The idle loop stays on whatever `el` already was, so the two
   * never fight over one `transform`, and its copies follow it (`mirrors`).
   *
   * @param {SVGElement} el
   * @param {import('./sticker.js').StickerOptions} options
   * @returns {SVGGElement}
   */
  function sticker(el, { at, entrance = 'pop' }) {
    const cut = cutOut(el)
    mirror(cut.pairs)
    const wrap = s(
      'g',
      {
        // An attribute, not `dataset`: the DOM helper only applies that to HTML.
        'data-sticker': '',
        style: { transformBox: 'view-box', transformOrigin: `${at[0]}px ${at[1]}px` },
      },
      ...cut.layers,
      el
    )
    stickers.push({ wrap, entrance, at })
    return wrap
  }

  /* ---------------------------- the drawing ---------------------------- */

  const strings = ON_STRINGS.has(stage)
    ? pivot('100px 0', [
        // The control cross, drawn only where the point is the rig itself. It is
        // a thing someone holds, so it is a sticker; the strings are not.
        stage === 'harness'
          ? sticker(
              s('g', null, [
                s('rect', { x: 58, y: 10, width: 84, height: 7, rx: 3.5, fill: WOOD_DARK }),
                s('rect', { x: 96.5, y: 0, width: 7, height: 30, rx: 3.5, fill: WOOD }),
              ]),
              { at: [100, 14], entrance: 'slap' }
            )
          : null,
        ...[78, 122].map((x) =>
          s('line', {
            x1: x,
            y1: stage === 'harness' ? 16 : 0,
            x2: x,
            y2: 62,
            stroke: '#C9CDD4',
            'stroke-width': 1.5,
            'stroke-dasharray': '3 4',
          })
        ),
      ])
    : REAL_BOY.has(stage)
      ? // Cut strings, drawn slack, to show he is on his own now.
        pivot('100px 26px', [
          s('path', {
            d: 'M62 26 q6 10 0 20 M138 26 q-6 10 0 20',
            stroke: '#D8DCE3',
            'stroke-width': 1.5,
            fill: 'none',
          }),
        ])
      : null

  const noseGroup = pivot('100px 106px', [
    // A wedge pointing right, its length driven by the stage.
    s('path', { d: `M100 100 L${100 + nose} 106 L100 112 Z`, fill: colors.shade }),
  ])

  /*
   * The eyes, with a catch of light in each and grouped so they can blink. The
   * pivot is the eye line, so the lids close toward the middle of the eye
   * instead of sliding down the face. A block of timber has no eyes yet.
   */
  const eyes =
    stage !== 'wood'
      ? pivot('100px 96px', [
          s('circle', { cx: 89, cy: 96, r: 4, fill: '#1B1B1F' }),
          s('circle', { cx: 111, cy: 96, r: 4, fill: '#1B1B1F' }),
          s('circle', { cx: 87.6, cy: 94.6, r: 1.3, fill: '#FFFFFF' }),
          s('circle', { cx: 109.6, cy: 94.6, r: 1.3, fill: '#FFFFFF' }),
        ])
      : null

  const head = pivot('100px 126px', [
    !BARE_HEAD.has(stage)
      ? s('path', {
          d: 'M70 66 Q100 34 130 66 Z',
          fill: stage === 'personality' ? '#E1306C' : colors.shade,
        })
      : null,
    !BARE_HEAD.has(stage) ? s('ellipse', { cx: 100, cy: 67, rx: 34, ry: 5, fill: colors.shade }) : null,

    stage === 'wood'
      ? // Before anything is carved it is a plain block of timber.
        s('rect', { x: 74, y: 68, width: 52, height: 56, rx: 4, fill: colors.body })
      : s('rect', { x: 74, y: 68, width: 52, height: 58, rx: 18, fill: colors.body }),

    // Grain, only while it is still plain wood.
    !REAL_BOY.has(stage) && stage !== 'brain'
      ? s('path', {
          d: 'M82 84 Q100 90 118 84 M82 100 Q100 106 118 100',
          stroke: colors.light,
          'stroke-width': 1.5,
          fill: 'none',
          opacity: 0.7,
        })
      : null,

    // Cheeks, only once he is flesh: the one thing timber cannot do is blush.
    REAL_BOY.has(stage) ? s('ellipse', { cx: 81, cy: 108, rx: 4.5, ry: 2.8, fill: '#E1306C', opacity: 0.28 }) : null,
    REAL_BOY.has(stage) ? s('ellipse', { cx: 119, cy: 109, rx: 4.5, ry: 2.8, fill: '#E1306C', opacity: 0.28 }) : null,

    eyes,

    // Raised brows on the personality slide read as "curious".
    stage === 'personality'
      ? s('path', {
          d: 'M84 86 Q89 82 94 86 M106 86 Q111 82 116 86',
          stroke: '#1B1B1F',
          'stroke-width': 2,
          fill: 'none',
          'stroke-linecap': 'round',
        })
      : null,

    stage !== 'wood' ? noseGroup : null,

    stage !== 'wood'
      ? s('path', {
          d: stage === 'guardrails' ? 'M90 118 Q100 114 110 118' : 'M90 116 Q100 122 110 116',
          stroke: '#1B1B1F',
          'stroke-width': 2,
          fill: 'none',
          'stroke-linecap': 'round',
        })
      : null,
  ])

  // The model, drawn as a lit network inside the head: it is already there
  // before any of the nine steps touch it.
  const brain =
    stage === 'brain'
      ? pivot('100px 82px', [
          // The links are drawn unblurred: at this size the glow filter turns
          // thin strokes into a smudge, and the network has to stay legible.
          s('path', {
            d: 'M84 80 L100 72 L116 80 M84 80 L92 90 L108 90 L116 80 M92 90 L100 72 L108 90',
            stroke: SPARK,
            'stroke-width': 1.6,
            fill: 'none',
            opacity: 0.8,
          }),
          ...[
            [100, 72],
            [84, 80],
            [116, 80],
            [92, 90],
            [108, 90],
          ].map(([cx, cy]) =>
            s('circle', { cx, cy, r: 3, fill: SPARK, filter: `url(#${gradientId})` })
          ),
        ])
      : null

  /*
   * The production line: an empty socket in the open head, waiting. The belt
   * beside the slide (ui/keynote-blocks.js, `assembly`) finds it by its
   * attribute and fits the brain someone picked, in that company's colour:
   * the network is drawn in `currentColor` for exactly that.
   */
  const socket =
    stage === 'assembly'
      ? s('g', { 'data-brain-slot': '', style: { color: SPARK } }, [
          s('circle', {
            'data-brain-socket': '',
            cx: 100,
            cy: 80,
            r: 15,
            fill: 'none',
            stroke: '#B9BEC7',
            'stroke-width': 1.4,
            'stroke-dasharray': '3 3',
          }),
          s(
            'g',
            {
              'data-brain-network': '',
              opacity: 0,
              style: { transformBox: 'view-box', transformOrigin: '100px 81px' },
            },
            [
              // A pale dome under the network, so any company's colour reads
              // against the wood, the dark ones included.
              s('circle', { cx: 100, cy: 81, r: 17, fill: '#FFFFFF', opacity: 0.72 }),
              s('path', {
                d: 'M84 80 L100 72 L116 80 M84 80 L92 90 L108 90 L116 80 M92 90 L100 72 L108 90',
                stroke: 'currentColor',
                'stroke-width': 1.6,
                fill: 'none',
                opacity: 0.8,
              }),
              ...[
                [100, 72],
                [84, 80],
                [116, 80],
                [92, 90],
                [108, 90],
              ].map(([cx, cy]) =>
                s('circle', { cx, cy, r: 3, fill: 'currentColor', filter: `url(#${gradientId})` })
              ),
            ]
          ),
        ])
      : null

  // Speech, cut into pieces: what leaves the mouth is never a whole sentence.
  const tokenColors = ['#E1306C', '#FCAF45', '#7C3AED', '#2FA36B']
  const tokens =
    stage === 'tokens'
      ? tokenColors.map((fill, index) =>
          s('rect', {
            x: 132 + index * 17,
            y: index % 2 === 0 ? 110 : 102,
            width: 14,
            height: 10,
            rx: 3,
            fill,
            style: { transformBox: 'view-box', transformOrigin: `${139 + index * 17}px 110px` },
          })
        )
      : []

  const armLeft = pivot('78px 142px', [
    s('path', {
      d: 'M78 142 L56 162',
      stroke: colors.shade,
      'stroke-width': 9,
      'stroke-linecap': 'round',
      fill: 'none',
    }),
  ])

  const lantern =
    stage === 'tools'
      ? // A lantern in hand: what he needs to get out of the whale.
        pivot('144px 162px', [
          s('line', { x1: 144, y1: 162, x2: 144, y2: 176, stroke: colors.shade, 'stroke-width': 2 }),
          s('rect', { x: 133, y: 176, width: 22, height: 22, rx: 4, fill: '#FCAF45' }),
          s('rect', { x: 138, y: 181, width: 12, height: 12, rx: 2, fill: '#FFF3D6' }),
        ])
      : null

  const armRight = pivot('122px 142px', [
    s('path', {
      d: 'M122 142 L144 162',
      stroke: colors.shade,
      'stroke-width': 9,
      'stroke-linecap': 'round',
      fill: 'none',
    }),
    lantern,
  ])

  /*
   * The definition, worked out by hand: four arms, one per part of it. A lens to
   * perceive, a bulb to reason, a hammer and a wrench to act. The upper pair is
   * raised over the bench, the lower pair grows from the waist, and each one
   * keeps its own rhythm (below, with the idles) so he reads as busy rather
   * than as a fan.
   */
  /**
   * @param {string} origin The shoulder, in viewBox units.
   * @param {string} d The arm.
   * @param {SVGElement[]} tool Drawn at the hand.
   */
  const workingArm = (origin, d, tool) =>
    pivot(origin, [
      s('path', { d, stroke: colors.shade, 'stroke-width': 9, 'stroke-linecap': 'round', fill: 'none' }),
      ...tool,
    ])
  const bulbGlow =
    stage === 'busy'
      ? s('circle', { cx: 152, cy: 112, r: 12, fill: '#FFE7A3', opacity: 0.35, filter: `url(#${gradientId})` })
      : null
  const busyArms =
    stage === 'busy'
      ? [
          // Perceive: a lens held up and swept across the bench.
          workingArm('78px 142px', 'M78 142 L56 124', [
            s('line', { x1: 56, y1: 124, x2: 49, y2: 116, stroke: '#5A3A1A', 'stroke-width': 3, 'stroke-linecap': 'round' }),
            s('circle', { cx: 43, cy: 109, r: 9, fill: '#DDF1FF', stroke: '#5A3A1A', 'stroke-width': 3 }),
            s('path', { d: 'M39 105 q3 -3 7 -1', stroke: '#FFFFFF', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }),
          ]),
          // Reason: a bulb, lit.
          workingArm('122px 142px', 'M122 142 L144 124', [
            /** @type {SVGElement} */ (bulbGlow),
            s('rect', { x: 147, y: 118, width: 10, height: 7, rx: 2, fill: '#9AA1AE' }),
            s('circle', { cx: 152, cy: 111, r: 8, fill: '#FFD45C', stroke: '#E0A800', 'stroke-width': 1.4 }),
            s('path', { d: 'M149 112 l3 -3 3 3', stroke: '#E0A800', 'stroke-width': 1.2, fill: 'none' }),
          ]),
          // Act: a hammer, coming down on the plank on the bench.
          workingArm('80px 164px', 'M80 164 L62 184', [
            s('line', { x1: 62, y1: 184, x2: 50, y2: 194, stroke: '#8A5524', 'stroke-width': 4, 'stroke-linecap': 'round' }),
            s('rect', { x: 38, y: 188, width: 18, height: 10, rx: 2, fill: '#6B7080', transform: 'rotate(-40 47 193)' }),
          ]),
          // Act again: a wrench, turning.
          workingArm('120px 164px', 'M120 164 L140 184', [
            s('line', { x1: 140, y1: 184, x2: 152, y2: 196, stroke: '#9AA1AE', 'stroke-width': 4.4, 'stroke-linecap': 'round' }),
            s('circle', { cx: 156, cy: 200, r: 7, fill: '#9AA1AE' }),
            s('rect', { x: 155, y: 196, width: 6, height: 7, rx: 1, fill: '#F6F4FB', transform: 'rotate(45 158 199.5)' }),
          ]),
        ]
      : []

  const legs = pivot('100px 184px', [
    s('path', {
      d: 'M88 184 L84 218 M112 184 L116 218',
      stroke: colors.shade,
      'stroke-width': 9,
      'stroke-linecap': 'round',
      fill: 'none',
    }),
  ])

  const heart =
    stage === 'soul'
      ? pivot('100px 152px', [
          s('path', {
            d: 'M100 168 c-9 -9 -18 -16 -18 -25 a9 9 0 0 1 18 -5 a9 9 0 0 1 18 5 c0 9 -9 16 -18 25 Z',
            fill: '#E1306C',
            filter: `url(#${gradientId})`,
          }),
        ])
      : null

  const cricket =
    stage === 'guardrails'
      ? // Jiminy on the shoulder: the conscience that speaks up.
        pivot('138px 132px', [
          s('circle', { cx: 138, cy: 132, r: 9, fill: '#2FA36B' }),
          s('circle', { cx: 135, cy: 130, r: 2, fill: '#0F2E1E' }),
          s('path', {
            d: 'M144 126 l8 -7 M144 132 l9 -1',
            stroke: '#2FA36B',
            'stroke-width': 2,
            'stroke-linecap': 'round',
          }),
        ])
      : null

  const book =
    stage === 'memory'
      ? // A book of everything the adventures taught him.
        pivot('57px 170px', [
          s('rect', { x: 42, y: 158, width: 30, height: 24, rx: 3, fill: '#7C3AED' }),
          s('path', {
            d: 'M57 158 v24 M46 165 h8 M60 165 h8',
            stroke: '#E6DCFF',
            'stroke-width': 1.5,
          }),
        ])
      : null

  /*
   * The schoolbook Geppetto sold his coat to buy, held open in both hands. It has
   * to read as a different object from the memory book above — that one is closed,
   * purple and on his hip; this one is open, pale and out in front, because the
   * point is that it is being consulted rather than carried.
   */
  const rightPage =
    stage === 'knowledge'
      ? s('path', {
          d: 'M100 150 L138 155 L138 175 L100 171 Z',
          fill: '#FBFAF5',
          stroke: '#C9CDD4',
          'stroke-width': 1.2,
          style: { transformBox: 'view-box', transformOrigin: '100px 161px' },
        })
      : null

  // Held at the hands, which sit at y=162 — low enough to read as held, high
  // enough not to cover the legs.
  const openBook =
    stage === 'knowledge'
      ? pivot('100px 161px', [
          s('path', {
            d: 'M100 150 L62 155 L62 175 L100 171 Z',
            fill: '#FBFAF5',
            stroke: '#C9CDD4',
            'stroke-width': 1.2,
          }),
          rightPage,
          // Lines of text, short enough to read as writing rather than as rules.
          s('path', {
            d: 'M69 161 h24 M69 167 h18 M107 162 h24 M107 168 h18',
            stroke: '#C9CDD4',
            'stroke-width': 1.4,
            'stroke-linecap': 'round',
          }),
          s('path', {
            d: 'M100 150 v21',
            stroke: SPARK,
            'stroke-width': 2.4,
            'stroke-linecap': 'round',
          }),
        ])
      : null

  const star =
    stage === 'purpose'
      ? // Geppetto's wish upon a star.
        pivot('157px 56px', [
          s('path', {
            d: 'M150 44 l5 11 12 2 -9 9 2 12 -10 -6 -10 6 2 -12 -9 -9 12 -2 Z',
            fill: '#FCAF45',
          }),
        ])
      : null
  const starSticker = star ? sticker(star, { at: [157, 56] }) : null

  /*
   * The scenery, if this stage has any.
   *
   * Built before the figure because a head-only stage has no figure of its own:
   * the scene's drawing *is* the body there, and the assembly below needs it in
   * hand.
   *
   * `figureTransform` is a static wrapper rather than a transform on `figure`
   * itself, because `figure` already carries the idle bob and the two would
   * overwrite each other. Nesting works: `transform-box: view-box` resolves
   * against the viewBox, not against the ancestor chain, so the bob still
   * pivots at the feet in local coordinates and the wrapper only maps the
   * result.
   */
  const scene = sceneFor(stage, {
    colors,
    gradientId,
    wood: WOOD,
    woodDark: WOOD_DARK,
    spark: SPARK,
    sticker,
  })

  /*
   * Head-only stages draw the scene's own head and nothing else.
   *
   * The alternative was to scale the real body up until the head filled the
   * frame, and it does not work: `.puppet` is `overflow: visible` for the FLIP
   * maths, so the legs would paint over the copy column, and the bob is a
   * translate in the figure's own user space, so the same scale multiplies it
   * until breathing reads as bouncing. A head drawn at the size it is wanted has
   * neither problem.
   *
   * It is still the *figure*, not scenery beside one: it carries `data-role` and
   * the idle below, because on that slide it is the thing that has to be alive.
   */
  const headOnly = HEAD_ONLY.has(stage)

  // Planted at the feet, so the whole body squashes downward instead of
  // shrinking toward its middle. A lone head has no feet, so it breathes around
  // its own middle.
  const origin = headOnly ? '100px 114px' : '100px 220px'

  /*
   * The paper card inside the figure, which is what spins on arrival.
   *
   * A group of its own because `figure` already runs the idle bob, and two
   * animations on one `transform` replace each other instead of adding up. The
   * bob stays on `figure` because that is the element the tests read to prove
   * the puppet is alive, by `data-role` and, in the glossary, as `.puppet > g`.
   */
  const card = headOnly
    ? pivot(origin, [...(scene?.inFigure ?? [])])
    : pivot(origin, [
        legs,
        ...(stage === 'busy' ? busyArms : [armLeft, armRight]),
        s('rect', {
          x: 78,
          y: 130,
          width: 44,
          height: 54,
          rx: REAL_BOY.has(stage) ? 14 : 6,
          fill: colors.body,
        }),
        heart,
        head,
        brain,
        socket,
        ...tokens,
        cricket,
        book,
        openBook,
      ])

  /*
   * He is a sticker too, cut out together with whatever he holds: the border and
   * shadow copies go inside the figure, under the card, so they bob with him.
   *
   * On scenes that shrink him the copies shrink with him, so their border is
   * drawn thicker by the same factor and comes out as wide as the props'.
   *
   * Deliberately no wrapper around the figure where there is no scene transform:
   * the glossary test finds the animated figure as `.puppet > g`, and a static
   * group in its place would read as a puppet frozen still.
   */
  const shrink = Number(/scale\(([\d.]+)/.exec(scene?.figureTransform ?? '')?.[1] ?? 1)
  const cut = cutOut(card, shrink)
  mirror(cut.pairs)

  const figure = pivot(origin, [...cut.layers, card])
  figure.dataset.role = 'figure'

  const body = scene?.figureTransform
    ? s('g', { transform: scene.figureTransform }, figure)
    : figure

  const svg = s(
    'svg',
    {
      class: 'puppet',
      viewBox: '0 0 200 240',
      width: size,
      height: size * 1.2,
      'aria-hidden': 'true',
      focusable: 'false',
    },
    s(
      'defs',
      null,
      s(
        'filter',
        { id: gradientId, x: '-60%', y: '-60%', width: '220%', height: '220%' },
        s('feGaussianBlur', { stdDeviation: '4', result: 'blur' }),
        s(
          'feMerge',
          null,
          s('feMergeNode', { in: 'blur' }),
          s('feMergeNode', { in: 'SourceGraphic' })
        )
      )
    ),
    strings,
    ...(scene?.behind ?? []),
    body,
    ...(scene?.front ?? []),
    starSticker
  )

  /* ----------------------------- the motion ---------------------------- */

  // The CSS prefers-reduced-motion rule cannot reach element.animate(), so the
  // preference has to be honoured here or the figure would keep bouncing for
  // someone who asked the system for stillness.
  if (prefersReducedMotion()) return svg

  // A real boy has more spring in him than a block of timber.
  const alive = REAL_BOY.has(stage)

  /*
   * The arrival. The figure spins in like a paper card while the slide's FLIP
   * carries it into place, and the scene assembles around it one sticker at a
   * time: props pop out of a puff of smoke, flat things are slapped down.
   */
  once(svg, card, TURN.keyframes, { duration: TURN.duration })

  let arriving = 0
  for (const { wrap, entrance, at } of stickers) {
    if (entrance === 'none') continue

    const delay = ENTRANCE_START + arriving * ENTRANCE_STAGGER
    arriving += 1
    const move = entrance === 'slap' ? SLAP : POP
    once(svg, wrap, move.keyframes, { duration: move.duration, delay })

    if (entrance === 'pop') {
      const cloud = poof(at[0], at[1])
      svg.append(cloud.node)
      for (const puff of cloud.puffs) {
        once(svg, puff.el, puff.keyframes, { duration: POOF_DURATION, delay })
      }
    }
  }

  /*
   * A blink every few seconds. The phase comes from the stage, so the two
   * figures on the menu cards, and a figure and the next one mid-FLIP, never
   * blink in unison.
   */
  idle(svg, eyes, BLINK, {
    duration: BLINK_PERIOD,
    delay: -((PUPPET_STAGES.indexOf(stage) * 1370) % BLINK_PERIOD),
    direction: 'normal',
    easing: 'linear',
  })

  if (headOnly) {
    /*
     * A breathe and a slow turn, and deliberately no translate.
     *
     * Everywhere else the idle lifts the figure a few pixels, which reads as
     * breathing at the size a whole puppet is drawn. On a head that fills the
     * frame the same few pixels read as a bounce. Scale and rotation mean the
     * same thing at any size, so those are what a lone head gets.
     */
    idle(
      svg,
      figure,
      [
        { transform: 'scale(0.991) rotate(-1.3deg)' },
        { transform: 'scale(1.013) rotate(1.3deg)' },
      ],
      { duration: 1900 }
    )
  } else {
    idle(
      svg,
      figure,
      [
        { transform: 'translateY(0px) scale(1.025, 0.975)' },
        { transform: `translateY(${alive ? -9 : -6}px) scale(0.985, 1.02)` },
      ],
      { duration: alive ? 620 : 780 }
    )

    idle(svg, head, [{ transform: 'rotate(-3deg)' }, { transform: 'rotate(3.5deg)' }], {
      duration: 1300,
      delay: -420,
    })

    idle(svg, armLeft, [{ transform: 'rotate(-10deg)' }, { transform: 'rotate(7deg)' }], {
      duration: 1120,
    })

    idle(svg, armRight, [{ transform: 'rotate(9deg)' }, { transform: 'rotate(-6deg)' }], {
      duration: 1240,
      delay: -300,
    })

    idle(svg, legs, [{ transform: 'rotate(-1.8deg)' }, { transform: 'rotate(1.8deg)' }], {
      duration: 1660,
      delay: -600,
    })

    // Four arms, four jobs, four rhythms: the lens sweeps, the bulb rises and
    // glows, the hammer strikes and the wrench turns.
    if (stage === 'busy') {
      const [lens, bulb, hammer, wrench] = busyArms
      idle(svg, lens, [{ transform: 'rotate(-16deg)' }, { transform: 'rotate(10deg)' }], { duration: 950 })
      idle(svg, bulb, [{ transform: 'rotate(10deg)' }, { transform: 'rotate(-12deg)' }], {
        duration: 1300,
        delay: -400,
      })
      idle(
        svg,
        hammer,
        // Raised out to the side, then down on the plank, a little bounce, and
        // back up: a swing, not a wave.
        [
          { transform: 'rotate(38deg)', offset: 0, easing: 'cubic-bezier(0.6, 0, 0.9, 0.4)' },
          { transform: 'rotate(-18deg)', offset: 0.35, easing: 'ease-out' },
          { transform: 'rotate(-11deg)', offset: 0.45, easing: 'ease-in-out' },
          { transform: 'rotate(38deg)', offset: 1 },
        ],
        // Linear overall: each segment carries its own curve, and the default
        // ease-in-out on top would push the strike late into the cycle.
        { duration: 720, direction: 'normal', easing: 'linear' }
      )
      idle(svg, wrench, [{ transform: 'rotate(22deg)' }, { transform: 'rotate(-18deg)' }], {
        duration: 820,
        delay: -260,
      })
      idle(svg, bulbGlow, [{ opacity: 0.2 }, { opacity: 0.85 }], { duration: 650 })
    }

    idle(svg, strings, [{ transform: 'rotate(-1.2deg)' }, { transform: 'rotate(1.2deg)' }], {
      duration: 2100,
    })
  }

  /*
   * The brain is not sitting there waiting: it is lowered into the head, settles,
   * beats a couple of times and the loop starts over. The slide says the model is
   * something you fit into the figure rather than something you teach it, and a
   * network that merely pulsed in place said the opposite.
   *
   * One infinite animation rather than a one-shot plus a pulse, so `stopPuppet`
   * has a single handle to cancel and a discarded slide leaves nothing running.
   */
  idle(
    svg,
    brain,
    [
      { offset: 0, transform: 'translateY(-46px) scale(0.7)', opacity: 0 },
      { offset: 0.1, transform: 'translateY(-46px) scale(0.7)', opacity: 0.9, easing: 'cubic-bezier(0.55, 0, 0.9, 0.6)' },
      // Lands with a little give, the way something heavy set down does.
      { offset: 0.3, transform: 'translateY(3px) scale(1.12)', opacity: 1, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
      { offset: 0.4, transform: 'translateY(0) scale(1)', opacity: 1 },
      { offset: 0.58, transform: 'translateY(0) scale(1.08)', opacity: 1 },
      { offset: 0.74, transform: 'translateY(0) scale(0.97)', opacity: 1 },
      { offset: 0.88, transform: 'translateY(0) scale(1.04)', opacity: 1 },
      { offset: 0.97, transform: 'translateY(0) scale(1)', opacity: 0 },
      { offset: 1, transform: 'translateY(-46px) scale(0.7)', opacity: 0 },
    ],
    { duration: 3200, direction: 'normal', easing: 'ease-in-out' }
  )

  idle(svg, heart, [{ transform: 'scale(0.92)' }, { transform: 'scale(1.16)' }], { duration: 560 })

  // Each piece leaves on its own beat, so the row reads as a stream rather than
  // as four blocks blinking together.
  tokens.forEach((token, index) => {
    idle(
      svg,
      token,
      [
        { transform: 'translateX(-7px) scale(0.8)', opacity: 0.25 },
        { transform: 'translateX(4px) scale(1)', opacity: 1 },
      ],
      { duration: 700, delay: -index * 175 }
    )
  })

  idle(
    svg,
    cricket,
    [
      { transform: 'translateY(0px) scale(1, 1)' },
      { transform: 'translateY(-8px) scale(0.94, 1.06)' },
    ],
    { duration: 460 }
  )

  idle(svg, lantern, [{ transform: 'rotate(-8deg)' }, { transform: 'rotate(9deg)' }], {
    duration: 940,
    delay: -200,
  })

  idle(
    svg,
    book,
    [
      { transform: 'translateY(3px) rotate(-4deg)' },
      { transform: 'translateY(-4px) rotate(5deg)' },
    ],
    { duration: 1500 }
  )

  idle(
    svg,
    star,
    [
      { transform: 'scale(0.82) rotate(-12deg)' },
      { transform: 'scale(1.14) rotate(14deg)' },
    ],
    { duration: 820 }
  )

  idle(
    svg,
    openBook,
    [
      { transform: 'rotate(-2.5deg) translateY(1px)' },
      { transform: 'rotate(2.5deg) translateY(-2px)' },
    ],
    { duration: 1400 }
  )

  // One page lifting and settling: he is reading it, not holding it for a photo.
  idle(svg, rightPage, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.72)' }], {
    duration: 1150,
    delay: -400,
  })

  // The lie itself: the nose shoots out once, with a small overshoot, and stays
  // out. It settles on its natural length, so nothing depends on fill modes.
  if (LYING.has(stage) && typeof noseGroup.animate === 'function') {
    noseGroup.animate([{ transform: 'scaleX(0.14)' }, { transform: 'scaleX(1)' }], {
      duration: 520,
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      fill: 'backwards',
    })
  }

  // The scenery's own loops, registered here so stopPuppet() reaches them too.
  for (const { target, keyframes, options } of scene?.motions ?? []) {
    idle(svg, target, keyframes, options)
  }

  return svg
}
