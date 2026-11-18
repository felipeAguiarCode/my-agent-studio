// @ts-check
/**
 * "Precisa de um ponto de partida?": the profiles of agent, in a dialog opened
 * from the hint on the first screen of the creation.
 *
 * A profile is a verb (ensinar, pesquisar, automatizar…) with an example of a
 * good objective (data/objective-suggestions.js, SPEC 19). Picking one writes
 * that example into the objective, ready to be edited in the mission Objetivo:
 * it teaches the shape of a good objective instead of leaving a blank page,
 * and it does so on the first screen, before the blank page is reached.
 */

import { h } from '../lib/dom.js'
import { icon } from '../icons.js'
import { OBJECTIVE_SUGGESTIONS } from '../data/objective-suggestions.js'
import { builderStore, updateAgentFields } from '../stores/builder-store.js'
import { showToast } from './toast.js'

/**
 * @param {HTMLElement} [returnFocusTo] Focused again once the dialog closes.
 * @returns {void}
 */
export function openProfileDialog(returnFocusTo) {
  const current = builderStore.getState().agent.objective.trim()

  const dialog = h(
    'dialog',
    { class: 'dialog dialog--wide profile-dialog', 'aria-labelledby': 'profile-dialog-title' },
    h(
      'div',
      { class: 'dialog__body' },
      h(
        'h2',
        { class: 'dialog__title section-title', id: 'profile-dialog-title' },
        'Precisa de um ponto de partida?'
      ),
      h(
        'p',
        { class: 'dialog__description' },
        'Escolha um perfil e o objetivo do agente começa preenchido com um exemplo. Você ajusta tudo na etapa Objetivo.'
      ),
      current
        ? h('p', { class: 'profile-dialog__warning' }, icon('info', { size: 14 }), 'Escolher um perfil troca o objetivo que já está escrito.')
        : null,
      h(
        'div',
        { class: 'profile-grid', role: 'list', 'aria-label': 'Perfis' },
        ...OBJECTIVE_SUGGESTIONS.map((profile) =>
          h(
            'div',
            { role: 'listitem' },
            h(
              'button',
              {
                type: 'button',
                class: 'profile-card',
                'aria-pressed': String(current === profile.example),
                onclick: () => {
                  updateAgentFields({ objective: profile.example })
                  dialog.close()
                  showToast({
                    message: `Perfil ${profile.label} escolhido. O objetivo já está preenchido na etapa Objetivo.`,
                    variant: 'success',
                  })
                },
              },
              h('span', { class: 'profile-card__icon', 'aria-hidden': 'true' }, icon(/** @type {any} */ (profile.icon), { size: 18 })),
              h(
                'span',
                { class: 'profile-card__text' },
                h('span', { class: 'profile-card__label' }, profile.label),
                h('span', { class: 'profile-card__example' }, profile.example)
              )
            )
          )
        )
      )
    ),
    h(
      'div',
      { class: 'dialog__actions' },
      h('button', { type: 'button', class: 'btn btn-secondary', onclick: () => dialog.close() }, 'Agora não')
    )
  )

  // Covers Escape, the button, a profile and the backdrop alike.
  dialog.addEventListener('close', () => {
    dialog.remove()
    returnFocusTo?.focus()
  })
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })

  document.body.append(dialog)
  dialog.showModal()
}
