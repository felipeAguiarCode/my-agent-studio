// @ts-check
/**
 * The quest banner: the character in front of a pixel landscape, saying what
 * this mission is about.
 *
 * The landscape is the prototype's own art (assets/scenery). The robot is the
 * studio's guide, always the same one, in the mission's pose: it is the
 * narrator of the journey, not the agent, whose face is its emoji on the sheet.
 */

import { h } from '../lib/dom.js'
import { FINALE, getStage } from '../data/journey.js'
import { isJourneyComplete } from '../agent/journey.js'
import { builderStore } from '../stores/builder-store.js'
import { DEFAULT_AVATAR_ID } from '../data/avatars.js'
import { characterSprite, setPose } from '../ui/character-sprite.js'

/**
 * @returns {{
 *   element: HTMLElement,
 *   setPose: (pose: import('../data/avatars.js').PoseId) => void,
 *   destroy: () => void,
 * }}
 */
export function questBanner() {
  const sprite = characterSprite(DEFAULT_AVATAR_ID, { size: 132, bob: true })
  // A paragraph, not a heading: it sits above the mission's h1.
  const title = h('p', { class: 'quest-banner__title' })
  const text = h('p', { class: 'quest-banner__text' })

  const render = () => {
    const { step, agent } = builderStore.getState()
    /*
     * The finale only says the journey is over when it is. Before that the
     * agent can already leave (only a name and an objective gate the export),
     * so the line invites rather than congratulates.
     */
    const hero =
      step === FINALE.id && !isJourneyComplete(agent)
        ? {
            title: 'Quase pronto para a aventura!',
            text: 'Ainda há missões em aberto, mas seu agente já pode sair daqui. Complete o que quiser e escolha o formato.',
          }
        : getStage(step).hero
    title.textContent = hero.title
    text.textContent = hero.text
  }

  render()

  const unsubscribeStep = builderStore.select(
    (state) => ({ step: state.step, done: isJourneyComplete(state.agent) }),
    render
  )

  const element = h(
    'div',
    { class: 'quest-banner' },
    h('span', { class: 'quest-banner__flag', 'aria-hidden': 'true' }),
    h('div', { class: 'quest-banner__hero' }, sprite),
    h('div', { class: 'quest-banner__speech' }, title, text)
  )

  return {
    element,
    setPose: (pose) => setPose(sprite, pose),
    destroy: () => {
      unsubscribeStep()
    },
  }
}
