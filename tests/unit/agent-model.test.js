import { describe, expect, it } from 'vitest'
import { LLM_VENDORS, coerceModel, getVendor, modelLabel } from '../../js/data/llm-vendors.js'
import { createEmptyAgent } from '../../js/agent/defaults.js'
import { agentFromJson } from '../../js/agent/transfer.js'
import { reviveAgent } from '../../js/stores/library-store.js'
import { generateAgentMarkdown } from '../../js/agent/markdown.js'
import { generateConfigJson } from '../../js/agent/files.js'

const sonnet = { vendor: 'anthropic', name: 'Claude Sonnet 5' }

describe('the agent model', () => {
  it('starts unchosen', () => {
    expect(createEmptyAgent().model).toBeNull()
  })

  it('gives every company a badge mark and colour', () => {
    for (const vendor of LLM_VENDORS) {
      expect(vendor.mark.length, vendor.id).toBeGreaterThan(0)
      expect(vendor.color, vendor.id).toMatch(/^#[0-9A-F]{6}$/i)
      expect(getVendor(vendor.id)).toBe(vendor)
    }
  })

  it('keeps only a company and model that are on the shelf', () => {
    expect(coerceModel(sonnet)).toEqual(sonnet)
    expect(coerceModel({ vendor: 'anthropic', name: 'Claude Imaginário' })).toBeNull()
    expect(coerceModel({ vendor: 'nobody', name: 'Claude Sonnet 5' })).toBeNull()
    expect(coerceModel('Claude Sonnet 5')).toBeNull()
    expect(coerceModel(undefined)).toBeNull()
  })

  it('reads as the model and its company', () => {
    expect(modelLabel(sonnet)).toBe('Claude Sonnet 5 (Anthropic)')
    expect(modelLabel(null)).toBe('')
  })

  it('survives import and storage, and is empty for agents from before it', () => {
    expect(agentFromJson({ name: 'X', model: sonnet }).model).toEqual(sonnet)
    expect(agentFromJson({ name: 'X' }).model).toBeNull()

    const { model, ...legacy } = createEmptyAgent({ name: 'Antigo' })
    expect(model).toBeNull()
    expect(reviveAgent(legacy)?.model).toBeNull()
    expect(reviveAgent({ ...legacy, model: sonnet })?.model).toEqual(sonnet)
  })

  it('goes into AGENT.md and config.json once chosen', () => {
    const agent = createEmptyAgent({ name: 'Com cérebro', model: sonnet })
    expect(generateAgentMarkdown(agent)).toContain('- **Model**: Claude Sonnet 5 (Anthropic)')
    expect(JSON.parse(generateConfigJson(agent)).model).toEqual(sonnet)

    const without = createEmptyAgent({ name: 'Sem cérebro' })
    expect(generateAgentMarkdown(without)).not.toContain('**Model**')
    expect(JSON.parse(generateConfigJson(without)).model).toBeNull()
  })
})
