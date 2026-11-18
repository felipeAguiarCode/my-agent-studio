import { describe, expect, it } from 'vitest'
import {
  AGENT_COLORS,
  agentColor,
  generateAgentMarkdown,
  yamlValue,
  joinBlocks,
  knowledgeDocument,
  knowledgeSection,
  orderedRuleTexts,
} from '../../js/agent/markdown.js'
import { createAgentFromTemplate, createEmptyAgent } from '../../js/agent/defaults.js'

/** A fully configured agent, to exercise every section of the document. */
const createStarterAgent = () => createAgentFromTemplate('sales-email')

describe('joinBlocks', () => {
  it('separates blocks with a single blank line and drops empty ones', () => {
    expect(joinBlocks('a', '', 'b', null, false, 'c')).toBe('a\n\nb\n\nc')
  })
})

describe('orderedRuleTexts', () => {
  it('sorts by order and drops blank rules', () => {
    const agent = createEmptyAgent({
      guardRails: [
        { id: '1', text: 'terceira', order: 2 },
        { id: '2', text: '   ', order: 1 },
        { id: '3', text: 'primeira', order: 0 },
      ],
    })
    expect(orderedRuleTexts(agent)).toEqual(['primeira', 'terceira'])
  })
})

describe('generateAgentMarkdown', () => {
  it('opens with a frontmatter of name, description, color, emoji and vibe', () => {
    const markdown = generateAgentMarkdown(createStarterAgent())
    const header = markdown.slice(0, markdown.indexOf('\n---\n') + 5)

    expect(markdown.startsWith('---\nname: Redator de E-mails de Vendas\n')).toBe(true)
    expect(header).toContain('description: Escreve e revisa e-mails de prospecção que soam humanos.')
    expect(header).toMatch(new RegExp(`\\ncolor: (${AGENT_COLORS.join('|')})\\n`))
    expect(header).toContain('emoji: 📧')
    // The essence carries a colon, so it has to be quoted to stay valid YAML.
    expect(header).toContain('vibe: "Honestidade comercial: nunca prometer o que o produto não entrega."')
  })

  it('lays the body out section by section, each heading with its emoji', () => {
    const markdown = generateAgentMarkdown(createStarterAgent())

    // The name is the only H1, as in agency-agents; the emoji is in the header.
    expect(markdown).toContain('\n# Redator de E-mails de Vendas\n')
    expect(markdown.match(/^# /gm)).toHaveLength(1)
    expect(markdown).toContain(
      '\nVocê é **Redator de E-mails de Vendas**: escreve e revisa e-mails de prospecção que soam humanos. Existe para escrever e revisar e-mails'
    )
    const sections = [
      '## 🧠 Your Identity & Memory',
      '## 🎯 Your Core Mission',
      '- **Default requirement**:',
      '## 🚨 Critical Rules You Must Follow',
      '## 📋 Your Technical Deliverables',
      '### Ferramentas',
      '## 📚 Your Knowledge',
      '## 🔄 Your Workflow Process',
      '## 💭 Your Communication Style',
      '### Behavior',
      '## 🔄 Learning & Memory',
    ]
    let last = -1
    for (const section of sections) {
      const at = markdown.indexOf(section)
      expect(at, section).toBeGreaterThan(last)
      last = at
    }
    // Nothing closes the document but its last section.
    expect(markdown).not.toContain('Instructions Reference')
    expect(markdown).not.toMatch(/\n---\n\n[^\n]*$/)
  })

  it('renders human labels, not internal ids', () => {
    const markdown = generateAgentMarkdown(createStarterAgent())
    expect(markdown).toContain('- Tone: Consultivo, Direto, Profissional')
    expect(markdown).toContain('- Response Style: Claro e direto.')
    expect(markdown).not.toContain('clear-direct')
    expect(markdown).not.toContain('consultative')
  })

  it('lists the rules in their user-defined order, one numbered list with bold leads', () => {
    const markdown = generateAgentMarkdown(createStarterAgent())
    const first = markdown.indexOf('1. **Nunca invente números, cases ou resultados de clientes.**')
    const last = markdown.indexOf('**Pergunte o contexto do cliente antes de escrever, se ele não foi dado.**')
    expect(first).toBeGreaterThan(-1)
    expect(last).toBeGreaterThan(first)
    // What memory must never keep is a rule too, in the same list.
    const rules = markdown.slice(markdown.indexOf('## 🚨'), markdown.indexOf('## 📋'))
    expect(rules).toMatch(/\n\d+\. \*\*Memória:\*\* Nunca armazenar senhas\./)
    expect(rules).not.toContain('###')
  })

  it('bolds only the first sentence of a rule that has more than one', () => {
    const markdown = generateAgentMarkdown(
      createEmptyAgent({
        name: 'Regras',
        guardRails: [{ id: '1', text: 'Nunca invente dados. Se faltar, pergunte.', order: 0 }],
      })
    )
    expect(markdown).toContain('1. **Nunca invente dados.** Se faltar, pergunte.')
  })

  it('fills the identity, deliverables, workflow, voice and success sections from their fields', () => {
    const markdown = generateAgentMarkdown(
      createEmptyAgent({
        name: 'Completo',
        vibe: 'Calmo sob pressão.',
        experience: 'Anos de plantão.',
        deliverables: ['Resumo do incidente'],
        workflow: [
          { id: 'a', type: 'trigger', title: 'Alerta do monitoramento' },
          { id: 'b', type: 'step', title: 'Perguntar o que mudou' },
          { id: 'c', type: 'approval', title: 'Propor o rollback' },
          { id: 'd', type: 'output', title: 'Resumo do incidente' },
        ],
        phrases: ['O que mudou nos últimos dez minutos?'],
        successMetrics: ['O incidente fecha com causa conhecida'],
      })
    )

    expect(markdown).toContain('vibe: Calmo sob pressão.')
    expect(markdown).toContain('- **Experience**: Anos de plantão.')
    expect(markdown).toContain('## 📋 Your Technical Deliverables\n\n### Entregas\n\n- Resumo do incidente')
    // The flow is one numbered list with bold lead-ins, no Step headings.
    expect(markdown).toContain(
      [
        '## 🔄 Your Workflow Process',
        '',
        '1. **Trigger: Alerta do monitoramento**',
        '2. **Perguntar o que mudou**',
        '3. **Propor o rollback** (Approval): Pare e espere o OK de uma pessoa antes de seguir.',
        '4. **Output: Resumo do incidente**',
      ].join('\n')
    )
    expect(markdown).not.toContain('### Step')
    expect(markdown).toContain('- Example: "O que mudou nos últimos dez minutos?"')
    expect(markdown).toContain('## 🎯 Your Success Metrics\n\nVocê tem sucesso quando:\n\n- O incidente fecha com causa conhecida')
  })

  it('omits sections with nothing in them', () => {
    const agent = createEmptyAgent({ name: 'Vazio', guardRails: [], tools: [] })
    const markdown = generateAgentMarkdown(agent)

    expect(markdown).toContain('\n# Vazio\n')
    expect(markdown).not.toContain('Your Core Mission')
    expect(markdown).not.toContain('Default requirement')
    expect(markdown).not.toContain('### Ferramentas')
    expect(markdown).not.toContain('Technical Deliverables')
    expect(markdown).not.toContain('Workflow Process')
    expect(markdown).not.toContain('Success Metrics')
    expect(markdown).not.toContain('vibe:')
  })

  it('falls back to a placeholder title and description when the agent is unnamed', () => {
    const markdown = generateAgentMarkdown(createEmptyAgent())
    expect(markdown).toContain('name: Agente sem nome')
    expect(markdown).toContain('description: Agente criado no My Agent Studio.')
    expect(markdown).toContain('\n# Agente sem nome\n')
  })

  it('carries the emoji the user rolled in the frontmatter', () => {
    const markdown = generateAgentMarkdown(createEmptyAgent({ name: 'Raposa', emoji: '🦊' }))
    expect(markdown).toContain('emoji: 🦊')
  })

  it('keeps the colour stable for a given emoji', () => {
    const fox = createEmptyAgent({ emoji: '🦊' })
    expect(agentColor(fox)).toBe(agentColor(createEmptyAgent({ emoji: '🦊' })))
    expect(AGENT_COLORS).toContain(agentColor(fox))
  })

  it('quotes a frontmatter value only when YAML needs it', () => {
    expect(yamlValue('Escreve e-mails')).toBe('Escreve e-mails')
    expect(yamlValue('Regra: nunca mentir')).toBe('"Regra: nunca mentir"')
    expect(yamlValue('Diz "não"')).toBe('"Diz \\"não\\""')
    expect(yamlValue('- começa com hífen')).toBe('"- começa com hífen"')
  })

  it('describes sliders with a human band, never a bare number', () => {
    const markdown = generateAgentMarkdown(createStarterAgent())
    expect(markdown).toContain('| Criatividade | 60/100 | Experimental |')
    expect(markdown).toContain('| Precisão | 70/100 | Rigoroso |')
  })

  /**
   * "Has a terminal" and "may run commands without asking" are different
   * statements, and only the second one matters to whoever runs the agent.
   */
  it('states the permission of every tool, and keeps its care with the other rules', () => {
    const agent = createAgentFromTemplate('sales-email')
    const markdown = generateAgentMarkdown({
      ...agent,
      tools: agent.tools.map((tool) =>
        tool.id === 'web-search' ? { ...tool, rules: ['Citar a fonte'] } : tool
      ),
    })

    expect(markdown).toContain('| Ferramenta | Para quê | Permissão |')
    expect(markdown).toMatch(/\| \*\*Web Search\*\* \| [^|]+ \| usa sem pedir confirmação \|/)
    expect(markdown).toMatch(/\| \*\*Email\*\* \| [^|]+ \| pergunta antes de usar \|/)

    // The care a tool asks for is a rule, so it is listed with the rules.
    const rules = markdown.slice(markdown.indexOf('## 🚨'), markdown.indexOf('## 📋'))
    expect(rules).toMatch(/\n\d+\. \*\*Ao usar Web Search:\*\* Citar a fonte/)
  })

  it('uses the permission the user chose over the catalogue default', () => {
    const agent = createAgentFromTemplate('sales-email')
    const markdown = generateAgentMarkdown({
      ...agent,
      tools: agent.tools.map((tool) =>
        tool.id === 'web-search' ? { ...tool, permission: 'read-only' } : tool
      ),
    })

    expect(markdown).toMatch(/\| \*\*Web Search\*\* \| [^|]+ \| somente leitura \|/)
  })

  it('describes a custom tool with the name and purpose the user gave it', () => {
    const agent = createEmptyAgent({ name: 'Com MCP' })
    const markdown = generateAgentMarkdown({
      ...agent,
      tools: [
        ...agent.tools,
        {
          id: 'custom-mcp-do-time',
          name: 'MCP do time',
          enabled: true,
          custom: true,
          permission: 'ask',
          purpose: 'Consultar o catálogo interno.',
        },
      ],
    })

    expect(markdown).toContain('| **MCP do time** | Consultar o catálogo interno. | pergunta antes de usar |')
  })

  it('never leaves more than one blank line between blocks', () => {
    expect(generateAgentMarkdown(createStarterAgent())).not.toMatch(/\n{3}/)
  })

  it('is a pure function of the agent', () => {
    const agent = createStarterAgent()
    expect(generateAgentMarkdown(agent)).toBe(generateAgentMarkdown(structuredClone(agent)))
  })

  it('treats user text as literal content, never as structure', () => {
    // A rule containing Markdown syntax must not become a heading.
    const agent = createEmptyAgent({
      name: 'Teste',
      objective: 'Objetivo',
      guardRails: [{ id: '1', text: '# Isto não é um título', order: 0 }],
    })
    expect(generateAgentMarkdown(agent)).toContain('1. **# Isto não é um título**')
    expect(generateAgentMarkdown(agent)).not.toMatch(/^# Isto/m)
  })
})

describe('knowledgeSection', () => {
  /**
   * @param {Array<{ title: string, content: string, order?: number }>} docs
   * @returns {import('../../js/agent/types.js').Agent}
   */
  const withKnowledge = (docs) =>
    createEmptyAgent({
      name: 'Teste',
      objective: 'Objetivo',
      knowledge: docs.map((doc, index) => ({
        id: String(index),
        order: doc.order ?? index,
        title: doc.title,
        content: doc.content,
      })),
    })

  it('emits nothing at all when there is no knowledge', () => {
    expect(knowledgeSection(createStarterAgent())).not.toBe('')
    expect(knowledgeSection(createEmptyAgent())).toBe('')
    expect(generateAgentMarkdown(createEmptyAgent())).not.toContain('Your Knowledge')
  })

  it('lists documents in their own order, under one heading', () => {
    const section = knowledgeSection(
      withKnowledge([
        { title: 'Segunda', content: 'Depois.', order: 1 },
        { title: 'Primeira', content: 'Antes.', order: 0 },
      ])
    )
    expect(section.split('\n').filter((line) => line.startsWith('#'))).toEqual([
      '## Knowledge',
      '### Primeira',
      '### Segunda',
    ])
  })

  it('drops a document with no title or no content', () => {
    expect(
      knowledgeSection(
        withKnowledge([
          { title: '   ', content: 'Órfão.' },
          { title: 'Sem corpo', content: '  ' },
        ])
      )
    ).toBe('')
  })

  it('pushes a document own headings below the heading that holds it', () => {
    const section = knowledgeSection(
      withKnowledge([{ title: 'Guia', content: '# Outro título\n\n## Sub\n\nTexto.' }])
    )
    expect(section.split('\n').filter((line) => line.startsWith('#'))).toEqual([
      '## Knowledge',
      '### Guia',
      '#### Outro título',
      '##### Sub',
    ])
  })

  it('folds away a title the document repeats, without skipping a level', () => {
    const section = knowledgeSection(
      withKnowledge([{ title: 'Guia', content: '# Guia\n\n## Sempre\n\n- Um.' }])
    )
    expect(section.split('\n').filter((line) => line.startsWith('#'))).toEqual([
      '## Knowledge',
      '### Guia',
      '#### Sempre',
    ])
  })

  it('re-levels for a standalone document too', () => {
    const [doc] = withKnowledge([{ title: 'Guia', content: '# Guia\n\n## Sempre\n\n- Um.' }])
      .knowledge
    expect(knowledgeDocument(doc, 1).split('\n').filter((line) => line.startsWith('#'))).toEqual([
      '# Guia',
      '## Sempre',
    ])
  })

  it('leaves a hash inside a fenced block alone', () => {
    const section = knowledgeSection(
      withKnowledge([{ title: 'Guia', content: '```sh\n# não é título\n```\n\n## Real' }])
    )
    expect(section).toContain('# não é título')
    expect(section).toContain('#### Real')
  })

  it('never pushes a heading past h6', () => {
    const section = knowledgeSection(
      withKnowledge([{ title: 'Guia', content: '###### Fundo do poço\n\nTexto.' }])
    )
    expect(section).toContain('###### Fundo do poço')
    expect(section).not.toMatch(/^#{7}/m)
  })

  it('sits between tools and the communication style in the full document', () => {
    const markdown = generateAgentMarkdown(createStarterAgent())
    expect(markdown.indexOf('## 🛠️ Your Tools')).toBeLessThan(markdown.indexOf('## 📚 Your Knowledge'))
    expect(markdown.indexOf('## 📚 Your Knowledge')).toBeLessThan(
      markdown.indexOf('## 💭 Your Communication Style')
    )
  })
})
