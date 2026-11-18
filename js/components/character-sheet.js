// @ts-check
/**
 * The character sheet: the agent as a game character, beside every mission.
 *
 * It replaces the Markdown preview column. The document is one quick action
 * away, live, in a dialog (ui/markdown-dialog.js); what sits on the sheet is
 * the character itself: its face, which is the agent's emoji (data/emojis.js),
 * the same one its cards show and its AGENT.md carries, with a dice that rolls a
 * new one; three quick actions beside it; what the agent says about itself; and
 * a summary of everything it is made of, each line a way back to the mission
 * that holds it.
 *
 * Everything on the sheet is read off the agent. The only things it writes are
 * the emoji, through the dice, and a new agent, through the import.
 */

import { h, setChildren } from '../lib/dom.js'
import { icon } from '../icons.js'
import { builderStore, setStep, updateAgentFields } from '../stores/builder-store.js'
import { emojiOrDefault, randomEmoji } from '../data/emojis.js'
import { getTopic } from '../data/journey.js'
import { getVendor } from '../data/llm-vendors.js'
import { TONES } from '../data/tones.js'
import { TOOLS, getToolPermission } from '../data/tools.js'
import { MEMORY_TYPES } from '../data/memory.js'
import { greeting } from '../agent/journey.js'
import { downloadAgentJson } from '../agent/export.js'
import { pickAgentFile } from '../ui/import-agent.js'
import { openMarkdownDialog } from '../ui/markdown-dialog.js'
import { showToast } from '../ui/toast.js'
import { floatingCard } from '../ui/floating.js'
import { vendorBadge } from './model-picker.js'

/** How many tool icons the summary line shows before it says "+N". */
const SLOTS = 5

/**
 * @param {string} value
 * @param {number} max
 * @returns {string}
 */
const clip = (value, max) => (value.length > max ? `${value.slice(0, max).trimEnd()}…` : value)

/**
 * The model, with its company's logo small on its left; the company's name
 * stays in the text for whoever does not see the logo.
 * @param {import('../agent/types.js').AgentModel | null | undefined} model
 * @returns {string | HTMLElement}
 */
function modelValue(model) {
  const vendor = getVendor(model?.vendor)
  if (!model || !vendor) return 'Ainda não escolhido'
  return h(
    'span',
    { class: 'summary__model' },
    vendorBadge(vendor, 20),
    h('span', {}, model.name, h('span', { class: 'sr-only' }, ` (${vendor.name})`))
  )
}

/**
 * @param {Object} config
 * @param {string} config.label The accessible name, and the tooltip.
 * @param {import('../icons.js').IconName} config.iconName
 * @param {(event: MouseEvent) => void} config.onClick
 * @param {Node | null} [config.extra]
 * @returns {HTMLButtonElement}
 */
function quickAction({ label, iconName, onClick, extra = null }) {
  return h(
    'button',
    { type: 'button', class: 'quick-action', 'aria-label': label, title: label, onclick: onClick },
    icon(iconName, { size: 18 }),
    extra
  )
}

/** @returns {{ element: HTMLElement, destroy: () => void }} */
export function characterSheet() {
  /* ------------------------------ the stage ------------------------------ */

  // The face itself, announced as an image so "🦊" is read as part of the sheet.
  const face = h('span', { class: 'sheet__emoji', role: 'img' })

  /*
   * The dice rolls a new face. A different one every time (randomEmoji never
   * returns the current one), so a click always visibly does something, and the
   * face pops on change so the roll reads as a roll.
   */
  const dice = h(
    'button',
    {
      type: 'button',
      class: 'sheet__dice',
      'aria-label': 'Sortear outro emoji',
      title: 'Sortear outro emoji',
      onclick: () => updateAgentFields({ emoji: randomEmoji(builderStore.getState().agent.emoji) }),
    },
    '🎲'
  )

  const stage = h(
    'div',
    { class: 'sheet__stage' },
    h('span', { class: 'sheet__orb', 'aria-hidden': 'true' }),
    h('span', { class: 'sheet__glint sheet__glint--1', 'aria-hidden': 'true' }, '✦'),
    h('span', { class: 'sheet__glint sheet__glint--2', 'aria-hidden': 'true' }, '✧'),
    h('span', { class: 'sheet__glint sheet__glint--3', 'aria-hidden': 'true' }, '✦'),
    h('span', { class: 'sheet__platform', 'aria-hidden': 'true' }),
    face,
    dice
  )

  const speech = h('p', { class: 'sheet__speech' })

  /* ---------------------------- quick actions ---------------------------- */

  /*
   * Autosave never stops (SPEC 57), so "Salvar" saves a file to keep: the
   * agent's JSON, the one the import takes back. Its dot shows the autosave
   * state, and the words for it are read out as the button's description.
   */
  const status = h('span', {
    class: 'save-status sr-only',
    id: 'sheet-save-status',
    dataset: { status: 'idle' },
  })
  const saveDot = h('span', { class: 'quick-action__dot', 'aria-hidden': 'true' })

  const save = quickAction({
    label: 'Salvar arquivo do agente',
    iconName: 'hard-drive',
    onClick: () => {
      downloadAgentJson(builderStore.getState().agent)
      showToast({ message: 'JSON do agente baixado.', variant: 'success' })
    },
    extra: saveDot,
  })
  save.setAttribute('aria-describedby', 'sheet-save-status')

  const actions = h(
    'div',
    { class: 'quick-actions', role: 'group', 'aria-label': 'Ações rápidas' },
    quickAction({
      label: 'Abrir o Markdown',
      iconName: 'file-text',
      onClick: (event) => openMarkdownDialog(/** @type {HTMLElement} */ (event.currentTarget)),
    }),
    save,
    quickAction({ label: 'Importar agente de um arquivo', iconName: 'folder', onClick: pickAgentFile }),
    status
  )

  /* -------------------------------- summary ------------------------------ */

  const summary = h('dl', { class: 'summary' })

  /*
   * The tools line shows the icons of what the agent carries, and hovering (or
   * focusing) it lists every one of them with how freely it may be used.
   */
  const toolIcons = h('span', { class: 'tool-icons' })
  const toolList = h('ul', { class: 'tools-pop__list' })
  const toolsPop = h('span', { class: 'tools-pop', id: 'sheet-tools-pop', role: 'tooltip' }, toolList)
  const toolsWrap = h(
    'span',
    { class: 'tools-wrap', tabindex: '0', 'aria-describedby': 'sheet-tools-pop' },
    toolIcons,
    toolsPop
  )
  // Floats in the top layer: the sheet scrolls, and would cut it otherwise.
  const toolsCard = floatingCard(toolsPop)
  toolsCard.attach(toolsWrap)

  /* -------------------------------- render ------------------------------- */

  const render = () => {
    const { agent } = builderStore.getState()
    const emoji = emojiOrDefault(agent.emoji)

    if (face.textContent !== emoji) {
      face.textContent = emoji
      face.setAttribute('aria-label', `Emoji do agente: ${emoji}`)
      // Restart the pop: removing and re-adding the class is what replays it.
      face.classList.remove('sheet__emoji--pop')
      void face.offsetWidth
      face.classList.add('sheet__emoji--pop')
    }

    speech.textContent = greeting(agent)

    const equipped = agent.tools.filter((tool) => tool.enabled)
    /** @param {import('../agent/types.js').AgentTool} tool */
    const definitionOf = (tool) => TOOLS.find((candidate) => candidate.id === tool.id)

    setChildren(
      toolIcons,
      equipped.length === 0 ? h('span', { class: 'summary__empty' }, 'Nenhuma equipada') : null,
      ...equipped.slice(0, SLOTS).map((tool) =>
        h(
          'span',
          { class: 'tool-icon', 'aria-hidden': 'true' },
          icon(/** @type {any} */ (definitionOf(tool)?.icon ?? 'wrench'), { size: 14 })
        )
      ),
      equipped.length > SLOTS
        ? h('span', { class: 'tool-icon tool-icon--more', 'aria-hidden': 'true' }, `+${equipped.length - SLOTS}`)
        : null,
      h('span', { class: 'sr-only' }, equipped.map((tool) => tool.name).join(', '))
    )

    setChildren(
      toolList,
      ...(equipped.length === 0
        ? [h('li', { class: 'tools-pop__empty' }, 'Nenhuma ferramenta equipada ainda.')]
        : equipped.map((tool) => {
            const definition = definitionOf(tool)
            const permission = getToolPermission(tool.permission ?? definition?.defaultPermission)
            return h(
              'li',
              { class: 'tools-pop__item' },
              h(
                'span',
                { class: 'tools-pop__icon', 'aria-hidden': 'true' },
                icon(/** @type {any} */ (definition?.icon ?? 'wrench'), { size: 15 })
              ),
              h('span', { class: 'tools-pop__name' }, tool.name),
              h('span', { class: 'tools-pop__permission' }, permission.label)
            )
          }))
    )

    const tones = agent.personality.tones
      .map((id) => TONES.find((tone) => tone.id === id)?.label)
      .filter(Boolean)
    const rules = agent.guardRails.filter((rule) => rule.text.trim().length > 0).length
    const memoryType = MEMORY_TYPES.find((type) => type.id === agent.memory.type)

    /** @type {[string, import('../icons.js').IconName, string | Node, import('../agent/types.js').TopicId][]} */
    const rows = [
      ['Nome', 'user-round', agent.name.trim() || 'Ainda sem nome', 'identity'],
      ['Modelo', 'cpu', modelValue(agent.model), 'identity'],
      ['Objetivo', 'target', clip(agent.objective.trim(), 90) || 'Ainda sem objetivo', 'objective'],
      ['Soul', 'heart', clip(agent.soul.mission.trim() || agent.soul.essence.trim(), 70) || 'Ainda sem alma', 'soul'],
      [
        'Conhecimento',
        'file-text',
        agent.knowledge.length === 1 ? '1 documento' : `${agent.knowledge.length} documentos`,
        'knowledge',
      ],
      ['Memória', 'brain', memoryType?.label ?? '', 'memory'],
      ['Ferramentas', 'wrench', toolsWrap, 'tools'],
      ['Personalidade', 'palette', tones.length > 0 ? tones.join(', ') : 'Tom ainda livre', 'personality'],
      ['Guard Rails', 'shield-check', rules === 1 ? '1 regra' : `${rules} regras`, 'rules'],
    ]

    setChildren(
      summary,
      ...rows.map(([label, iconName, value, topic]) =>
        h(
          'div',
          { class: 'summary__row' },
          h(
            'dt',
            { class: 'summary__label' },
            h('span', { class: 'summary__icon', 'aria-hidden': 'true' }, icon(iconName, { size: 15 })),
            label
          ),
          h('dd', { class: 'summary__value' }, value),
          h(
            'dd',
            { class: 'summary__action' },
            h(
              'button',
              {
                type: 'button',
                class: 'icon-btn',
                'aria-label': `Editar ${label}`,
                title: `Editar ${label}`,
                onclick: () => setStep(getTopic(topic).mission),
              },
              icon('pencil', { size: 14 })
            )
          )
        )
      )
    )
  }

  const renderStatus = () => {
    const { saveStatus, saveError, agent } = builderStore.getState()
    // Below two characters autosave keeps the agent in the draft slot rather
    // than the library (stores/autosave.js), and the status says so.
    const draft = agent.name.trim().length < 2
    const text =
      saveStatus === 'saving'
        ? 'Salvando...'
        : saveStatus === 'saved'
          ? draft
            ? 'Rascunho salvo'
            : 'Salvo automaticamente'
          : saveStatus === 'error'
            ? 'Não foi possível salvar'
            : draft
              ? 'Rascunho'
              : ''
    status.dataset.status = saveStatus
    status.textContent = text
    saveDot.dataset.status = saveStatus
    save.title = text ? `Salvar arquivo do agente · ${text}` : 'Salvar arquivo do agente'
    if (saveError) save.title += ` (${saveError})`
  }

  render()
  renderStatus()

  const unsubscribeAgent = builderStore.select((state) => state.agent, render)
  const unsubscribeStatus = builderStore.select(
    (state) => ({
      status: state.saveStatus,
      error: state.saveError,
      draft: state.agent.name.trim().length < 2,
    }),
    renderStatus
  )

  const element = h(
    'aside',
    { class: 'sheet', 'aria-label': 'Ficha do personagem' },
    h(
      'section',
      { class: 'sheet__card sheet__hero' },
      h('div', { class: 'sheet__top' }, stage, actions),
      h('div', { class: 'sheet__bubble' }, speech)
    ),
    h(
      'section',
      { class: 'sheet__card', 'aria-labelledby': 'sheet-summary-title' },
      h(
        'h3',
        { class: 'sheet__heading', id: 'sheet-summary-title' },
        icon('list-tree', { size: 15 }),
        'Sumário'
      ),
      summary
    )
  )

  return {
    element,
    destroy: () => {
      toolsCard.hide()
      unsubscribeAgent()
      unsubscribeStatus()
    },
  }
}
