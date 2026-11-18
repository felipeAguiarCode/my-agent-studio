// @ts-check
/**
 * An editable list of short texts: the agent's deliverables, workflow steps,
 * example phrases and success metrics.
 *
 * Each entry is a line with a remove button; the workflow, where order is the
 * point, numbers its lines and can move them up and down. New entries come from
 * one input under the list, added with Enter or the button.
 *
 * The input is built once and never re-rendered, so typing is never
 * interrupted; only the list is rebuilt when the store changes, and the button
 * that had focus is found again by its `data-focus-key` (SPEC 65).
 */

import { h, on, setChildren } from '../lib/dom.js'
import { icon } from '../icons.js'
import { LIMITS } from '../agent/validate.js'
import { addListItem, builderStore, moveListItem, removeListItem } from '../stores/builder-store.js'
import { showToast } from '../ui/toast.js'

/**
 * @param {Object} config
 * @param {import('../agent/types.js').ListField} config.field
 * @param {string} config.label What one entry is, for the input and the buttons ("Entregável").
 * @param {string} config.listLabel What the whole list is called ("Entregáveis").
 * @param {string} config.inputLabel The new-entry field's name ("Novo entregável",
 *   "Nova frase"), given whole because Portuguese agrees it with the noun.
 * @param {string} config.placeholder
 * @param {boolean} [config.ordered] Numbered and reorderable.
 * @param {import('../icons.js').IconName} [config.iconName] For unordered entries.
 * @param {ReadonlyArray<string>} [config.suggestions] Offered as one-click adds.
 * @returns {{ element: HTMLElement, destroy: () => void }}
 */
export function textList({
  field,
  label,
  listLabel,
  inputLabel,
  placeholder,
  ordered = false,
  iconName = 'check',
  suggestions = [],
}) {
  const list = h(ordered ? 'ol' : 'ul', { class: 'text-list', 'aria-label': listLabel })
  const offers = h('div', { class: 'suggestion-row' })

  const input = h('input', {
    type: 'text',
    class: 'input',
    placeholder,
    maxlength: String(LIMITS.listItemMax),
    'aria-label': inputLabel,
  })

  /** @param {string} value */
  const add = (value) => {
    if (addListItem(field, value)) return true
    const current = builderStore.getState().agent[field] ?? []
    if (current.length >= LIMITS.maxListItems) {
      showToast({ message: `No máximo ${LIMITS.maxListItems} itens. Remova um para incluir outro.`, variant: 'info' })
    }
    return false
  }

  const submit = () => {
    if (!add(input.value)) return
    input.value = ''
    input.focus()
  }

  on(input, 'keydown', (event) => {
    if (/** @type {KeyboardEvent} */ (event).key !== 'Enter') return
    event.preventDefault()
    submit()
  })

  const render = () => {
    const active = document.activeElement
    const focusKey =
      active instanceof HTMLElement && list.contains(active) ? (active.dataset.focusKey ?? null) : null

    const entries = builderStore.getState().agent[field] ?? []

    setChildren(
      list,
      ...entries.map((entry, index) =>
        h(
          'li',
          { class: 'text-list__item' },
          ordered
            ? h('span', { class: 'text-list__number', 'aria-hidden': 'true' }, String(index + 1))
            : h('span', { class: 'text-list__icon', 'aria-hidden': 'true' }, icon(iconName, { size: 14 })),
          h('span', { class: 'text-list__text' }, entry),
          ordered
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'icon-btn',
                  'aria-label': `Subir ${label.toLowerCase()} ${index + 1}`,
                  title: 'Subir',
                  disabled: index === 0,
                  dataset: { focusKey: `up-${index}` },
                  onclick: () => moveListItem(field, index, -1),
                },
                icon('chevron-up', { size: 14 })
              )
            : null,
          ordered
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'icon-btn',
                  'aria-label': `Descer ${label.toLowerCase()} ${index + 1}`,
                  title: 'Descer',
                  disabled: index === entries.length - 1,
                  dataset: { focusKey: `down-${index}` },
                  onclick: () => moveListItem(field, index, 1),
                },
                icon('chevron-down', { size: 14 })
              )
            : null,
          h(
            'button',
            {
              type: 'button',
              class: 'rule__delete',
              'aria-label': `Remover ${label.toLowerCase()}: ${entry}`,
              dataset: { focusKey: `remove-${index}` },
              onclick: () => {
                removeListItem(field, index)
                input.focus()
              },
            },
            icon('x', { size: 15 })
          )
        )
      )
    )

    const available = suggestions.filter((suggestion) => !entries.includes(suggestion))
    setChildren(
      offers,
      ...available.map((suggestion) =>
        h(
          'button',
          { type: 'button', class: 'suggestion', onclick: () => add(suggestion) },
          icon('plus', { size: 14 }),
          suggestion
        )
      )
    )

    if (focusKey === null) return
    const target = [...list.querySelectorAll('[data-focus-key]')].find(
      (candidate) => candidate instanceof HTMLElement && candidate.dataset.focusKey === focusKey
    )
    if (target instanceof HTMLElement && !(target instanceof HTMLButtonElement && target.disabled)) {
      target.focus({ preventScroll: true })
    } else {
      input.focus({ preventScroll: true })
    }
  }

  render()
  const destroy = builderStore.select((state) => (state.agent[field] ?? []).join('\n'), render)

  const element = h(
    'div',
    { class: 'text-list-editor' },
    list,
    h(
      'div',
      { class: 'add-row' },
      input,
      h(
        'button',
        { type: 'button', class: 'btn btn-secondary', onclick: submit },
        icon('plus', { size: 15 }),
        'Adicionar'
      )
    ),
    suggestions.length > 0 ? offers : null
  )

  return { element, destroy }
}
