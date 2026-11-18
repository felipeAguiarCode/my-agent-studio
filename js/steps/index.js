// @ts-check
/**
 * Mission dispatch.
 *
 * Each mission is drawn from the topics it holds (data/journey.js): the topic
 * modules in this folder build their sections, and the mission frames them with
 * its heading, objectives and footer. A topic does not know which mission it is
 * in, so moving one between missions is a change to the journey data only.
 */

import { getStage } from '../data/journey.js'
import { missionShell } from './step-shell.js'
import { identityTopic } from './identity.js'
import { objectiveTopic } from './objective.js'
import { soulTopic } from './soul.js'
import { personalityTopic } from './personality.js'
import { rulesTopic } from './rules.js'
import { toolsTopic } from './tools.js'
import { knowledgeTopic } from './knowledge.js'
import { memoryTopic } from './memory.js'
import { exportTopic } from './export.js'

/** @type {Readonly<Record<import('../agent/types.js').TopicId, () => import('./step-shell.js').TopicView>>} */
const TOPIC_VIEWS = Object.freeze({
  identity: identityTopic,
  objective: objectiveTopic,
  soul: soulTopic,
  personality: personalityTopic,
  rules: rulesTopic,
  tools: toolsTopic,
  knowledge: knowledgeTopic,
  memory: memoryTopic,
  export: exportTopic,
})

/**
 * @param {import('../agent/types.js').JourneyId} id
 * @returns {import('./step-shell.js').StepView}
 */
export function renderStep(id) {
  const topics = getStage(id).topics.map((topic) => TOPIC_VIEWS[topic]())
  const shell = missionShell(id, ...topics.flatMap((topic) => topic.sections))

  return {
    element: shell.element,
    destroy: () => {
      shell.destroy?.()
      for (const topic of topics) topic.destroy?.()
    },
  }
}
