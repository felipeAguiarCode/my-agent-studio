import { describe, expect, it } from 'vitest'
import { AGENT_TARGETS, generateTargetFile, getTarget } from '../../js/agent/targets.js'
import { generateAgentBody, generateAgentMarkdown } from '../../js/agent/markdown.js'
import { createAgentFromTemplate, createEmptyAgent } from '../../js/agent/defaults.js'

/**
 * The finale's single file, adapted to each tool. The body never changes; what
 * changes is where the file goes and what its header holds, and a header a
 * tool refuses is a silent failure there (Gemini CLI's schema is strict, Claude
 * Code skips a file it cannot parse), so the headers are pinned here.
 */

const agent = () => ({
  ...createAgentFromTemplate('code-review'),
  model: { vendor: 'anthropic', name: 'Claude Opus 5' },
})

/** @param {string} content */
const header = (content) => {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(content)
  if (!match) return null
  return Object.fromEntries(
    match[1].split('\n').map((line) => {
      const at = line.indexOf(': ')
      return [line.slice(0, at), line.slice(at + 2)]
    })
  )
}

describe('the targets', () => {
  it('have unique ids, and the generic one first', () => {
    const ids = AGENT_TARGETS.map((target) => target.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids[0]).toBe('generic')
    expect(getTarget('nope').id).toBe('generic')
  })

  it.each(AGENT_TARGETS.map((target) => [target.id]))('%s keeps the same body', (id) => {
    const file = generateTargetFile(agent(), /** @type {any} */ (id))
    expect(file.content.endsWith(`${generateAgentBody(agent())}\n`)).toBe(true)
  })

  it.each(AGENT_TARGETS.map((target) => [target.id]))('%s writes one field per header line', (id) => {
    const file = generateTargetFile(agent(), /** @type {any} */ (id))
    const fields = header(file.content)
    if (!fields) return
    for (const [key, value] of Object.entries(fields)) {
      expect(key).toMatch(/^[a-z_-]+$/)
      expect(value.length).toBeGreaterThan(0)
    }
  })
})

describe('generateTargetFile', () => {
  it('is the studio’s own document for any AI', () => {
    const file = generateTargetFile(agent(), 'generic')
    expect(file.content).toBe(generateAgentMarkdown(agent()))
    expect(file.path).toBe('revisor-de-codigo.md')
  })

  it('makes a Claude Code subagent with its name, the model alias and an allowed colour', () => {
    const file = generateTargetFile(agent(), 'claude-code')
    const fields = header(file.content)
    expect(file.path).toBe('.claude/agents/revisor-de-codigo.md')
    expect(fields?.name).toBe('revisor-de-codigo')
    expect(fields?.model).toBe('opus')
    expect(['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'cyan']).toContain(fields?.color)
    // The description is what it delegates on: the line, then what it is for.
    expect(fields?.description).toMatch(/^Revisa mudanças de código .*\. Use para revisar mudanças de código/)
  })

  it('names no Claude model for an agent on another company’s brain', () => {
    const file = generateTargetFile({ ...agent(), model: { vendor: 'openai', name: 'GPT-5.6 Sol' } }, 'claude-code')
    expect(header(file.content)?.model).toBeUndefined()
  })

  it('writes Codex an AGENTS.md without a header', () => {
    const file = generateTargetFile(agent(), 'codex')
    expect(file.path).toBe('AGENTS.md')
    expect(file.content.startsWith('# Revisor de Código\n')).toBe(true)
  })

  it('gives Gemini CLI only the fields its strict schema accepts', () => {
    const fields = header(generateTargetFile(agent(), 'gemini-cli').content)
    expect(Object.keys(fields ?? {})).toEqual(['name', 'description'])
    expect(fields?.name).toMatch(/^[a-z0-9-_]+$/)
  })

  it('gives Antigravity a tier, and only for a Gemini model', () => {
    expect(header(generateTargetFile(agent(), 'antigravity').content)?.model).toBeUndefined()
    const gemini = { ...agent(), model: { vendor: 'google', name: 'Gemini 3.1 Pro' } }
    expect(header(generateTargetFile(gemini, 'antigravity').content)?.model).toBe('pro')
    const flash = { ...agent(), model: { vendor: 'google', name: 'Gemini 3.8 Flash' } }
    expect(header(generateTargetFile(flash, 'antigravity').content)?.model).toBe('flash')
  })

  it('makes OpenCode a subagent named by its file, with a hex colour', () => {
    const file = generateTargetFile(agent(), 'opencode')
    const fields = header(file.content)
    expect(file.path).toBe('.opencode/agents/revisor-de-codigo.md')
    expect(fields?.name).toBeUndefined()
    expect(fields?.mode).toBe('subagent')
    expect(fields?.color).toMatch(/^"#[0-9A-F]{6}"$/)
  })

  it('makes Windsurf a rule the model turns on by its description', () => {
    const file = generateTargetFile(agent(), 'windsurf')
    expect(file.path).toBe('.devin/rules/revisor-de-codigo.md')
    expect(header(file.content)?.trigger).toBe('model_decision')
  })

  it('puts the Copilot agent where Copilot looks for it', () => {
    expect(generateTargetFile(agent(), 'copilot').path).toBe('.github/agents/revisor-de-codigo.agent.md')
    expect(generateTargetFile(agent(), 'cursor').path).toBe('.cursor/agents/revisor-de-codigo.md')
    expect(generateTargetFile(agent(), 'antigravity').path).toBe('.agents/agents/revisor-de-codigo.md')
  })

  it('says when a file is past what its tool reads', () => {
    const long = createEmptyAgent({
      name: 'Longo',
      knowledge: [{ id: 'k', order: 0, title: 'Tudo', content: 'x'.repeat(13000) }],
    })
    expect(generateTargetFile(long, 'windsurf').overLimit).toBe(true)
    expect(generateTargetFile(long, 'copilot').overLimit).toBe(false)
    expect(generateTargetFile(long, 'claude-code').overLimit).toBe(false)
  })
})
