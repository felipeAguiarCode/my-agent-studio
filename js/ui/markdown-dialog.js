// @ts-check
/**
 * The agent's AGENT.md, open in a dialog from the character sheet.
 *
 * Live, like the preview column it replaces (SPEC 34, 63): it follows the agent
 * one animation frame at a time for as long as it is open, so it can sit beside
 * a change and show its effect. Read-only, because the document is derived from
 * the agent and never stored (ADR-013); what changes it is the missions.
 */

import { h, on, setChildren } from '../lib/dom.js'
import { icon } from '../icons.js'
import { rafSchedule } from '../lib/debounce.js'
import { builderStore } from '../stores/builder-store.js'
import { generateAgentMarkdown } from '../agent/markdown.js'
import { copyAgentMarkdown, downloadAgentMarkdown } from '../agent/export.js'
import { renderMarkdown } from '../components/markdown-view.js'
import { showToast } from './toast.js'

/**
 * @param {HTMLElement} [returnFocusTo] Focused again once the dialog closes.
 * @returns {void}
 */
export function openMarkdownDialog(returnFocusTo) {
  const view = h('div', { class: 'scroll__body md-view' })
  const render = () => setChildren(view, renderMarkdown(generateAgentMarkdown(builderStore.getState().agent)))
  const schedule = rafSchedule(render)

  const dialog = h(
    'dialog',
    { class: 'dialog dialog--wide markdown-dialog', 'aria-labelledby': 'markdown-dialog-title' },
    h(
      'div',
      { class: 'dialog__body' },
      h('h2', { class: 'dialog__title section-title', id: 'markdown-dialog-title' }, 'AGENT.md'),
      h(
        'p',
        { class: 'dialog__description' },
        'O documento do seu agente, gerado a partir das missões e atualizado enquanto você edita.'
      ),
      view
    ),
    h(
      'div',
      { class: 'dialog__actions' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-secondary',
          onclick: async () => {
            const ok = await copyAgentMarkdown(builderStore.getState().agent)
            showToast({
              message: ok ? 'Markdown copiado.' : 'Não foi possível copiar. Tente baixar o arquivo.',
              variant: ok ? 'success' : 'error',
            })
          },
        },
        icon('copy', { size: 15 }),
        'Copiar'
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-secondary',
          onclick: () => downloadAgentMarkdown(builderStore.getState().agent),
        },
        icon('download', { size: 15 }),
        'Baixar'
      ),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => dialog.close() }, 'Fechar')
    )
  )

  render()
  const unsubscribe = builderStore.select((state) => state.agent, schedule)

  // Covers Escape, the button and the backdrop alike.
  dialog.addEventListener('close', () => {
    schedule.cancel()
    unsubscribe()
    dialog.remove()
    returnFocusTo?.focus()
  })

  on(dialog, 'click', (event) => {
    if (event.target === dialog) dialog.close()
  })

  document.body.appendChild(dialog)
  dialog.showModal()
}
