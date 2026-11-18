// @ts-check
/**
 * The creation journey: an agent made like a game character (SPEC 12, 55, 64).
 *
 * Three columns. The mission rail on the left, one icon per mission. The
 * mission in the middle: the character's quest banner, then the mission itself.
 * The character sheet on the right, which is where the old Markdown preview now
 * lives, folded into an accordion. Below 1024px the mission and the sheet become
 * tabs and the rail a row, so the same DOM serves every breakpoint and there is
 * no second implementation to keep in sync.
 *
 * This view also owns the guide's pose in the quest banner, because two things
 * decide it: the mission on screen, and a celebration when a mission is
 * completed. The banner only draws what it is told.
 */

import { h, on, setChildren } from '../lib/dom.js'
import { icon } from '../icons.js'
import { MISSIONS, getStage } from '../data/journey.js'
import { MISSION_XP, isMissionComplete } from '../agent/journey.js'
import { builderStore } from '../stores/builder-store.js'
import { missionRail } from '../components/mission-rail.js'
import { questBanner } from '../components/quest-banner.js'
import { characterSheet } from '../components/character-sheet.js'
import { renderStep } from '../steps/index.js'
import { confetti } from '../ui/celebrate.js'
import { showToast } from '../ui/toast.js'

/** How long the character cheers after a mission is completed. */
const CHEER_MS = 2400

/**
 * @param {import('../agent/types.js').Agent} agent
 * @returns {Set<import('../agent/types.js').MissionId>}
 */
function completedMissions(agent) {
  return new Set(MISSIONS.filter((mission) => isMissionComplete(agent, mission.id)).map((mission) => mission.id))
}

/** @returns {{ element: HTMLElement, destroy: () => void }} */
export function builderView() {
  /* -------------------------------- pose -------------------------------- */

  let cheering = false
  /** @type {ReturnType<typeof setTimeout> | null} */
  let cheerTimer = null

  const applyPose = () => {
    banner.setPose(cheering ? 'cheer' : getStage(builderStore.getState().step).pose)
  }

  const banner = questBanner()
  const sheet = characterSheet()
  const rail = missionRail()

  /* ------------------------------- mission ------------------------------ */

  const stepArea = h('div', { class: 'builder__step' })
  const content = h(
    'main',
    { class: 'builder__content', id: 'main', tabindex: '-1' },
    banner.element,
    stepArea
  )

  /** @type {import('../steps/step-shell.js').StepView | null} */
  let currentStep = null
  let firstRender = true

  const renderCurrentStep = () => {
    currentStep?.destroy?.()
    currentStep = renderStep(builderStore.getState().step)
    setChildren(stepArea, currentStep.element)
    // Return the reading position to the top when the mission changes.
    content.scrollTo({ top: 0 })

    applyPose()

    /*
     * Move focus to the new mission's heading, so a keyboard or screen reader
     * user lands at the start of what just appeared rather than on a button
     * that no longer exists. Not on the first render: the page has only just
     * loaded, and a field that asks for focus (the name) should keep it.
     */
    if (!firstRender) {
      const heading = stepArea.querySelector('h1')
      if (heading instanceof HTMLElement) heading.focus({ preventScroll: true })
    }
    firstRender = false
  }

  renderCurrentStep()
  const unsubscribeStep = builderStore.select((state) => state.step, renderCurrentStep)

  /* ----------------------------- celebration ---------------------------- */

  /*
   * A mission is celebrated the moment it becomes complete, never on load: an
   * agent opened from a template arrives with missions already done, and
   * cheering at someone for work they did not just do would be noise.
   */
  let completed = completedMissions(builderStore.getState().agent)

  const unsubscribeProgress = builderStore.select(
    (state) => state.agent,
    (agent) => {
      const now = completedMissions(agent)
      const fresh = MISSIONS.filter((mission) => now.has(mission.id) && !completed.has(mission.id))
      completed = now
      if (fresh.length === 0) return

      const mission = fresh[0]
      showToast({ message: `Missão ${mission.label} concluída! +${MISSION_XP} XP`, variant: 'success' })
      confetti()

      cheering = true
      applyPose()
      if (cheerTimer !== null) clearTimeout(cheerTimer)
      cheerTimer = setTimeout(() => {
        cheering = false
        cheerTimer = null
        applyPose()
      }, CHEER_MS)
    }
  )

  /* ------------------------------ save state ----------------------------- */

  // Surface a storage failure loudly the first time it happens (SPEC 98).
  let warned = false
  const unsubscribeError = builderStore.select(
    (state) => state.saveStatus,
    (value) => {
      if (value !== 'error' || warned) return
      warned = true
      showToast({
        message:
          builderStore.getState().saveError ??
          'Não foi possível salvar automaticamente. Exporte seu agente para evitar perder alterações.',
        variant: 'error',
        duration: 0,
      })
    }
  )

  /* -------------------------------- layout ------------------------------- */

  /** @type {'mission' | 'sheet'} */
  let mobileTab = 'mission'

  const shell = h('div', { class: 'builder', dataset: { tab: mobileTab } }, rail.element, content, sheet.element)

  /**
   * @param {'mission' | 'sheet'} tab
   * @param {string} label
   * @param {import('../icons.js').IconName} iconName
   */
  const tabButton = (tab, label, iconName) =>
    h(
      'button',
      {
        type: 'button',
        class: 'mobile-tab',
        role: 'tab',
        'aria-selected': String(mobileTab === tab),
        onclick: () => {
          mobileTab = tab
          shell.dataset.tab = tab
          for (const button of tabs.querySelectorAll('[role="tab"]')) {
            button.setAttribute('aria-selected', String(button.getAttribute('data-tab') === tab))
          }
        },
        dataset: { tab },
      },
      icon(iconName, { size: 15 }),
      label
    )

  const tabs = h(
    'div',
    { class: 'mobile-tabs', role: 'tablist', 'aria-label': 'Alternar entre a missão e a ficha do personagem' },
    tabButton('mission', 'Missão', 'target'),
    tabButton('sheet', 'Ficha', 'user-round')
  )

  const element = h('div', { class: 'builder-view' }, tabs, shell)

  on(element, 'keydown', (event) => {
    const keyboardEvent = /** @type {KeyboardEvent} */ (event)
    if (keyboardEvent.key.toLowerCase() === 's' && (keyboardEvent.metaKey || keyboardEvent.ctrlKey)) {
      // SPEC 97: work is already saved; acknowledge instead of hijacking silently.
      keyboardEvent.preventDefault()
      showToast({ message: 'Seu agente já é salvo automaticamente.', variant: 'success' })
    }
  })

  return {
    element,
    destroy: () => {
      currentStep?.destroy?.()
      if (cheerTimer !== null) clearTimeout(cheerTimer)
      unsubscribeStep()
      unsubscribeProgress()
      unsubscribeError()
      rail.destroy()
      banner.destroy()
      sheet.destroy()
    },
  }
}
