// @ts-check
/**
 * The agent's step-by-step flow, edited as nodes.
 *
 * A minimal node editor in the spirit of n8n: blocks stacked on a dotted canvas,
 * joined by a line, with a "+" on every joint that opens a picker of block
 * types (data/flow-blocks.js). A node shows its kind and its title; its own
 * buttons edit it in place, move it up or down, or take it out. Editing a
 * trigger offers the usual ways to start; editing a tool block offers the tools
 * the agent has equipped.
 *
 * The flow is a single column on purpose. Branches would need a canvas, wires
 * and a mouse; a column is complete with a keyboard, reads top to bottom in the
 * exported AGENT.md exactly as it looks here, and a condition can still say in
 * words where the path goes.
 *
 * Rebuilt only when the structure changes (blocks added, removed, moved, their
 * kind or tool), not while a title is being typed, so the caret is never lost.
 */

import { h, on, setChildren } from '../lib/dom.js'
import { icon } from '../icons.js'
import { LIMITS } from '../agent/validate.js'
import { FLOW_BLOCKS, getFlowBlock } from '../data/flow-blocks.js'
import { getToolDefinition } from '../data/tools.js'
import {
  addFlowNode,
  builderStore,
  moveFlowNode,
  removeFlowNode,
  updateFlowNode,
} from '../stores/builder-store.js'
import { showToast } from '../ui/toast.js'

let pickerCounter = 0

/** @returns {{ element: HTMLElement, destroy: () => void }} */
export function flowEditor() {
  /** The block being edited, if any. Local: it is how the editor is being used. */
  /** @type {string | null} */
  let editing = null
  /** The joint whose picker is open: the index a new block would take. */
  /** @type {number | null} */
  let picking = null

  const element = h('div', { class: 'flow' })

  /** @returns {import('../agent/types.js').FlowNode[]} */
  const flow = () => builderStore.getState().agent.workflow ?? []

  /**
   * @param {import('../agent/types.js').FlowNodeType} type
   * @param {number} index
   */
  const add = (type, index) => {
    const tools = builderStore.getState().agent.tools.filter((tool) => tool.enabled)
    const fields =
      type === 'tool' && tools[0] ? { toolId: tools[0].id, title: `Usar ${tools[0].name}` } : {}
    const id = addFlowNode(type, index, fields)
    if (!id) {
      showToast({ message: `No máximo ${LIMITS.maxFlowNodes} blocos.`, variant: 'info' })
      return
    }
    picking = null
    editing = id
    render()
    const input = element.querySelector(`[data-focus-key="title-${id}"]`)
    if (input instanceof HTMLElement) input.focus()
  }

  /**
   * The "+" on a joint, and its picker of block types when open.
   * @param {number} index
   * @param {boolean} [first] The very first joint of an empty flow.
   * @returns {HTMLElement}
   */
  const joint = (index, first = false) => {
    const open = picking === index
    const pickerId = `flow-picker-${(pickerCounter += 1)}`

    return h(
      'div',
      { class: first ? 'flow__joint flow__joint--start' : 'flow__joint' },
      h(
        'button',
        {
          type: 'button',
          class: first ? 'flow__add flow__add--start' : 'flow__add',
          'aria-expanded': String(open),
          'aria-controls': pickerId,
          'aria-label': first ? 'Adicionar o primeiro bloco' : `Adicionar bloco na posição ${index + 1}`,
          title: 'Adicionar bloco',
          dataset: { focusKey: `add-${index}` },
          onclick: () => {
            picking = open ? null : index
            render()
          },
        },
        icon('plus', { size: first ? 16 : 14 }),
        first ? 'Adicionar bloco' : null
      ),
      open
        ? h(
            'div',
            { class: 'flow-picker', id: pickerId, role: 'group', 'aria-label': 'Escolha um bloco' },
            ...FLOW_BLOCKS.map((block) =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'flow-picker__item',
                  dataset: { type: block.type, focusKey: `pick-${index}-${block.type}` },
                  onclick: () => add(block.type, index),
                },
                h('span', { class: 'flow-node__icon', 'aria-hidden': 'true' }, icon(block.icon, { size: 15 })),
                h(
                  'span',
                  { class: 'flow-picker__text' },
                  h('span', { class: 'flow-picker__label' }, block.label),
                  h('span', { class: 'flow-picker__description' }, block.description)
                )
              )
            )
          )
        : null
    )
  }

  /**
   * The in-place editor of one block.
   * @param {import('../agent/types.js').FlowNode} node
   * @returns {HTMLElement}
   */
  const nodeEditor = (node) => {
    const block = getFlowBlock(node.type)
    const titleId = `flow-title-${node.id}`
    const detailId = `flow-detail-${node.id}`

    const title = h('input', {
      type: 'text',
      class: 'input',
      id: titleId,
      value: node.title,
      maxlength: String(LIMITS.flowTitleMax),
      dataset: { focusKey: `title-${node.id}` },
      oninput: (/** @type {Event} */ event) =>
        updateFlowNode(node.id, { title: /** @type {HTMLInputElement} */ (event.target).value }),
    })

    const detail = h('textarea', {
      class: 'input',
      id: detailId,
      rows: 2,
      maxlength: String(LIMITS.flowDetailMax),
      placeholder: 'Opcional. Como, com que cuidado, o que vem antes.',
      dataset: { focusKey: `detail-${node.id}` },
      oninput: (/** @type {Event} */ event) =>
        updateFlowNode(node.id, { detail: /** @type {HTMLTextAreaElement} */ (event.target).value }),
    })
    detail.value = node.detail ?? ''

    const equipped = builderStore.getState().agent.tools.filter((tool) => tool.enabled)

    const choices =
      node.type === 'trigger'
        ? h(
            'div',
            { class: 'chip-row', role: 'group', 'aria-label': 'Jeitos de começar' },
            ...(block.presets ?? []).map((preset) =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'chip',
                  'aria-pressed': String(node.title === preset),
                  onclick: () => {
                    title.value = preset
                    updateFlowNode(node.id, { title: preset })
                    render()
                  },
                },
                preset
              )
            )
          )
        : node.type === 'tool'
          ? equipped.length === 0
            ? h('p', { class: 'helper' }, 'Nenhuma ferramenta equipada ainda. Equipe uma na missão Ferramentas.')
            : h(
                'div',
                { class: 'chip-row', role: 'group', 'aria-label': 'Qual ferramenta' },
                ...equipped.map((tool) =>
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'chip',
                      'aria-pressed': String(node.toolId === tool.id),
                      onclick: () => {
                        const renamed = !node.title.trim() || node.title.startsWith('Usar ')
                        updateFlowNode(node.id, {
                          toolId: tool.id,
                          ...(renamed ? { title: `Usar ${tool.name}` } : {}),
                        })
                      },
                    },
                    icon(/** @type {any} */ (getToolDefinition(tool.id)?.icon ?? 'plug'), { size: 13 }),
                    tool.name
                  )
                )
              )
          : null

    on(title, 'keydown', (event) => {
      if (/** @type {KeyboardEvent} */ (event).key !== 'Enter') return
      event.preventDefault()
      editing = null
      render()
    })

    return h(
      'div',
      { class: 'flow-node__editor' },
      choices,
      h('label', { class: 'field-label', htmlFor: titleId }, 'Título'),
      title,
      h('label', { class: 'field-label', htmlFor: detailId }, 'Detalhe'),
      detail,
      h(
        'div',
        { class: 'flow-node__editor-actions' },
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn-primary btn-sm',
            onclick: () => {
              editing = null
              render()
            },
          },
          'Pronto'
        )
      )
    )
  }

  /**
   * @param {import('../agent/types.js').FlowNode} node
   * @param {number} index
   * @param {number} total
   * @returns {HTMLElement}
   */
  const nodeCard = (node, index, total) => {
    const block = getFlowBlock(node.type)
    const open = editing === node.id
    const tool =
      node.type === 'tool'
        ? builderStore.getState().agent.tools.find((candidate) => candidate.id === node.toolId)
        : undefined

    /**
     * @param {string} label
     * @param {import('../icons.js').IconName} iconName
     * @param {() => void} onClick
     * @param {string} key
     * @param {boolean} [disabled]
     */
    const action = (label, iconName, onClick, key, disabled = false) =>
      h(
        'button',
        {
          type: 'button',
          class: 'icon-btn',
          'aria-label': `${label}: ${node.title}`,
          title: label,
          disabled,
          dataset: { focusKey: `${key}-${node.id}` },
          onclick: onClick,
        },
        icon(iconName, { size: 14 })
      )

    return h(
      'div',
      { class: 'flow-node', dataset: { type: node.type, open: String(open) } },
      h(
        'div',
        { class: 'flow-node__head' },
        h('span', { class: 'flow-node__icon', 'aria-hidden': 'true' }, icon(block.icon, { size: 16 })),
        h(
          'span',
          { class: 'flow-node__text' },
          h(
            'span',
            { class: 'flow-node__kind' },
            block.label,
            tool ? h('span', { class: 'flow-node__tool' }, ` · ${tool.name}`) : null
          ),
          h('span', { class: 'flow-node__title' }, node.title || 'Sem título'),
          !open && node.detail?.trim() ? h('span', { class: 'flow-node__detail' }, node.detail.trim()) : null
        ),
        h(
          'span',
          { class: 'flow-node__actions' },
          action(open ? 'Fechar edição' : 'Editar', open ? 'check' : 'pencil', () => {
            editing = open ? null : node.id
            render()
          }, 'edit'),
          action('Subir', 'chevron-up', () => moveFlowNode(node.id, -1), 'up', index === 0),
          action('Descer', 'chevron-down', () => moveFlowNode(node.id, 1), 'down', index === total - 1),
          action('Remover', 'trash-2', () => {
            if (editing === node.id) editing = null
            removeFlowNode(node.id)
          }, 'remove')
        )
      ),
      open ? nodeEditor(node) : null
    )
  }

  function render() {
    const active = document.activeElement
    const focusKey =
      active instanceof HTMLElement && element.contains(active) ? (active.dataset.focusKey ?? null) : null

    const nodes = flow()
    if (editing && !nodes.some((node) => node.id === editing)) editing = null

    if (nodes.length === 0) {
      setChildren(
        element,
        h(
          'div',
          { class: 'flow__empty' },
          h('p', { class: 'flow__empty-title' }, 'Nenhum bloco ainda'),
          h('p', { class: 'helper' }, 'Comece pelo gatilho, o que faz ele começar, e siga bloco a bloco.')
        ),
        joint(0, true)
      )
    } else {
      setChildren(
        element,
        h(
          'ol',
          { class: 'flow__list', 'aria-label': 'Workflow Process' },
          ...nodes.map((node, index) =>
            h('li', { class: 'flow__item' }, joint(index), nodeCard(node, index, nodes.length))
          ),
          h('li', { class: 'flow__item flow__item--end' }, joint(nodes.length))
        )
      )
    }

    if (focusKey === null) return
    const target = [...element.querySelectorAll('[data-focus-key]')].find(
      (candidate) => candidate instanceof HTMLElement && candidate.dataset.focusKey === focusKey
    )
    if (target instanceof HTMLElement && !(target instanceof HTMLButtonElement && target.disabled)) {
      target.focus({ preventScroll: true })
    }
  }

  render()

  // Structure only: ids, kinds, tools and order. Titles and details are typed
  // into inputs that already show them, and rebuilding would steal the caret.
  const destroy = builderStore.select(
    (state) => (state.agent.workflow ?? []).map((node) => `${node.id}:${node.type}:${node.toolId ?? ''}`).join('|'),
    render
  )

  // Escape closes an open picker, and gives the focus back to its "+".
  on(element, 'keydown', (event) => {
    if (/** @type {KeyboardEvent} */ (event).key !== 'Escape' || picking === null) return
    const index = picking
    picking = null
    render()
    const plus = element.querySelector(`[data-focus-key="add-${index}"]`)
    if (plus instanceof HTMLElement) plus.focus()
  })

  return { element, destroy }
}
