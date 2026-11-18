// @ts-check
/**
 * Choosing the agent's brain: first the company, then one of its models.
 *
 * The shelf is the keynote's (data/llm-vendors.js): the current generation of
 * each company, described in the company's own words, with one model marked as
 * the most recommended. A company on its own is not a choice, only a way to
 * narrow the list, so nothing is saved until a model is picked; picking one
 * saves the pair as `agent.model`.
 *
 * Both lists are radiogroups (arrow keys move the choice, ui/option-card.js).
 * They are rebuilt when the choice changes, and the focused card is found again
 * by its `data-focus-key`, so a keyboard user is never stranded.
 *
 * Hovering a model opens a window above the mouse with its numbers: the
 * average cost per million tokens, input, output and cache prices, what a
 * typical agent task costs, the context, the longest answer and the speed
 * (data/model-stats.js). The window is a picture: the same numbers are each
 * card's description for assistive technology, and the keyboard opens the
 * window on the focused card.
 */

import { h, s, setChildren } from '../lib/dom.js'
import { icon } from '../icons.js'
import { LLM_VENDORS, getVendor } from '../data/llm-vendors.js'
import { EVENODD_LOGOS, VENDOR_LOGOS } from '../data/vendor-logos.js'
import { MODEL_STATS_VERIFIED_ON, blendedPrice, getModelStats, taskCost } from '../data/model-stats.js'
import { floatingCard } from '../ui/floating.js'
import { builderStore, updateAgentFields } from '../stores/builder-store.js'
import { wireRadioGroup } from '../ui/option-card.js'

/**
 * A company's logo on a white tile, or its initial on its colour for a company
 * the logo set does not have (data/vendor-logos.js).
 * @param {import('../data/llm-vendors.js').Vendor} vendor
 * @param {number} [size]
 * @returns {HTMLElement}
 */
export function vendorBadge(vendor, size = 44) {
  const logo = VENDOR_LOGOS[vendor.id]
  if (logo) {
    return h(
      'span',
      {
        class: 'vendor-logo',
        'aria-hidden': 'true',
        style: { width: `${size}px`, height: `${size}px` },
      },
      s(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: Math.round(size * 0.6),
          height: Math.round(size * 0.6),
          'fill-rule': EVENODD_LOGOS.has(vendor.id) ? 'evenodd' : null,
          focusable: 'false',
        },
        ...logo.map((path) => s('path', { d: path.d, fill: path.fill }))
      )
    )
  }
  return h(
    'span',
    {
      class: 'vendor-badge',
      'aria-hidden': 'true',
      style: {
        width: `${size}px`,
        height: `${size}px`,
        background: vendor.color,
        fontSize: `${Math.round(size * (vendor.mark.length > 1 ? 0.36 : 0.46))}px`,
      },
    },
    vendor.mark
  )
}

const UNPUBLISHED = 'não publicado'

/**
 * @param {number | null} value US$
 * @returns {string}
 */
function money(value) {
  if (value === null) return UNPUBLISHED
  if (value === 0) return 'grátis'
  const digits = value < 0.01 ? 4 : value < 0.1 ? 3 : 2
  return `US$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: digits })}`
}

/**
 * @param {number | null} value
 * @returns {string}
 */
function tokens(value) {
  if (value === null) return UNPUBLISHED
  if (value >= 1_000_000) {
    const millions = value / 1_000_000
    return `${millions.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ${millions < 2 ? 'milhão' : 'milhões'} de tokens`
  }
  return `${Math.round(value / 1000).toLocaleString('pt-BR')} mil tokens`
}

/**
 * @param {string | null} value AAAA-MM
 * @returns {string}
 */
function month(value) {
  if (!value) return ''
  const [year, number] = value.split('-').map(Number)
  return new Date(year, number - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })
}

/**
 * The model's numbers in one sentence, for its card's description.
 * @param {import('../data/model-stats.js').ModelStats | undefined} stats
 * @returns {string}
 */
function statsSentence(stats) {
  if (!stats) return ''
  const blended = blendedPrice(stats)
  return [
    blended === null ? 'Preço por token não publicado.' : `Custo médio de ${money(blended)} por milhão de tokens.`,
    stats.input !== null && stats.output !== null
      ? `Entrada ${money(stats.input)}, saída ${money(stats.output)}.`
      : '',
    stats.context !== null ? `Contexto de ${tokens(stats.context)}.` : '',
  ]
    .filter(Boolean)
    .join(' ')
}

/**
 * The window's content for one model.
 * @param {import('../data/llm-vendors.js').Vendor} vendor
 * @param {import('../data/llm-vendors.js').VendorModel} model
 * @returns {Node[]}
 */
function statsContent(vendor, model) {
  const stats = getModelStats(vendor.id, model.name)

  const head = h(
    'div',
    { class: 'model-stats__head' },
    vendorBadge(vendor, 30),
    h(
      'div',
      { class: 'model-stats__title' },
      h('strong', {}, model.name),
      h('span', {}, [vendor.name, stats?.released ? `lançado em ${month(stats.released)}` : ''].filter(Boolean).join(' · '))
    ),
    h(
      'span',
      { class: 'level-bar model-stats__level' },
      ...[1, 2, 3, 4, 5].map((step) => h('span', { class: 'level-bar__segment', dataset: { on: String(step <= model.level) } }))
    )
  )

  if (!stats) return [head, h('p', { class: 'model-stats__note' }, 'Ainda sem números para este modelo.')]

  const blended = blendedPrice(stats)
  const task = taskCost(stats)
  return [
    head,
    h(
      'div',
      { class: 'model-stats__price' },
      h(
        'span',
        { class: 'model-stats__price-label' },
        'Custo médio',
        h('small', {}, 'por milhão de tokens, 3 de entrada para 1 de saída')
      ),
      h('strong', { class: blended === null ? 'is-empty' : null }, blended === null ? UNPUBLISHED : money(blended))
    ),
    // Compact on purpose: the window sits above the mouse, and a short one
    // fits above it almost anywhere on the page.
    h(
      'dl',
      { class: 'model-stats__grid' },
      tile('Entrada', money(stats.input)),
      tile('Saída', money(stats.output)),
      tile('Cache', money(stats.cached)),
      tile('Contexto', shortTokens(stats.context)),
      tile('Saída máx.', shortTokens(stats.maxOutput)),
      tile('Velocidade', stats.speed === null ? UNPUBLISHED : `${stats.speed} tok/s`)
    ),
    h(
      'p',
      { class: 'model-stats__task' },
      'Tarefa típica (20 mil tokens lidos, 2 mil escritos): ',
      h('strong', {}, task === null ? UNPUBLISHED : `≈ ${money(task)}`)
    ),
    stats.note ? h('p', { class: 'model-stats__note' }, stats.note) : null,
    h('p', { class: 'model-stats__source' }, `Fonte: ${stats.source} · conferido em ${MODEL_STATS_VERIFIED_ON}`),
  ].filter((node) => node !== null)
}

/**
 * @param {number | null} value
 * @returns {string}
 */
function shortTokens(value) {
  if (value === null) return UNPUBLISHED
  if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi`
  return `${Math.round(value / 1000).toLocaleString('pt-BR')} mil`
}

/**
 * @param {string} label
 * @param {string} value
 * @returns {HTMLElement}
 */
function tile(label, value) {
  return h(
    'div',
    { class: 'model-stats__tile' },
    h('dt', {}, label),
    h('dd', { class: value === UNPUBLISHED ? 'is-empty' : null }, value === UNPUBLISHED ? 'não publ.' : value)
  )
}

/** @returns {{ element: HTMLElement, destroy: () => void }} */
export function modelPicker() {
  let vendorId = builderStore.getState().agent.model?.vendor ?? null
  const element = h('div', { class: 'model-picker' })

  // One window for every model, in the top layer: it never lives inside a
  // card, so its text never becomes part of a card's name.
  const statsCard = h('div', { class: 'model-stats', 'aria-hidden': 'true' })
  document.body.append(statsCard)
  const statsWindow = floatingCard(statsCard, { followPointer: true, gap: 14 })

  const render = () => {
    const active = document.activeElement
    const focusKey =
      active instanceof HTMLElement && element.contains(active) ? (active.dataset.focusKey ?? null) : null

    const model = builderStore.getState().agent.model ?? null
    const vendor = getVendor(vendorId ?? undefined)

    const vendors = h(
      'div',
      { class: 'vendor-grid', 'aria-label': 'Empresa' },
      ...LLM_VENDORS.map((candidate) =>
        h(
          'button',
          {
            type: 'button',
            class: 'vendor-card',
            role: 'radio',
            'aria-checked': String(candidate.id === vendorId),
            dataset: { focusKey: `vendor-${candidate.id}` },
            onclick: () => {
              if (vendorId === candidate.id) return
              vendorId = candidate.id
              render()
            },
          },
          vendorBadge(candidate),
          h(
            'span',
            { class: 'vendor-card__text' },
            h('span', { class: 'vendor-card__name' }, candidate.name),
            h(
              'span',
              { class: 'vendor-card__count' },
              candidate.models.length === 1 ? '1 modelo' : `${candidate.models.length} modelos`
            )
          )
        )
      ),
      // Not choosing is a choice too, and the last card of the row says so.
      h(
        'button',
        {
          type: 'button',
          class: 'vendor-card vendor-card--none',
          role: 'radio',
          'aria-checked': String(vendorId === null && !model),
          dataset: { focusKey: 'vendor-none' },
          onclick: () => {
            vendorId = null
            if (builderStore.getState().agent.model) updateAgentFields({ model: null })
            else render()
          },
        },
        h('span', { class: 'vendor-logo vendor-logo--none', 'aria-hidden': 'true' }, icon('circle-slash', { size: 22 })),
        h(
          'span',
          { class: 'vendor-card__text' },
          h('span', { class: 'vendor-card__name' }, 'Sem modelo definido'),
          h('span', { class: 'vendor-card__count' }, 'Escolher depois')
        )
      )
    )
    wireRadioGroup(vendors)

    // Remembered so a window open on a model opens again on its new card.
    const openKey = statsWindow.openOn()?.dataset.focusKey ?? null

    /** @type {HTMLElement[]} */
    const descriptions = []
    const models = vendor
      ? h(
          'div',
          { class: 'model-list', 'aria-label': `Modelo da ${vendor.name}` },
          ...vendor.models.map((candidate, index) => {
            const selected = model?.vendor === vendor.id && model.name === candidate.name
            const describedBy = `model-stats-${vendor.id}-${index}`
            descriptions.push(h('span', { id: describedBy }, statsSentence(getModelStats(vendor.id, candidate.name))))
            const card = h(
              'button',
              {
                type: 'button',
                class: 'model-card',
                role: 'radio',
                'aria-checked': String(selected),
                'aria-describedby': describedBy,
                dataset: { focusKey: `model-${vendor.id}-${candidate.name}` },
                onclick: () => updateAgentFields({ model: { vendor: vendor.id, name: candidate.name } }),
              },
              h(
                'span',
                { class: 'model-card__head' },
                h('span', { class: 'model-card__name' }, candidate.name),
                candidate.pick ? h('span', { class: 'model-card__pick' }, 'Mais indicado') : null
              ),
              h('span', { class: 'model-card__use' }, candidate.use),
              // The level, as five segments: how capable it is on the shelf.
              h(
                'span',
                { class: 'model-card__level' },
                h('span', { class: 'model-card__level-label' }, 'Nível'),
                h(
                  'span',
                  { class: 'level-bar', 'aria-hidden': 'true' },
                  ...[1, 2, 3, 4, 5].map((step) =>
                    h('span', { class: 'level-bar__segment', dataset: { on: String(step <= candidate.level) } })
                  )
                ),
                h('span', { class: 'sr-only' }, `nível ${candidate.level} de 5`)
              ),
              h('span', { class: 'model-card__check', 'aria-hidden': 'true' }, icon('check', { size: 12 }))
            )
            statsWindow.attach(card, () => setChildren(statsCard, ...statsContent(vendor, candidate)))
            return card
          })
        )
      : null
    if (models) wireRadioGroup(models)

    setChildren(
      element,
      h('p', { class: 'model-picker__label' }, '1. A empresa'),
      vendors,
      vendor ? h('p', { class: 'model-picker__label' }, `2. O modelo da ${vendor.name}`) : null,
      vendor ? h('p', { class: 'helper' }, vendor.note) : null,
      vendor ? h('p', { class: 'helper model-picker__hint' }, 'Passe o mouse num modelo para ver custo e números.') : null,
      models,
      // What each card's description points at: present for the accessibility
      // tree, hidden from the page.
      h('div', { hidden: true }, ...descriptions)
    )

    if (openKey) {
      const again = element.querySelector(`[data-focus-key="${CSS.escape(openKey)}"]`)
      if (again instanceof HTMLElement) statsWindow.show(again)
      else statsWindow.hide()
    }

    if (focusKey === null) return
    for (const candidate of element.querySelectorAll('[data-focus-key]')) {
      if (candidate instanceof HTMLElement && candidate.dataset.focusKey === focusKey) {
        candidate.focus({ preventScroll: true })
        return
      }
    }
  }

  render()
  const unsubscribe = builderStore.select((state) => state.agent.model, render)
  return {
    element,
    destroy: () => {
      unsubscribe()
      statsWindow.hide()
      statsCard.remove()
    },
  }
}
