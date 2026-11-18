// @ts-check
/**
 * The mission rail: one icon button per mission, down the left of the builder,
 * and the finale at the bottom.
 *
 * It is the builder's navigation, so it is a <nav>. Each button's name says the
 * mission and whether it is done, the current one carries aria-current="step"
 * (SPEC 65), and the tooltip adds how much XP the mission has paid out. Below
 * 1024px it lies down into a row above the mission.
 *
 * The buttons are built once and updated in place. Rebuilding them on every
 * change would replay their entrance (css/journey.css) each time a mission is
 * opened, and drop the focus of whoever is walking the rail with the keyboard.
 */

import { h } from '../lib/dom.js'
import { icon } from '../icons.js'
import { FINALE, MISSIONS } from '../data/journey.js'
import { MISSION_XP, isMissionComplete, missionXp } from '../agent/journey.js'
import { builderStore, setStep } from '../stores/builder-store.js'

/** @returns {{ element: HTMLElement, destroy: () => void }} */
export function missionRail() {
  const missions = MISSIONS.map((mission) => {
    const fill = h('span', { class: 'mission-rail__fill' })
    const badge = h('span', { class: 'mission-rail__badge', 'aria-hidden': 'true', hidden: true }, icon('check', { size: 10 }))
    const button = h(
      'button',
      { type: 'button', class: 'mission-rail__button', onclick: () => setStep(mission.id) },
      icon(mission.icon, { size: 19 }),
      // How much of the mission is done, as a bar along the bottom.
      h('span', { class: 'mission-rail__progress', 'aria-hidden': 'true' }, fill),
      badge
    )
    return { mission, button, fill, badge }
  })

  const finale = h(
    'button',
    {
      type: 'button',
      class: 'mission-rail__button mission-rail__button--finale',
      'aria-label': `${FINALE.label}: fim da jornada`,
      title: `${FINALE.label}: fim da jornada`,
      onclick: () => setStep(FINALE.id),
    },
    icon('rocket', { size: 19 })
  )

  const render = () => {
    const { agent, step } = builderStore.getState()

    for (const { mission, button, fill, badge } of missions) {
      const done = isMissionComplete(agent, mission.id)
      const earned = missionXp(agent, mission.id)
      button.setAttribute(
        'aria-label',
        `Missão ${mission.index}: ${mission.label}. ${done ? 'Concluída' : 'Em andamento'}`
      )
      button.title = `${mission.index}. ${mission.label} · ${earned} de ${MISSION_XP} XP`
      button.dataset.done = String(done)
      if (mission.id === step) button.setAttribute('aria-current', 'step')
      else button.removeAttribute('aria-current')
      fill.style.width = `${(earned / MISSION_XP) * 100}%`
      badge.hidden = !done
    }

    if (step === FINALE.id) finale.setAttribute('aria-current', 'step')
    else finale.removeAttribute('aria-current')
  }

  render()

  const destroy = builderStore.select(
    (state) => ({
      step: state.step,
      xp: MISSIONS.map((mission) => missionXp(state.agent, mission.id)).join(','),
    }),
    render
  )

  const element = h(
    'nav',
    { class: 'mission-rail', 'aria-label': 'Missões da criação' },
    h(
      'ol',
      { class: 'mission-rail__list' },
      ...missions.map(({ button }) => h('li', null, button)),
      h('li', { class: 'mission-rail__divider', 'aria-hidden': 'true' }),
      h('li', null, finale)
    )
  )

  return { element, destroy }
}
