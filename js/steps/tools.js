// @ts-check
/**
 * Ferramentas, the mission of the same name (SPEC 29, 30).
 *
 * Two jobs, kept apart on purpose. Choosing what the agent carries is a
 * catalogue of compact cards, each one naming the products people know it as
 * (GitHub, Slack, Gmail…), opening on the tools agents use most and searchable
 * by any of those names. Configuring what it carries is a second section that
 * lists only the equipped tools, each with its purpose, how freely it may be
 * used and its usage notes. Mixing the two made every switched-on card grow into
 * a form in the middle of the catalogue, and the catalogue stopped being one.
 *
 * Above the catalogue, the loadout: the tools equipped right now, one chip each,
 * each a shortcut to its configuration.
 */

import { h, on, setChildren } from '../lib/dom.js'
import { icon } from '../icons.js'
import {
  TOOLS,
  TOOL_CATEGORIES,
  TOOL_PERMISSIONS,
  getToolCategory,
  getToolDefinition,
  getToolPermission,
  FEATURED_TOOL_IDS,
} from '../data/tools.js'
import { LIMITS } from '../agent/validate.js'
import {
  addCustomTool,
  builderStore,
  removeCustomTool,
  setToolPermission,
  toggleTool,
  updateTool,
} from '../stores/builder-store.js'
import { wireRadioGroup } from '../ui/option-card.js'
import { customToolDialog } from '../ui/custom-tool-dialog.js'
import { showToast } from '../ui/toast.js'
import { emptyState, reactiveBlock, section } from './step-shell.js'

/**
 * Matches a tool against the search box: name, description, the products it
 * stands for and the category label, so "slack" finds the team chat and
 * "buscar" finds Web Search even though neither word is in the name.
 *
 * @param {import('../agent/types.js').AgentTool} tool
 * @param {import('../data/tools.js').ToolDefinition | undefined} definition
 * @param {string} query Already lowercased and trimmed.
 * @returns {boolean}
 */
function matches(tool, definition, query) {
  if (!query) return true
  const category = definition ? getToolCategory(definition.category)?.label : 'Personalizadas'
  return [
    tool.name,
    definition?.description ?? tool.description ?? '',
    ...(definition?.examples ?? []),
    category ?? '',
  ]
    .join(' ')
    .toLowerCase()
    .includes(query)
}

/**
 * @param {import('../agent/types.js').AgentTool} tool
 * @returns {string}
 */
const configId = (tool) => `tool-config-${tool.id}`

/**
 * One card of the catalogue: the tool, the products it stands for, and whether
 * it is equipped. The whole card is the switch.
 *
 * @param {import('../agent/types.js').AgentTool} tool
 * @param {import('../data/tools.js').ToolDefinition | undefined} definition
 * @returns {HTMLElement}
 */
function toolTile(tool, definition) {
  const examples = definition?.examples ?? []

  return h(
    'div',
    { class: tool.custom ? 'tool-tile-wrap tool-tile-wrap--custom' : 'tool-tile-wrap' },
    h(
      'button',
      {
        type: 'button',
        class: 'tool-tile',
        role: 'checkbox',
        'aria-checked': String(tool.enabled),
        dataset: { focusKey: `tool-${tool.id}` },
        onclick: () => toggleTool(tool.id),
      },
      h('span', { class: 'tool-tile__icon', 'aria-hidden': 'true' }, icon(/** @type {any} */ (definition?.icon ?? 'plug'), { size: 20 })),
      h(
        'span',
        { class: 'tool-tile__text' },
        h('span', { class: 'tool-tile__name' }, tool.name),
        h(
          'span',
          { class: 'tool-tile__description' },
          definition?.description ?? tool.description ?? 'Ferramenta declarada por você.'
        ),
        examples.length > 0 ? h('span', { class: 'tool-tile__examples' }, examples.join(' · ')) : null
      ),
      h(
        'span',
        { class: 'tool-tile__state', 'aria-hidden': 'true' },
        icon(tool.enabled ? 'check' : 'plus', { size: 14 })
      )
    ),
    // Only a custom tool can be deleted: a catalogue tool is simply switched
    // off, and offering to remove it would suggest the catalogue shrinks.
    tool.custom
      ? h(
          'button',
          {
            type: 'button',
            class: 'tool-tile__remove',
            'aria-label': `Remover ferramenta: ${tool.name}`,
            title: 'Remover',
            onclick: () => removeCustomTool(tool.id),
          },
          icon('trash-2', { size: 14 })
        )
      : null
  )
}

/**
 * How much rope the tool gets, as one compact segmented control: three radios
 * side by side, each an icon and a word, with the longer explanation in the
 * tooltip and in the line under the control.
 *
 * @param {import('../agent/types.js').AgentTool} tool
 * @returns {HTMLElement}
 */
function permissionPicker(tool) {
  const current = getToolPermission(tool.permission ?? getToolDefinition(tool.id)?.defaultPermission)

  const group = h(
    'div',
    { class: 'segmented', 'aria-label': `Permissão de ${tool.name}` },
    ...TOOL_PERMISSIONS.map((permission) =>
      h(
        'button',
        {
          type: 'button',
          class: 'segmented__option',
          role: 'radio',
          'aria-checked': String(permission.id === current.id),
          title: permission.description,
          dataset: { focusKey: `toolperm-${tool.id}-${permission.id}` },
          onclick: () => setToolPermission(tool.id, permission.id),
        },
        icon(/** @type {any} */ (permission.icon), { size: 14 }),
        permission.label
      )
    )
  )
  wireRadioGroup(group)

  return h(
    'div',
    { class: 'tool-row__permission' },
    group,
    h('p', { class: 'helper' }, current.description)
  )
}

/**
 * The configuration of one equipped tool (SPEC 30).
 * @param {import('../agent/types.js').AgentTool} tool
 * @param {import('../data/tools.js').ToolDefinition | undefined} definition
 * @returns {HTMLElement}
 */
function toolRow(tool, definition) {
  const purposeId = `tool-purpose-${tool.id}`
  const activeRules = tool.rules ?? []
  const suggested = definition?.suggestedRules ?? []

  const purpose = h('input', {
    type: 'text',
    id: purposeId,
    class: 'input',
    value: tool.purpose ?? '',
    placeholder: definition?.defaultPurpose ?? 'Para que o agente usa esta ferramenta.',
    maxlength: String(LIMITS.toolPurposeMax),
    dataset: { focusKey: `toolpurpose-${tool.id}` },
    oninput: (/** @type {Event} */ event) => {
      updateTool(tool.id, { purpose: /** @type {HTMLInputElement} */ (event.target).value })
    },
  })

  return h(
    'div',
    { class: 'tool-cell', id: configId(tool), tabindex: '-1' },
    h(
      'div',
      { class: 'tool-row__head' },
      h('span', { class: 'tool-tile__icon', 'aria-hidden': 'true' }, icon(/** @type {any} */ (definition?.icon ?? 'plug'), { size: 18 })),
      h('span', { class: 'tool-row__name' }, tool.name),
      h(
        'button',
        {
          type: 'button',
          class: 'link-button tool-row__unequip',
          'aria-label': `Desequipar ${tool.name}`,
          onclick: () => toggleTool(tool.id),
        },
        'Desequipar'
      )
    ),
    h(
      'div',
      { class: 'tool-row__fields' },
      h(
        'div',
        { class: 'tool-row__field' },
        h('label', { class: 'field-label', htmlFor: purposeId }, 'Para que ele usa'),
        purpose
      ),
      h('div', { class: 'tool-row__field' }, h('span', { class: 'field-label' }, 'Liberdade'), permissionPicker(tool))
    ),
    suggested.length > 0
      ? h(
          'div',
          { class: 'tool-config__rules' },
          h('span', { class: 'helper' }, 'Cuidados ao usar:'),
          h(
            'div',
            { class: 'chip-row' },
            ...suggested.map((rule) => {
              const selected = activeRules.includes(rule)
              return h(
                'button',
                {
                  type: 'button',
                  class: 'chip',
                  role: 'checkbox',
                  'aria-checked': String(selected),
                  dataset: { focusKey: `toolrule-${tool.id}-${rule}` },
                  onclick: () => {
                    const next = selected ? activeRules.filter((entry) => entry !== rule) : [...activeRules, rule]
                    updateTool(tool.id, { rules: next })
                  },
                },
                selected ? h('span', { class: 'chip__check', 'aria-hidden': 'true' }, icon('check', { size: 13 })) : null,
                h('span', null, rule)
              )
            })
          )
        )
      : null
  )
}

/** @returns {import('./step-shell.js').TopicView} */
export function toolsTopic() {
  const count = h('span')

  /* ------------------------------- filters ------------------------------ */

  // Local to the mission, not builder state: a filter is how someone is looking
  // at the catalogue right now, not something the exported agent should carry.
  let query = ''
  // Opens on the tools agents use most (data/tools.js); the full catalogue is
  // one click away.
  let category = 'featured'
  let onlyEnabled = false

  const search = h('input', {
    type: 'search',
    class: 'input tool-filters__search',
    placeholder: 'Buscar por ferramenta ou produto (GitHub, Slack, Gmail…)',
    'aria-label': 'Buscar ferramenta',
    autocomplete: 'off',
  })

  const categoryRow = h('div', { class: 'tool-filters__categories', role: 'group', 'aria-label': 'Categorias' })
  const enabledToggle = h(
    'button',
    {
      type: 'button',
      class: 'chip',
      'aria-pressed': 'false',
      onclick: () => {
        onlyEnabled = !onlyEnabled
        enabledToggle.setAttribute('aria-pressed', String(onlyEnabled))
        refresh()
      },
    },
    icon('filter', { size: 13 }),
    h('span', null, 'Só as ativas')
  )

  const filters = h(
    'div',
    { class: 'tool-filters' },
    h('div', { class: 'tool-filters__row' }, search, enabledToggle),
    categoryRow
  )

  const renderCategories = () => {
    /** @type {Array<{ id: string, label: string }>} */
    const options = [{ id: 'featured', label: 'Principais' }, { id: 'all', label: 'Todas' }, ...TOOL_CATEGORIES]
    setChildren(
      categoryRow,
      ...options.map((option) =>
        h(
          'button',
          {
            type: 'button',
            class: 'chip',
            'aria-pressed': String(option.id === category),
            onclick: () => {
              category = option.id
              renderCategories()
              refresh()
            },
          },
          h('span', null, option.label)
        )
      )
    )
  }

  /* ------------------------------- loadout ------------------------------ */

  /**
   * The tools equipped right now, as chips. Each one jumps to its row in the
   * configuration section.
   * @param {HTMLElement} container
   */
  const renderLoadout = (container) => {
    const equipped = builderStore.getState().agent.tools.filter((tool) => tool.enabled)
    setChildren(
      container,
      h('span', { class: 'loadout__label' }, icon('package', { size: 14 }), `Equipadas (${equipped.length})`),
      equipped.length === 0
        ? h('span', { class: 'loadout__empty' }, 'Nenhuma ainda. Escolha abaixo o que ele leva.')
        : h(
            'ul',
            { class: 'loadout__list' },
            ...equipped.map((tool) =>
              h(
                'li',
                null,
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'loadout__chip',
                    title: `Configurar ${tool.name}`,
                    onclick: () => {
                      const row = document.getElementById(configId(tool))
                      row?.scrollIntoView({ block: 'center', behavior: 'smooth' })
                      row?.focus({ preventScroll: true })
                    },
                  },
                  icon(/** @type {any} */ (getToolDefinition(tool.id)?.icon ?? 'plug'), { size: 14 }),
                  tool.name
                )
              )
            )
          )
    )
  }

  /* -------------------------------- grid -------------------------------- */

  /**
   * @param {HTMLElement} container
   * @returns {void}
   */
  const renderGrid = (container) => {
    const tools = builderStore.getState().agent.tools
    const enabled = tools.filter((tool) => tool.enabled).length
    const needle = query.trim().toLowerCase()

    setChildren(count, h('span', { class: 'count-badge' }, `${enabled} de ${tools.length} ativas`))

    const visible = tools.filter((tool) => {
      const definition = getToolDefinition(tool.id)
      if (onlyEnabled && !tool.enabled) return false
      // A search looks through everything; "Principais" is where to start
      // browsing, not a wall around the rest. Custom tools are always shown
      // there: whoever added one meant to use it.
      if (category === 'featured' && !needle) {
        if (!tool.custom && !FEATURED_TOOL_IDS.includes(tool.id)) return false
      } else if (category !== 'all' && category !== 'featured') {
        const own = tool.custom ? 'custom' : definition?.category
        if (own !== category) return false
      }
      return matches(tool, definition, needle)
    })

    const addButton = h(
      'button',
      {
        type: 'button',
        class: 'tool-add',
        onclick: async () => {
          const input = await customToolDialog()
          if (!input) return
          const id = addCustomTool(input)
          if (id) showToast({ message: `${input.name} adicionada.`, variant: 'success' })
        },
      },
      h('span', { class: 'tool-add__icon' }, icon('plus', { size: 18 })),
      h(
        'span',
        { class: 'tool-add__text' },
        h('span', { class: 'tool-add__label' }, 'Adicionar ferramenta'),
        h('span', { class: 'tool-add__description' }, 'Um servidor MCP ou uma integração interna que não está no catálogo.')
      )
    )

    if (visible.length === 0) {
      setChildren(
        container,
        emptyState({
          iconName: 'search',
          title: 'Nenhuma ferramenta encontrada',
          description: 'Ajuste a busca ou escolha outra categoria.',
          actionLabel: 'Limpar filtros',
          onAction: () => {
            query = ''
            category = 'all'
            onlyEnabled = false
            search.value = ''
            enabledToggle.setAttribute('aria-pressed', 'false')
            renderCategories()
            refresh()
          },
        }),
        addButton
      )
      return
    }

    // Grouped by category, so the grid reads as a shelf rather than a pile.
    // Custom tools get a group of their own, at the end, where they belong.
    /** @type {Array<{ id: string, label: string, description: string, tools: import('../agent/types.js').AgentTool[] }>} */
    const groups = []
    for (const definition of TOOL_CATEGORIES) {
      const own = visible.filter((tool) => !tool.custom && getToolDefinition(tool.id)?.category === definition.id)
      if (own.length > 0) {
        groups.push({ id: definition.id, label: definition.label, description: definition.description, tools: own })
      }
    }
    const custom = visible.filter((tool) => tool.custom)
    if (custom.length > 0) {
      groups.push({ id: 'custom', label: 'Suas ferramentas', description: 'Declaradas por você, fora do catálogo.', tools: custom })
    }

    setChildren(
      container,
      ...groups.map((group) =>
        h(
          'div',
          { class: 'tool-group' },
          h(
            'div',
            { class: 'tool-group__header' },
            h('h3', { class: 'tool-group__title' }, group.label),
            h('p', { class: 'tool-group__description helper' }, group.description)
          ),
          h(
            'div',
            { class: 'tool-grid', role: 'group', 'aria-label': group.label },
            ...group.tools.map((tool) => toolTile(tool, getToolDefinition(tool.id)))
          )
        )
      ),
      addButton
    )
  }

  /* ---------------------------- configuration --------------------------- */

  /** @param {HTMLElement} container */
  const renderConfig = (container) => {
    const equipped = builderStore.getState().agent.tools.filter((tool) => tool.enabled)
    if (equipped.length === 0) {
      setChildren(
        container,
        emptyState({
          iconName: 'wrench',
          title: 'Nada para configurar ainda',
          description: 'Equipe uma ferramenta no catálogo acima e ela aparece aqui.',
        })
      )
      return
    }
    setChildren(
      container,
      h('div', { class: 'tool-rows' }, ...equipped.map((tool) => toolRow(tool, getToolDefinition(tool.id))))
    )
  }

  // Permission and the tool list itself belong in the key: without them,
  // switching a permission or adding a custom tool would change state that
  // nothing re-renders. Purpose is deliberately absent, so typing in it does
  // not rebuild the input under the caret.
  /** @param {import('../stores/builder-store.js').BuilderState} state */
  const toolsKey = (state) =>
    state.agent.tools
      .map((tool) => `${tool.id}:${tool.enabled ? '1' : '0'}:${tool.permission ?? ''}:${(tool.rules ?? []).length}`)
      .join('|')

  const loadout = reactiveBlock(toolsKey, renderLoadout)
  loadout.element.classList.add('loadout')
  const grid = reactiveBlock(toolsKey, renderGrid)
  const config = reactiveBlock(toolsKey, renderConfig)

  const refresh = () => renderGrid(grid.element)

  on(search, 'input', () => {
    query = search.value
    refresh()
  })

  renderCategories()

  const sections = [
    section(
      {
        title: 'Ferramentas',
        emoji: '🧰',
        description: `O que ele pode usar. São ${TOOLS.length} no catálogo, com os produtos que cada uma cobre, e você pode acrescentar as suas. O Agent Studio não conecta integrações reais: isto declara o que ele espera ter.`,
        aside: count,
      },
      loadout.element,
      filters,
      grid.element
    ),
    section(
      {
        title: 'Configuração',
        emoji: '🎛️',
        description: 'Para cada ferramenta equipada: para que ele usa, com quanta liberdade e com que cuidados.',
      },
      config.element
    ),
  ]

  return {
    sections,
    destroy: () => {
      loadout.destroy()
      grid.destroy()
      config.destroy()
    },
  }
}
