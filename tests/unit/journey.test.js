import { describe, expect, it } from 'vitest'
import { FINALE, JOURNEY_IDS, MISSIONS, TOPICS, getStage, missionOfTopic } from '../../js/data/journey.js'
import {
  MAX_XP,
  MISSION_XP,
  greeting,
  isJourneyComplete,
  isMissionComplete,
  missionXp,
  quests,
  totalXp,
} from '../../js/agent/journey.js'
import { createAgentFromTemplate, createEmptyAgent, createKnowledgeDoc, createRule } from '../../js/agent/defaults.js'
import { POSES } from '../../js/data/avatars.js'

/**
 * Every objective of every mission met: what "Lendário" looks like.
 * @returns {import('../../js/agent/types.js').Agent}
 */
function completeAgent() {
  const agent = createEmptyAgent({
    name: 'Completo',
    description: 'Um agente com tudo.',
    objective: 'Ajudar em tudo.',
  })
  return {
    ...agent,
    model: { vendor: 'anthropic', name: 'Claude Sonnet 5' },
    soul: { ...agent.soul, mission: 'Uma missão.', values: ['clarity'] },
    knowledge: [createKnowledgeDoc('Guia', 'Conteúdo.', 0)],
    memory: { ...agent.memory, remember: ['preferences'] },
    tools: agent.tools.map((tool, index) => (index < 3 ? { ...tool, enabled: true } : tool)),
    personality: { ...agent.personality, tones: ['friendly'], responseStyle: 'clear-direct' },
    guardRails: [...agent.guardRails, createRule('Nunca prometa prazos.', agent.guardRails.length)],
  }
}

describe('the journey', () => {
  it('has five missions and then the finale', () => {
    expect(MISSIONS.map((mission) => mission.id)).toEqual(['identity', 'objective', 'knowledge', 'tools', 'behavior'])
    expect(MISSIONS.map((mission) => mission.index)).toEqual([1, 2, 3, 4, 5])
    expect(JOURNEY_IDS).toEqual([...MISSIONS.map((mission) => mission.id), 'export'])
  })

  it('places each of the nine topics in exactly one mission, the one that draws it', () => {
    expect(TOPICS).toHaveLength(9)
    for (const topic of TOPICS) {
      const holders = JOURNEY_IDS.filter((id) => getStage(id).topics.includes(topic.id))
      expect(holders, topic.id).toEqual([topic.mission])
      expect(missionOfTopic(topic.id)).toBe(topic.mission)
    }
  })

  it('gives every stage a pose the sprite sheets have', () => {
    for (const stage of [...MISSIONS, FINALE]) {
      expect(POSES.map((pose) => pose.id), stage.id).toContain(stage.pose)
    }
  })
})

describe('XP', () => {
  it('starts a new agent at zero, whatever defaults it was born with', () => {
    const agent = createEmptyAgent()
    expect(totalXp(agent)).toBe(0)
  })

  it('pays out exactly one mission worth of XP per mission', () => {
    for (const mission of MISSIONS) {
      const worth = quests(createEmptyAgent(), mission.id).reduce((sum, quest) => sum + quest.xp, 0)
      expect(worth, mission.id).toBe(MISSION_XP)
    }
  })

  it('reaches the top with every objective met', () => {
    const agent = completeAgent()
    for (const mission of MISSIONS) expect(isMissionComplete(agent, mission.id), mission.id).toBe(true)
    expect(totalXp(agent)).toBe(MAX_XP)
    expect(isJourneyComplete(agent)).toBe(true)
  })

  it('counts a name as the first objective', () => {
    const agent = createEmptyAgent({ name: 'Ana' })
    expect(missionXp(agent, 'identity')).toBe(40)
    expect(isMissionComplete(agent, 'identity')).toBe(false)
  })

  it('does not count the default rules as a rule of the user\'s own', () => {
    const own = quests(createEmptyAgent(), 'behavior').find((quest) => quest.id === 'own-rule')
    expect(own?.done).toBe(false)
  })

  it('treats remembering nothing as a choice', () => {
    const agent = createEmptyAgent()
    const none = { ...agent, memory: { ...agent.memory, type: /** @type {const} */ ('none') } }
    expect(quests(none, 'knowledge').find((quest) => quest.id === 'remember')?.done).toBe(true)
  })

  it('counts choosing a brain as an objective of the mission Identidade', () => {
    const agent = createEmptyAgent()
    const brain = (/** @type {import('../../js/agent/types.js').Agent} */ candidate) =>
      quests(candidate, 'identity').find((quest) => quest.id === 'model')?.done
    expect(brain(agent)).toBe(false)
    expect(brain({ ...agent, model: { vendor: 'openai', name: 'GPT-6 Astra' } })).toBe(true)
  })

  it('starts an agent made from a template with XP already earned', () => {
    expect(totalXp(createAgentFromTemplate('code-review'))).toBeGreaterThan(MISSION_XP)
  })
})

describe('greeting', () => {
  it('introduces the agent by name, purpose and tone', () => {
    const agent = createEmptyAgent({ name: 'Tutor', objective: 'Ensinar IA na prática.' })
    const said = greeting({ ...agent, personality: { ...agent.personality, tones: ['friendly', 'didactic'] } })
    expect(said).toBe('Olá! Eu sou Tutor. Estou aqui para ensinar IA na prática. Pode esperar um jeito amigável e didático.')
  })

  it('says it has no name yet rather than leaving a gap', () => {
    expect(greeting(createEmptyAgent())).toBe('Olá! Ainda não tenho nome. Ainda estou descobrindo para que existo.')
  })
})
