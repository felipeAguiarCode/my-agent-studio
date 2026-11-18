import { describe, expect, it } from 'vitest'
import { TEMPLATES } from '../../js/data/templates.js'
import { createAgentFromTemplate } from '../../js/agent/defaults.js'
import { MAX_XP, quests, totalXp } from '../../js/agent/journey.js'
import { MISSIONS } from '../../js/data/journey.js'
import { LIMITS } from '../../js/agent/validate.js'
import { getModelStats } from '../../js/data/model-stats.js'

/**
 * A template is a finished agent, not a head start: every mission's objectives
 * are met (500 XP), it has a brain, and the parts the forms ask for beyond the
 * nine steps (what it delivers, how to tell it went well, how it speaks) are
 * filled in. A template that arrives at 380 XP tells whoever picked it that
 * something is missing, which is the opposite of what a template is for.
 */
describe.each(TEMPLATES.map((template) => [template.id]))('template %s is complete', (id) => {
  const agent = createAgentFromTemplate(id)

  it('meets every mission objective', () => {
    const open = MISSIONS.flatMap((mission) => quests(agent, mission.id).filter((quest) => !quest.done))
    expect(open.map((quest) => quest.id)).toEqual([])
    expect(totalXp(agent)).toBe(MAX_XP)
  })

  it('has a brain from the shelf, with its numbers', () => {
    expect(agent.model).not.toBeNull()
    expect(getModelStats(agent.model?.vendor, agent.model?.name)).toBeDefined()
  })

  it('says what it delivers, how to tell it went well, and how it speaks', () => {
    for (const [field, min, max] of /** @type {const} */ ([
      ['deliverables', 2, 4],
      ['successMetrics', 2, 4],
      ['phrases', 2, 3],
    ])) {
      const list = agent[field] ?? []
      expect(list.length, field).toBeGreaterThanOrEqual(min)
      expect(list.length, field).toBeLessThanOrEqual(Math.min(max, LIMITS.maxListItems))
      for (const item of list) {
        expect(item.trim().length, field).toBeGreaterThan(0)
        expect(item.length, field).toBeLessThanOrEqual(LIMITS.listItemMax)
        expect(item, field).not.toContain('—')
      }
    }
  })

  it('has its workflow', () => {
    expect((agent.workflow ?? []).length).toBeGreaterThanOrEqual(5)
  })
})
