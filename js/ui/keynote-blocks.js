// @ts-check
/**
 * The keynote's content blocks.
 *
 * The first track is pure narration: a figure, a story, a lesson. The agentic
 * track argues instead of tells, and an argument needs shapes the narration does
 * not have: the four workflow patterns are a table, the loop is a ring of steps,
 * ReAct is a log, compounding error is two bars next to each other. Those live
 * here.
 *
 * Two rules hold the set together.
 *
 * The first is that a block is data in data/keynote-agentic.js and geometry
 * here, the same split the slides themselves use. Nothing in this file knows
 * what a workflow is.
 *
 * The second is where the motion goes. One-shot entrances are JS, through
 * playEnter, because they need computed per-element delays and have to be
 * skipped under prefers-reduced-motion. Anything that loops forever is a CSS
 * animation declared in css/keynote-blocks.css, because the global reduce rule
 * in base.css already neutralises those and, unlike element.animate(), a CSS
 * animation on a discarded node holds no reference that would keep it alive.
 */

import { h, setChildren } from '../lib/dom.js'
import { icon } from '../icons.js'
import { playEnter, prefersReducedMotion } from './flip.js'

/**
 * @typedef {Object} PointsBlock A labelled list. The workhorse.
 * @property {'points'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<{ iconName?: string, label: string, text: string }>} items
 */

/**
 * @typedef {Object} TableBlock
 * @property {'table'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<string>} head
 * @property {ReadonlyArray<ReadonlyArray<string>>} rows
 */

/**
 * @typedef {Object} FlowBlock Steps in a ring, with a pulse running them.
 * @property {'flow'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<string>} steps
 * @property {string} [back] Label for the arrow that returns to the first step.
 */

/**
 * @typedef {Object} TraceBlock A ReAct log.
 * @property {'trace'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<{ kind: TraceKind, text: string }>} rows
 */

/** @typedef {'input' | 'thought' | 'action' | 'observation' | 'final'} TraceKind */

/**
 * @typedef {Object} MeterBlock Bars that grow to a percentage.
 * @property {'meter'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<{ label: string, detail: string, percent: number }>} rows
 */

/**
 * @typedef {Object} CompareBlock Two panels, side by side.
 * @property {'compare'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<{ title: string, iconName: string, items: ReadonlyArray<string> }>} columns
 */

/**
 * @typedef {Object} LadderBlock The progression, as steps up.
 * @property {'ladder'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<{ label: string, adds?: string }>} rungs
 */

/**
 * @typedef {Object} LinksBlock
 * @property {'links'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<{ label: string, source: string, href: string }>} items
 */

/**
 * @typedef {Object} TradeoffBlock Two approaches, each with what it buys and
 *   what it costs. `compare` puts the two side by side as flat lists, which is
 *   right when the argument is "these differ"; this one is for "both are valid,
 *   and here is the bill", so the good and the bad are split rather than mixed
 *   into one column the reader has to sort themselves.
 * @property {'tradeoff'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<{
 *   title: string,
 *   iconName: string,
 *   example?: string,
 *   pros: ReadonlyArray<string>,
 *   cons: ReadonlyArray<string>,
 * }>} columns
 */

/**
 * @typedef {Object} AcronymBlock An acronym spelled out: each letter over the
 *   word it stands for, and the translation underneath, small.
 * @property {'acronym'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<string>} words The words, in the original language.
 * @property {string} lang Their language, for screen readers (`en`).
 * @property {string} translation What they mean, in Portuguese.
 */

/**
 * @typedef {Object} AssemblyBlock The production line: one brain per model of a
 *   company on a belt, and the one clicked goes into the puppet's head.
 * @property {'assembly'} type
 * @property {string} [caption]
 * @property {ReadonlyArray<import('../data/llm-vendors.js').Vendor>} vendors
 * @property {string} [vendor] The company the belt starts on, by id.
 */

/**
 * @typedef {PointsBlock | TableBlock | FlowBlock | TraceBlock | MeterBlock
 *   | CompareBlock | LadderBlock | LinksBlock | TradeoffBlock
 *   | AssemblyBlock | AcronymBlock} KeynoteBlock
 */

/** How each kind of trace row is labelled and marked. */
const TRACE_KINDS = Object.freeze({
  input: { label: 'Entrada', iconName: 'user-round' },
  thought: { label: 'Pensamento', iconName: 'brain' },
  action: { label: 'Ação', iconName: 'wrench' },
  observation: { label: 'Observação', iconName: 'eye' },
  final: { label: 'Resposta final', iconName: 'check' },
})

/**
 * Reveal a list of nodes in sequence.
 *
 * The step is deliberately short. A cascade is meant to say "these belong
 * together and there are several of them", and past about 80ms a reader starts
 * waiting for the last row instead of reading the first.
 *
 * @param {Element[]} nodes
 * @param {{ start?: number, step?: number, distance?: number }} [options]
 * @returns {void}
 */
function revealAll(nodes, options = {}) {
  const { start = 220, step = 60, distance = 10 } = options
  nodes.forEach((node, index) => {
    playEnter(node, { delay: start + index * step, distance })
  })
}

/**
 * @param {string} [text]
 * @returns {HTMLElement | null}
 */
function caption(text) {
  return text ? h('p', { class: 'knote-caption' }, text) : null
}

/* -------------------------------- renderers ------------------------------- */

/**
 * @typedef {Object} RenderedBlock
 * @property {HTMLElement} element
 * @property {Element[]} steps The nodes to reveal, in reading order.
 */

/**
 * @param {PointsBlock} block
 * @returns {RenderedBlock}
 */
function points(block) {
  const items = block.items.map((item) =>
    h(
      'li',
      { class: 'knote-point' },
      h(
        'span',
        { class: 'knote-point__mark', 'aria-hidden': 'true' },
        item.iconName ? icon(item.iconName, { size: 14 }) : null
      ),
      h(
        'span',
        { class: 'knote-point__body' },
        h('span', { class: 'knote-point__label' }, item.label),
        h('span', { class: 'knote-point__text' }, item.text)
      )
    )
  )

  return {
    element: h('div', { class: 'knote knote--points' }, caption(block.caption), h('ul', { class: 'knote-points' }, items)),
    steps: items,
  }
}

/**
 * The app's first real table. Built as a table rather than as a grid because it
 * has a header row that means something, and a screen reader should say so.
 *
 * @param {TableBlock} block
 * @returns {RenderedBlock}
 */
function table(block) {
  const rows = block.rows.map((cells) =>
    h(
      'tr',
      { class: 'knote-table__row' },
      ...cells.map((cell, column) =>
        h('td', { class: column === 0 ? 'knote-table__cell knote-table__cell--lead' : 'knote-table__cell' }, cell)
      )
    )
  )

  const element = h(
    'div',
    { class: 'knote knote--table' },
    caption(block.caption),
    h(
      'div',
      { class: 'knote-table__scroll' },
      h(
        'table',
        { class: 'knote-table' },
        h('thead', null, h('tr', null, ...block.head.map((label) => h('th', { scope: 'col' }, label)))),
        h('tbody', null, ...rows)
      )
    )
  )

  return { element, steps: rows }
}

/**
 * @param {FlowBlock} block
 * @returns {RenderedBlock}
 */
function flow(block) {
  const chips = block.steps.map((step, index) =>
    h(
      'li',
      { class: 'knote-flow__step' },
      h(
        'span',
        {
          class: 'knote-flow__chip',
          // The pulse is one CSS animation shared by every chip, offset per
          // position, which is what makes the light look like it is travelling.
          style: { animationDelay: `${index * 320}ms` },
        },
        step
      ),
      index < block.steps.length - 1
        ? h('span', { class: 'knote-flow__arrow', 'aria-hidden': 'true' }, icon('chevron-right', { size: 13 }))
        : null
    )
  )

  const element = h(
    'div',
    { class: 'knote knote--flow' },
    caption(block.caption),
    h('ol', { class: 'knote-flow' }, ...chips),
    block.back
      ? h(
          'p',
          { class: 'knote-flow__back' },
          icon('rotate-ccw', { size: 13 }),
          block.back
        )
      : null
  )

  return { element, steps: chips }
}

/**
 * @param {TraceBlock} block
 * @returns {RenderedBlock}
 */
function trace(block) {
  const rows = block.rows.map((row) => {
    const kind = TRACE_KINDS[row.kind]
    return h(
      'li',
      { class: 'knote-trace__row', dataset: { kind: row.kind } },
      h(
        'span',
        { class: 'knote-trace__kind' },
        h('span', { class: 'knote-trace__icon', 'aria-hidden': 'true' }, icon(kind.iconName, { size: 13 })),
        kind.label
      ),
      h('span', { class: 'knote-trace__text' }, row.text)
    )
  })

  const element = h(
    'div',
    { class: 'knote knote--trace' },
    caption(block.caption),
    h('ol', { class: 'knote-trace' }, ...rows)
  )

  // Slower than the other blocks on purpose: this one is meant to read as being
  // written, and a log that appears all at once loses the whole point of ReAct.
  return { element, steps: rows }
}

/**
 * @param {MeterBlock} block
 * @returns {RenderedBlock}
 */
function meter(block) {
  const rows = block.rows.map((row) => {
    const fill = h('span', {
      class: 'knote-meter__fill',
      style: { width: `${Math.max(0, Math.min(100, row.percent))}%` },
    })

    // Growing the bar is the argument: the number is not interesting, the drop
    // between the two bars is.
    if (!prefersReducedMotion() && typeof fill.animate === 'function') {
      fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
        duration: 760,
        delay: 320,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'backwards',
      })
    }

    return h(
      'li',
      { class: 'knote-meter__row' },
      h(
        'span',
        { class: 'knote-meter__head' },
        h('span', { class: 'knote-meter__label' }, row.label),
        h('span', { class: 'knote-meter__value' }, `${row.percent}%`)
      ),
      h('span', { class: 'knote-meter__track' }, fill),
      h('span', { class: 'knote-meter__detail' }, row.detail)
    )
  })

  return {
    element: h('div', { class: 'knote knote--meter' }, caption(block.caption), h('ul', { class: 'knote-meter' }, ...rows)),
    steps: rows,
  }
}

/**
 * @param {CompareBlock} block
 * @returns {RenderedBlock}
 */
function compare(block) {
  const columns = block.columns.map((column, index) =>
    h(
      'div',
      { class: 'knote-compare__column', dataset: { side: index === 0 ? 'left' : 'right' } },
      h(
        'p',
        { class: 'knote-compare__title' },
        h('span', { class: 'knote-compare__icon', 'aria-hidden': 'true' }, icon(column.iconName, { size: 14 })),
        column.title
      ),
      h(
        'ul',
        { class: 'knote-compare__list' },
        ...column.items.map((item) => h('li', null, item))
      )
    )
  )

  return {
    element: h('div', { class: 'knote knote--compare' }, caption(block.caption), h('div', { class: 'knote-compare' }, ...columns)),
    steps: columns,
  }
}

/**
 * @param {LadderBlock} block
 * @returns {RenderedBlock}
 */
function ladder(block) {
  /** @type {HTMLElement[]} */
  const steps = []

  const rungs = block.rungs.flatMap((rung, index) => {
    /** @type {(HTMLElement | null)[]} */
    const parts = []

    if (rung.adds) {
      // Carries the level of the rung it produces, so CSS can line the "+" up
      // with it. Keyed on the attribute rather than on nth-of-type because rungs
      // and additions are both <p> and the positional count interleaves them.
      const adds = h(
        'p',
        { class: 'knote-ladder__adds', dataset: { level: String(index) } },
        h('span', { class: 'knote-ladder__plus', 'aria-hidden': 'true' }, '+'),
        rung.adds
      )
      steps.push(adds)
      parts.push(adds)
    }

    const rungEl = h(
      'p',
      { class: 'knote-ladder__rung', dataset: { level: String(index) } },
      h('span', { class: 'knote-ladder__label' }, rung.label)
    )
    steps.push(rungEl)
    parts.push(rungEl)

    return parts
  })

  return {
    element: h('div', { class: 'knote knote--ladder' }, caption(block.caption), h('div', { class: 'knote-ladder' }, ...rungs)),
    steps,
  }
}

/**
 * @param {LinksBlock} block
 * @returns {RenderedBlock}
 */
function links(block) {
  const items = block.items.map((item) =>
    h(
      'li',
      { class: 'knote-link' },
      h(
        'a',
        { class: 'knote-link__anchor', href: item.href, target: '_blank', rel: 'noreferrer' },
        h(
          'span',
          { class: 'knote-link__body' },
          h('span', { class: 'knote-link__label' }, item.label),
          h('span', { class: 'knote-link__source' }, item.source)
        ),
        h('span', { class: 'knote-link__go', 'aria-hidden': 'true' }, icon('arrow-right', { size: 14 }))
      )
    )
  )

  return {
    element: h('div', { class: 'knote knote--links' }, caption(block.caption), h('ul', { class: 'knote-links' }, ...items)),
    steps: items,
  }
}

/**
 * @param {TradeoffBlock} block
 * @returns {RenderedBlock}
 */
function tradeoff(block) {
  /**
   * @param {'pros' | 'cons'} kind
   * @param {ReadonlyArray<string>} items
   * @returns {HTMLElement}
   */
  const list = (kind, items) =>
    h(
      'div',
      { class: 'knote-tradeoff__side', dataset: { kind } },
      h(
        'p',
        { class: 'knote-tradeoff__side-label' },
        h(
          'span',
          { class: 'knote-tradeoff__side-icon', 'aria-hidden': 'true' },
          icon(kind === 'pros' ? 'check' : 'circle-slash', { size: 12 })
        ),
        kind === 'pros' ? 'A favor' : 'O preço'
      ),
      h('ul', { class: 'knote-tradeoff__list' }, ...items.map((item) => h('li', null, item)))
    )

  const columns = block.columns.map((column) =>
    h(
      'div',
      { class: 'knote-tradeoff__column' },
      h(
        'p',
        { class: 'knote-tradeoff__title' },
        h(
          'span',
          { class: 'knote-tradeoff__icon', 'aria-hidden': 'true' },
          icon(column.iconName, { size: 14 })
        ),
        column.title
      ),
      // The example first, because the pair of them is the whole argument: two
      // sentences that ask for the same thing and get there differently.
      column.example ? h('p', { class: 'knote-tradeoff__example' }, column.example) : null,
      list('pros', column.pros),
      list('cons', column.cons)
    )
  )

  /*
   * The channel between the two boxes.
   *
   * It carries the claim the caption makes: one request, and it goes both ways.
   * A pulse falls down the middle and each pair of arrows lights as it passes,
   * pointing into both boxes at once, so the eye is told that the two columns
   * are two answers to the same thing rather than two unrelated lists.
   *
   * The loop is CSS, per the rule at the top of css/keynote-blocks.css: it runs
   * forever, so it has to be reachable by the global reduce-motion rule and hold
   * no reference that outlives the slide. Only the per-arrow offset is set here,
   * the same way the flow block staggers its chips.
   */
  const bridge = h(
    'div',
    { class: 'knote-tradeoff__bridge', 'aria-hidden': 'true' },
    h('span', { class: 'knote-tradeoff__track' }),
    h('span', { class: 'knote-tradeoff__drop' }),
    ...[0, 1, 2].map((index) =>
      h(
        'span',
        {
          class: 'knote-tradeoff__rung',
          style: { animationDelay: `${160 + index * 800}ms` },
        },
        icon('chevron-left', { size: 14 }),
        icon('chevron-right', { size: 14 })
      )
    )
  )

  return {
    element: h(
      'div',
      { class: 'knote knote--tradeoff' },
      caption(block.caption),
      h('div', { class: 'knote-tradeoff' }, columns[0], bridge, ...columns.slice(1))
    ),
    steps: columns,
  }
}

/**
 * The production line.
 *
 * A belt of brains, one per model of the chosen company, Anthropic first. A
 * click fits that brain into the puppet: it flies from the belt to the empty
 * socket in his head (ui/puppet.js, stage `assembly`) and lights up there in
 * the company's colour. The dropdown changes the factory, and so the belt.
 *
 * The belt and the figure are drawn by different modules and meet only through
 * the socket's `data-brain-slot` attribute, looked up inside the same dialog.
 * Without a socket (the block rendered somewhere with no figure) the choice
 * still shows and is still announced; there is just nothing to fly to.
 *
 * The brains do not ride the belt: buttons that move are buttons nobody can
 * click. The belt's surface moves under them instead.
 *
 * @param {AssemblyBlock} block
 * @returns {RenderedBlock}
 */
function assembly(block) {
  let current = Math.max(0, block.vendors.findIndex((vendor) => vendor.id === block.vendor))
  /** @type {string | null} */
  let fitted = null

  const brains = h('ul', { class: 'knote-line__brains' })
  const status = h(
    'p',
    { class: 'knote-line__status', role: 'status', 'aria-live': 'polite' },
    'Clique num cérebro para encaixar no boneco.'
  )

  /*
   * The figure is a sticker (ui/sticker.js): its white border and its shadow are
   * copies of the drawing laid under it, so the socket is in the document three
   * times. The drawing itself is the last; the copies go first.
   */
  /** @returns {Element[]} The socket and its copies, the drawing's own last. */
  const sockets = () => [...(element.closest('dialog') ?? document).querySelectorAll('[data-brain-slot]')]

  /**
   * Light the brain up in the head, in the company's colour. The copies light up
   * too, as silhouettes, so the brain gets the same white edge as the rest.
   * @param {Element[]} slots
   * @param {string} color
   */
  const light = (slots, color) => {
    for (const slot of slots) {
      if (!(slot instanceof SVGElement)) continue
      slot.style.color = color
      slot.querySelector('[data-brain-socket]')?.setAttribute('opacity', '0')
      const network = slot.querySelector('[data-brain-network]')
      if (!(network instanceof SVGElement)) continue
      network.setAttribute('opacity', '1')
      if (prefersReducedMotion()) continue
      network.animate(
        [
          { transform: 'scale(0.4)', opacity: 0 },
          { transform: 'scale(1.18)', opacity: 1, offset: 0.6 },
          { transform: 'scale(1)', opacity: 1 },
        ],
        { duration: 460, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }
      )
    }
  }

  /**
   * Fly a copy of the clicked brain to the socket, then light it up there.
   * @param {HTMLElement} from The brain's disc on the belt.
   * @param {string} color
   */
  const fit = (from, color) => {
    const slots = sockets()
    const target = slots.at(-1)
    if (!target || prefersReducedMotion()) {
      light(slots, color)
      return
    }
    const start = from.getBoundingClientRect()
    const end = target.getBoundingClientRect()
    // Inside the dialog, so it is drawn in the same top layer as the slide.
    const host = element.closest('dialog') ?? document.body
    const flyer = /** @type {HTMLElement} */ (from.cloneNode(true))
    flyer.classList.add('knote-line__flyer')
    Object.assign(flyer.style, {
      left: `${start.left}px`,
      top: `${start.top}px`,
      width: `${start.width}px`,
      height: `${start.height}px`,
    })
    host.append(flyer)
    const dx = end.left + end.width / 2 - (start.left + start.width / 2)
    const dy = end.top + end.height / 2 - (start.top + start.height / 2)
    const animation = flyer.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        // Up and over, the way something tossed travels.
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 90}px) scale(0.9) rotate(-12deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.45) rotate(0deg)`, opacity: 0.9 },
      ],
      { duration: 620, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }
    )
    const done = () => {
      flyer.remove()
      light(slots, color)
    }
    animation.addEventListener('finish', done)
    animation.addEventListener('cancel', done)
  }

  /** @returns {HTMLElement[]} The brains, so a repaint can cascade them. */
  function fill() {
    const vendor = block.vendors[current]
    const items = vendor.models.map((model) => {
      const key = `${vendor.id}/${model.name}`
      const disc = h(
        'span',
        {
          class: 'knote-line__disc',
          'aria-hidden': 'true',
          // A custom property needs setProperty: assigning it to `style` is a no-op.
          ref: (/** @type {HTMLElement} */ el) => el.style.setProperty('--brain', vendor.color),
        },
        icon('brain', { size: 17 })
      )
      return h(
        'li',
        { class: 'knote-line__item' },
        h(
          'button',
          {
            type: 'button',
            class: 'knote-line__brain',
            'aria-pressed': String(fitted === key),
            onclick: (/** @type {MouseEvent} */ event) => {
              fitted = key
              for (const button of brains.querySelectorAll('.knote-line__brain')) {
                button.setAttribute('aria-pressed', String(button === event.currentTarget))
              }
              status.textContent = `No boneco: ${model.name}, da ${vendor.name}.`
              fit(disc, vendor.color)
            },
          },
          disc,
          h(
            'span',
            { class: 'knote-line__text' },
            h('span', { class: 'knote-line__name' }, model.name),
            h(
              'span',
              { class: 'knote-line__meta' },
              h(
                'span',
                { class: 'knote-line__level', 'aria-hidden': 'true' },
                ...[1, 2, 3, 4, 5].map((step) => h('span', { dataset: { on: String(step <= model.level) } }))
              ),
              model.pick ? h('span', { class: 'knote-line__pick' }, 'mais indicado') : null
            )
          )
        )
      )
    })
    setChildren(brains, ...items)
    return items
  }

  const select = h(
    'select',
    {
      class: 'input knote-picker__select',
      onchange: (/** @type {Event} */ event) => {
        const chosen = Number(/** @type {HTMLSelectElement} */ (event.target).value)
        if (chosen === current) return
        current = chosen
        revealAll(fill(), { start: 0, step: 45, distance: 8 })
      },
    },
    ...block.vendors.map((vendor, index) => h('option', { value: String(index), selected: index === current }, vendor.name))
  )

  const field = h(
    'label',
    { class: 'knote-picker__field' },
    h('span', { class: 'knote-picker__label' }, 'Empresa'),
    h(
      'span',
      { class: 'knote-picker__control' },
      select,
      h('span', { class: 'knote-picker__caret', 'aria-hidden': 'true' }, icon('chevron-down', { size: 15 }))
    )
  )

  const items = fill()

  const element = h(
    'div',
    { class: 'knote knote--assembly', dataset: { interactive: 'true' } },
    caption(block.caption),
    field,
    h('div', { class: 'knote-line' }, h('div', { class: 'knote-line__belt', 'aria-hidden': 'true' }), brains),
    status
  )

  return { element, steps: [field, ...items] }
}

/**
 * An acronym, spelled out.
 *
 * Each initial is drawn large over its word, and the word repeats it in colour,
 * so the eye goes from the letter to where it came from. The translation sits
 * under the row, small and quiet: the English is what the reader will meet out
 * there, the Portuguese is only so it makes sense.
 *
 * The big letters are decoration (aria-hidden); the words are read as one
 * phrase, in their own language, followed by the translation.
 *
 * @param {AcronymBlock} block
 * @returns {RenderedBlock}
 */
function acronym(block) {
  const tiles = block.words.map((word) =>
    h(
      'span',
      { class: 'knote-acronym__tile' },
      h('span', { class: 'knote-acronym__letter', 'aria-hidden': 'true' }, word.charAt(0)),
      h(
        'span',
        { class: 'knote-acronym__word' },
        h('span', { class: 'knote-acronym__initial' }, word.charAt(0)),
        word.slice(1)
      )
    )
  )
  const translation = h('p', { class: 'knote-acronym__translation' }, block.translation)

  return {
    element: h(
      'div',
      { class: 'knote knote--acronym' },
      caption(block.caption),
      h('p', { class: 'knote-acronym__row', lang: block.lang }, ...tiles),
      translation
    ),
    steps: [...tiles, translation],
  }
}

/**
 * How fast each kind of block cascades. Only the trace differs, and it differs
 * because it is the one block whose subject is the passing of time.
 * @type {Readonly<Record<string, { start?: number, step?: number }>>}
 */
const PACE = Object.freeze({
  trace: { start: 240, step: 105 },
})

/** @type {Readonly<Record<string, (block: any) => RenderedBlock>>} */
const RENDERERS = Object.freeze({
  points,
  table,
  flow,
  trace,
  meter,
  compare,
  ladder,
  links,
  tradeoff,
  assembly,
  acronym,
})

/**
 * Build the block column for a slide.
 *
 * Returns the container plus a `reveal` to call *after* it is in the document.
 * Splitting the two matters: playEnter measures nothing, but an entrance that
 * starts before the node is attached is an entrance nobody sees.
 *
 * @param {ReadonlyArray<KeynoteBlock>} blocks
 * @returns {{ element: HTMLElement, reveal: () => void }}
 */
export function renderBlocks(blocks) {
  /** @type {Array<() => void>} */
  const reveals = []

  const element = h(
    'div',
    { class: 'keynote__blocks' },
    ...blocks.map((block) => {
      const build = RENDERERS[block.type]
      if (!build) return null

      const rendered = build(block)
      const pace = PACE[block.type] ?? {}
      reveals.push(() => revealAll(rendered.steps, pace))
      return rendered.element
    })
  )

  return {
    element,
    reveal: () => {
      for (const run of reveals) run()
    },
  }
}
