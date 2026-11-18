// @ts-check
/**
 * Nome and brain, the mission Identidade (SPEC 17), with the hint that opens the
 * profiles of agent for whoever does not know where to start.
 *
 * The agent's face is not chosen here: it is the emoji on the character sheet
 * beside the mission, rolled with the dice there (components/character-sheet.js).
 */

import { h } from '../lib/dom.js'
import { textField } from '../ui/field.js'
import { LIMITS } from '../agent/validate.js'
import { builderStore, updateAgentFields } from '../stores/builder-store.js'
import { section } from './step-shell.js'
import { modelPicker } from '../components/model-picker.js'
import { icon } from '../icons.js'
import { openProfileDialog } from '../ui/profile-dialog.js'

/** @returns {import('./step-shell.js').TopicView} */
export function identityTopic() {
  const agent = builderStore.getState().agent
  const brain = modelPicker()

  const name = textField({
    label: 'Nome do agente',
    value: agent.name,
    placeholder: 'Assistente de Aprendizado',
    maxLength: LIMITS.nameMax,
    required: true,
    autofocus: true,
    validateAs: 'name',
    helper: 'É assim que seu agente vai se apresentar.',
    onInput: (value) => updateAgentFields({ name: value }),
  })

  const description = textField({
    label: 'Descrição curta',
    value: agent.description ?? '',
    placeholder: 'Seu mentor pessoal para aprender inteligência artificial.',
    maxLength: LIMITS.descriptionMax,
    validateAs: 'description',
    helper: 'Opcional. Uma linha que explica para quem ele existe.',
    onInput: (value) => updateAgentFields({ description: value }),
  })

  // The profiles of agent, one click away before the blank page of the
  // objective is reached (ui/profile-dialog.js).
  const hint = h(
    'button',
    {
      type: 'button',
      class: 'hint-button',
      'aria-haspopup': 'dialog',
      onclick: (/** @type {MouseEvent} */ event) =>
        openProfileDialog(/** @type {HTMLElement} */ (event.currentTarget)),
    },
    icon('lightbulb', { size: 15 }),
    'Precisa de um ponto de partida?'
  )

  const sections = [
    section(
      { title: 'Identidade', emoji: '🪪', aside: hint },
      h('div', { class: 'field-stack' }, name.element, description.element)
    ),
    section(
      {
        title: 'Cérebro',
        emoji: '🧠',
        description: 'O modelo de IA que vai pensar por ele. Escolha a empresa e depois o modelo.',
      },
      brain.element
    ),
  ]

  return { sections, destroy: brain.destroy }
}
