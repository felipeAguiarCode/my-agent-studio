// @ts-check
/**
 * One file to take to the AI, adapted to the tool it is going to.
 *
 * The journey ends in a single Markdown file: the agent's document
 * (agent/markdown.js), in the agency-agents format. Coding tools read agent
 * files from different places and with different headers, so the finale lets
 * the user say which tool the file is for and makes the light changes that
 * tool needs: where it is saved and under what name, which frontmatter fields
 * it keeps, how its name is written, how the model is named, and whether there
 * is a frontmatter at all. The body is the same document everywhere.
 *
 * Every convention below comes from the tool's own documentation, checked on
 * 18 de novembro de 2026 (the `source` of each target). A tool whose schema is
 * strict, or whose docs do not say that unknown fields are ignored, gets only
 * the fields it documents: a header the tool refuses is worse than a header
 * with less in it.
 *
 * MANUTENÇÃO: estas convenções mudam. Confira as fontes e atualize
 * TARGETS_VERIFIED_ON junto.
 */

import { slugify } from '../lib/uuid.js'
import { emojiOrDefault } from '../data/emojis.js'
import {
  agentColor,
  agentDescription,
  agentVibe,
  clipText,
  generateAgentBody,
  joinBlocks,
  yamlValue,
} from './markdown.js'

/** When the conventions were last checked against each tool's docs. */
export const TARGETS_VERIFIED_ON = '18 de novembro de 2026'

/**
 * @typedef {'generic' | 'claude-code' | 'codex' | 'antigravity' | 'cursor' | 'copilot' | 'gemini-cli' | 'windsurf' | 'opencode'} TargetId
 */

/** @typedef {[key: string, value: string | null | undefined]} FrontmatterField */

/**
 * @typedef {Object} AgentTarget
 * @property {TargetId} id
 * @property {string} name
 * @property {string} mark Initials for its badge.
 * @property {string} color
 * @property {string} summary What changes in the file, in one line.
 * @property {(slug: string) => string} path Where the file goes, from the project root.
 * @property {string} invoke How to call the agent once the file is there.
 * @property {number} [limit] The most characters the tool reads from the file.
 * @property {string} [limitNote]
 * @property {((agent: import('./types.js').Agent, slug: string) => FrontmatterField[]) | null} frontmatter
 *   The header fields, in order; null for a file without a header.
 * @property {string} source
 */

/** The agency-agents colours, as the six-digit hex OpenCode asks for. */
const COLOR_HEX = Object.freeze({
  purple: '#8B5CF6',
  blue: '#3B82F6',
  green: '#22C55E',
  orange: '#F97316',
  pink: '#EC4899',
  cyan: '#06B6D4',
  yellow: '#EAB308',
  red: '#EF4444',
})

/**
 * What the tools that delegate on their own read to decide when to call the
 * agent: its line, then what it exists for.
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
function delegationDescription(agent) {
  const line = agent.description?.trim().replace(/[.!?…]+$/u, '')
  const objective = agent.objective.trim().replace(/[.!?…]+$/u, '')
  // Without its own line, the description already is the objective.
  if (!line || !objective) return agentDescription(agent)
  const purpose = clipText(`${objective.charAt(0).toLowerCase()}${objective.slice(1)}`, 220)
  return `${line}. Use para ${purpose}${purpose.endsWith('…') ? '' : '.'}`
}

/**
 * Claude Code names its models by alias; only an Anthropic model has one.
 * @param {import('./types.js').Agent} agent
 * @returns {string | null}
 */
function claudeModel(agent) {
  if (agent.model?.vendor !== 'anthropic') return null
  const match = /fable|opus|sonnet|haiku/i.exec(agent.model.name)
  return match ? match[0].toLowerCase() : null
}

/**
 * Antigravity takes a tier, not a model: Pro or Flash, from a Gemini model.
 * @param {import('./types.js').Agent} agent
 * @returns {string | null}
 */
function antigravityModel(agent) {
  if (agent.model?.vendor !== 'google') return null
  if (/\bpro\b/i.test(agent.model.name)) return 'pro'
  if (/flash/i.test(agent.model.name)) return 'flash'
  return null
}

/** @type {ReadonlyArray<AgentTarget>} */
export const AGENT_TARGETS = Object.freeze([
  {
    id: 'generic',
    name: 'Qualquer IA',
    mark: 'MD',
    color: '#5B4BDB',
    summary: 'O formato do agency-agents, completo: nome, descrição, cor, emoji e vibe.',
    path: (slug) => `${slug}.md`,
    invoke: 'Cole o conteúdo no chat da IA, ou guarde o arquivo no projeto e peça para ela ler.',
    frontmatter: (agent) => [
      ['name', yamlValue(agent.name.trim() || 'Agente sem nome')],
      ['description', yamlValue(agentDescription(agent))],
      ['color', agentColor(agent)],
      ['emoji', emojiOrDefault(agent.emoji)],
      ['vibe', agentVibe(agent) ? yamlValue(agentVibe(agent)) : null],
    ],
    source: 'github.com/msitarzewski/agency-agents',
  },
  {
    id: 'claude-code',
    name: 'Claude Code',
    mark: 'CC',
    color: '#C15F3C',
    summary: 'Subagente: nome em minúsculas com hífen, descrição que diz quando usar e o modelo pelo apelido.',
    path: (slug) => `.claude/agents/${slug}.md`,
    invoke: 'Ele delega sozinho pela descrição; ou peça "use o agente …", mencione @agent-… ou rode claude --agent ….',
    // Unknown keys are ignored without error, so the emoji and the vibe stay.
    frontmatter: (agent, slug) => [
      ['name', slug],
      ['description', yamlValue(delegationDescription(agent))],
      ['model', claudeModel(agent)],
      ['color', agentColor(agent)],
      ['emoji', emojiOrDefault(agent.emoji)],
      ['vibe', agentVibe(agent) ? yamlValue(agentVibe(agent)) : null],
    ],
    source: 'code.claude.com/docs/en/sub-agents',
  },
  {
    id: 'codex',
    name: 'Codex',
    mark: 'Cx',
    color: '#101010',
    summary: 'AGENTS.md na raiz do repositório, sem cabeçalho: o Codex lê Markdown puro.',
    path: () => 'AGENTS.md',
    invoke: 'O Codex carrega o AGENTS.md sozinho no começo de cada sessão naquele repositório.',
    limit: 32 * 1024,
    limitNote: 'O Codex lê até 32 KiB de AGENTS.md por padrão.',
    frontmatter: null,
    source: 'learn.chatgpt.com/docs/agent-configuration/agents-md',
  },
  {
    id: 'antigravity',
    name: 'Antigravity',
    mark: 'AG',
    color: '#3186FF',
    summary: 'Subagente: só nome, descrição e o modelo como pro ou flash, que é o que o Antigravity aceita.',
    path: (slug) => `.agents/agents/${slug}.md`,
    invoke: 'O planejador delega sozinho pela descrição; ou comece a mensagem com @….',
    frontmatter: (agent, slug) => [
      ['name', slug],
      ['description', yamlValue(delegationDescription(agent))],
      ['model', antigravityModel(agent)],
    ],
    source: 'antigravity.google/docs/subagents',
  },
  {
    id: 'cursor',
    name: 'Cursor',
    mark: 'Cu',
    color: '#1B1B1B',
    summary: 'Subagente: nome e descrição, os campos que o Cursor documenta.',
    path: (slug) => `.cursor/agents/${slug}.md`,
    invoke: 'Ele delega sozinho pela descrição; ou digite /… no prompt.',
    frontmatter: (agent, slug) => [
      ['name', slug],
      ['description', yamlValue(delegationDescription(agent))],
    ],
    source: 'cursor.com/docs/context/subagents',
  },
  {
    id: 'copilot',
    name: 'GitHub Copilot',
    mark: 'GH',
    color: '#24292F',
    summary: 'Agente personalizado em .agent.md: nome de exibição e descrição.',
    path: (slug) => `.github/agents/${slug}.agent.md`,
    invoke: 'Escolha o agente na lista do chat do Copilot (ou /agent na CLI); ele também pode ser chamado sozinho.',
    limit: 30000,
    limitNote: 'O Copilot lê até 30.000 caracteres do corpo do agente.',
    frontmatter: (agent) => [
      ['name', yamlValue(agent.name.trim() || 'Agente sem nome')],
      ['description', yamlValue(delegationDescription(agent))],
    ],
    source: 'code.visualstudio.com/docs/agents/reference/custom-agent-file-reference',
  },
  {
    id: 'gemini-cli',
    name: 'Gemini CLI',
    mark: 'Ge',
    color: '#1A73E8',
    summary: 'Subagente: só nome e descrição, porque o cabeçalho do Gemini CLI recusa qualquer campo a mais.',
    path: (slug) => `.gemini/agents/${slug}.md`,
    invoke: 'Ele delega sozinho pela descrição; ou comece a mensagem com @….',
    frontmatter: (agent, slug) => [
      ['name', slug],
      ['description', yamlValue(delegationDescription(agent))],
    ],
    source: 'geminicli.com/docs/core/subagents',
  },
  {
    id: 'windsurf',
    name: 'Windsurf (Devin Desktop)',
    mark: 'Ws',
    color: '#0B9A8D',
    summary: 'Regra que o modelo ativa pela descrição (trigger: model_decision).',
    path: (slug) => `.devin/rules/${slug}.md`,
    invoke: 'A regra entra sozinha quando o pedido combina com a descrição. A pasta antiga .windsurf/rules também é lida.',
    limit: 12000,
    limitNote: 'A documentação antiga do Windsurf limita cada regra a 12.000 caracteres.',
    frontmatter: (agent) => [
      ['trigger', 'model_decision'],
      ['description', yamlValue(delegationDescription(agent))],
    ],
    source: 'docs.devin.ai/desktop/cascade/memories',
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    mark: 'OC',
    color: '#211E1E',
    summary: 'Subagente: descrição, mode: subagent e a cor em hex. O nome vem do arquivo.',
    path: (slug) => `.opencode/agents/${slug}.md`,
    invoke: 'Peça ao agente principal: "use o subagente …".',
    frontmatter: (agent) => [
      ['description', yamlValue(delegationDescription(agent))],
      ['mode', 'subagent'],
      ['color', `"${COLOR_HEX[/** @type {keyof typeof COLOR_HEX} */ (agentColor(agent))] ?? COLOR_HEX.purple}"`],
    ],
    source: 'opencode.ai/docs/agents',
  },
])

/** @type {TargetId} */
export const DEFAULT_TARGET = 'generic'

/**
 * @param {string | undefined} id
 * @returns {AgentTarget}
 */
export function getTarget(id) {
  return AGENT_TARGETS.find((target) => target.id === id) ?? AGENT_TARGETS[0]
}

/**
 * @typedef {Object} TargetFile
 * @property {string} filename The file's own name, for the download.
 * @property {string} path Where it goes, from the project root.
 * @property {string} content
 * @property {number} size What the tool's limit counts: bytes for Codex,
 *   characters for the others.
 * @property {boolean} overLimit
 */

/**
 * The agent's single file for a tool.
 * @param {import('./types.js').Agent} agent
 * @param {TargetId} targetId
 * @returns {TargetFile}
 */
export function generateTargetFile(agent, targetId) {
  const target = getTarget(targetId)
  const slug = slugify(agent.name, 'meu-agente')
  const fields = target.frontmatter ? target.frontmatter(agent, slug).filter(([, value]) => value) : null
  const header = fields ? ['---', ...fields.map(([key, value]) => `${key}: ${value}`), '---'].join('\n') : ''
  const content = `${joinBlocks(header, generateAgentBody(agent))}\n`
  const path = target.path(slug)
  const size = target.id === 'codex' ? new TextEncoder().encode(content).length : content.length

  return {
    filename: path.split('/').pop() ?? path,
    path,
    content,
    size,
    overLimit: target.limit !== undefined && size > target.limit,
  }
}
