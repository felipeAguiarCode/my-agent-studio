import { describe, expect, it } from 'vitest'
import { TEMPLATES } from '../../js/data/templates.js'
import { TEMPLATE_WORKFLOWS } from '../../js/data/template-workflows.js'
import { FLOW_TYPES } from '../../js/data/flow-blocks.js'
import { LIMITS } from '../../js/agent/validate.js'
import { createAgentFromTemplate } from '../../js/agent/defaults.js'

/**
 * Same reasoning as the template suite: a flow whose tool block names a tool
 * the template does not enable does not throw, it just points at nothing on
 * the canvas. These checks turn that, and a flow that is missing or out of
 * shape, into a failure.
 */
describe.each(TEMPLATES.map((template) => [template.id, template]))(
  'workflow for %s',
  (id, template) => {
    const flow = TEMPLATE_WORKFLOWS[id] ?? []

    it('exists, with 5 to 7 blocks', () => {
      expect(TEMPLATE_WORKFLOWS[id]).toBeDefined()
      expect(flow.length).toBeGreaterThanOrEqual(5)
      expect(flow.length).toBeLessThanOrEqual(7)
    })

    it('starts with what sets the agent off and ends with what it hands over', () => {
      expect(flow[0]?.type).toBe('trigger')
      expect(flow.at(-1)?.type).toBe('output')
    })

    it('uses only block types the editor knows', () => {
      for (const block of flow) {
        expect(FLOW_TYPES).toContain(block.type)
      }
    })

    it('keeps every title and detail within the limits', () => {
      for (const block of flow) {
        expect(block.title.trim().length).toBeGreaterThan(0)
        expect(block.title.length).toBeLessThanOrEqual(LIMITS.flowTitleMax)
        expect((block.detail ?? '').length).toBeLessThanOrEqual(LIMITS.flowDetailMax)
      }
    })

    it('points every tool block at a tool the template enables', () => {
      const tools = flow.filter((block) => block.type === 'tool')
      expect(tools.length).toBeGreaterThan(0)
      for (const block of tools) {
        expect(template.agent.tools).toContain(block.toolId)
      }
    })

    it('remembers nothing when the template has no memory', () => {
      if (template.agent.memory.type !== 'none') return
      expect(flow.some((block) => block.type === 'memory')).toBe(false)
    })
  }
)

describe('TEMPLATE_WORKFLOWS', () => {
  it('has no flow for an id that is not a template', () => {
    const templateIds = TEMPLATES.map((template) => template.id)
    for (const id of Object.keys(TEMPLATE_WORKFLOWS)) {
      expect(templateIds).toContain(id)
    }
  })
})

describe('an agent made from a template', () => {
  it('starts with the workflow of its template, as blocks with their own ids', () => {
    const agent = createAgentFromTemplate('code-review')
    const flow = TEMPLATE_WORKFLOWS['code-review']

    expect(agent.workflow?.map((node) => [node.type, node.title, node.toolId])).toEqual(
      flow.map((block) => [block.type, block.title, block.toolId])
    )
    const ids = new Set(agent.workflow?.map((node) => node.id))
    expect(ids.size).toBe(flow.length)
    // Two agents from the same template do not share block ids.
    const other = createAgentFromTemplate('code-review')
    expect(other.workflow?.some((node) => ids.has(node.id))).toBe(false)
  })

  it('has every tool block on a tool that is equipped', () => {
    for (const template of TEMPLATES) {
      const agent = createAgentFromTemplate(template.id)
      const equipped = new Set(agent.tools.filter((tool) => tool.enabled).map((tool) => tool.id))
      for (const node of agent.workflow ?? []) {
        if (node.type === 'tool') expect(equipped.has(node.toolId ?? ''), `${template.id}: ${node.title}`).toBe(true)
      }
    }
  })
})
