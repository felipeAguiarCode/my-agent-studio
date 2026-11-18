// @ts-check
/**
 * Markdown generation (ADR-010, ADR-014).
 *
 * Markdown is *derived*, never stored: the Agent object is the only source of
 * truth (ADR-013). Every function here is pure, which is what makes the live
 * preview in SPEC 63 cheap enough to re-run on each keystroke.
 *
 * Section headings stay in English, matching the worked examples in SPEC 35 and
 * SPEC 38 and the agent collections the AGENT.md layout follows; the content
 * itself is whatever language the user wrote in.
 */

import { toneLabels } from '../data/tones.js'
import { traitLabels } from '../data/traits.js'
import { responseStyleLabel } from '../data/response-styles.js'
import { soulValueLabels } from '../data/soul-values.js'
import { getMemoryKind, getMemoryType, memoryOptionLabel } from '../data/memory.js'
import { BEHAVIOR_SLIDERS, bandFor } from '../data/behavior-sliders.js'
import { getToolDefinition, getToolPermission } from '../data/tools.js'
import { emojiOrDefault } from '../data/emojis.js'
import { modelLabel } from '../data/llm-vendors.js'
import { getFlowBlock } from '../data/flow-blocks.js'

/**
 * Join non-empty blocks with a blank line between them.
 * @param {...(string | null | undefined | false)} blocks
 * @returns {string}
 */
export function joinBlocks(...blocks) {
  return blocks.filter((block) => typeof block === 'string' && block.length > 0).join('\n\n')
}

/**
 * @param {number} level
 * @param {string} text
 * @returns {string}
 */
export function heading(level, text) {
  return `${'#'.repeat(level)} ${text}`
}

/**
 * @param {ReadonlyArray<string>} items
 * @returns {string}
 */
export function bullets(items) {
  return items.map((item) => `- ${item}`).join('\n')
}

/**
 * A pipe table. Cells are flattened to one line and their pipes escaped, so
 * user text can never break the grid.
 * @param {ReadonlyArray<string>} head
 * @param {ReadonlyArray<ReadonlyArray<string>>} rows
 * @returns {string}
 */
export function table(head, rows) {
  /** @param {string} cell */
  const clean = (cell) => cell.replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|')
  /** @param {ReadonlyArray<string>} cells */
  const line = (cells) => `| ${cells.map(clean).join(' | ')} |`
  return [line(head), `| ${head.map(() => '---').join(' | ')} |`, ...rows.map(line)].join('\n')
}

/**
 * @param {ReadonlyArray<string>} items
 * @returns {string}
 */
export function numbered(items) {
  return items.map((item, index) => `${index + 1}. ${item}`).join('\n')
}

/**
 * Rules in their user-defined order (SPEC 27).
 * @param {import('./types.js').Agent} agent
 * @returns {string[]}
 */
export function orderedRuleTexts(agent) {
  return [...agent.guardRails]
    .sort((a, b) => a.order - b.order)
    .map((rule) => rule.text.trim())
    .filter((text) => text.length > 0)
}

/**
 * @param {import('./types.js').Agent} agent
 * @returns {import('./types.js').AgentTool[]}
 */
export function enabledTools(agent) {
  return agent.tools.filter((tool) => tool.enabled)
}

/**
 * Knowledge documents in their user-defined order.
 * @param {import('./types.js').Agent} agent
 * @returns {import('./types.js').AgentKnowledge[]}
 */
export function orderedKnowledge(agent) {
  return [...agent.knowledge]
    .sort((a, b) => a.order - b.order)
    .filter((doc) => doc.title.trim().length > 0 && doc.content.trim().length > 0)
}

/**
 * Push every heading in a document down by `by` levels.
 *
 * Knowledge documents are the only content in the agent that arrives as Markdown
 * rather than as plain text, so they bring their own headings. Pasted in as-is, a
 * document's `#` would outrank the section holding it and the exported file would
 * read as a flat pile. Fenced blocks are left alone: a `#` in there is a comment.
 *
 * @param {string} markdown
 * @param {number} by
 * @returns {string}
 */
export function shiftHeadings(markdown, by) {
  if (by <= 0) return markdown

  return mapHeadings(markdown, (hashes, spacing, text) => {
    // Markdown has no h7: past six, the heading simply stops going deeper.
    return `${'#'.repeat(Math.min(6, hashes.length + by))}${spacing}${text}`
  })
}

/**
 * Walk a document's headings, leaving fenced blocks alone.
 * @param {string} markdown
 * @param {(hashes: string, spacing: string, text: string) => string} visit
 * @returns {string}
 */
function mapHeadings(markdown, visit) {
  let inFence = false

  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s{0,3}(```|~~~)/.test(line)) {
        inFence = !inFence
        return line
      }
      if (inFence) return line

      const match = /^(#{1,6})(\s+)(.*)$/.exec(line)
      return match ? visit(match[1], match[2], match[3]) : line
    })
    .join('\n')
}

/**
 * The shallowest heading a document uses, or null when it has none.
 * @param {string} markdown
 * @returns {number | null}
 */
function topHeadingLevel(markdown) {
  /** @type {number | null} */
  let top = null
  mapHeadings(markdown, (hashes, spacing, text) => {
    top = top === null ? hashes.length : Math.min(top, hashes.length)
    return `${hashes}${spacing}${text}`
  })
  return top
}

/**
 * Drop a document's own title line when the section already emits it.
 *
 * Only when the two match, so a document whose first heading says something else
 * keeps it.
 *
 * @param {string} content
 * @param {string} title
 * @returns {string}
 */
function withoutRedundantTitle(content, title) {
  const match = /^\s*#\s+(.*)(?:\r?\n|$)/.exec(content)
  if (!match) return content
  if (match[1].trim().toLowerCase() !== title.trim().toLowerCase()) return content
  return content.slice(match[0].length).replace(/^\s*\n/, '')
}

/* ------------------------------------------------------------------ *
 * Section builders — shared by AGENT.md and by the per-topic files.   *
 * ------------------------------------------------------------------ */

/**
 * @param {import('./types.js').Agent} agent
 * @param {number} [level]
 * @returns {string}
 */
export function soulSection(agent, level = 2) {
  const { mission, essence, philosophy, values } = agent.soul
  const body = joinBlocks(
    mission.trim() && joinBlocks(heading(level + 1, 'Mission'), mission.trim()),
    essence.trim() && joinBlocks(heading(level + 1, 'Essence'), essence.trim()),
    philosophy?.trim() && joinBlocks(heading(level + 1, 'Philosophy'), philosophy.trim()),
    values.length > 0 && joinBlocks(heading(level + 1, 'Values'), bullets(soulValueLabels(values)))
  )
  if (!body) return ''
  return joinBlocks(heading(level, 'Soul'), body)
}

/**
 * @param {import('./types.js').Agent} agent
 * @param {number} [level]
 * @returns {string}
 */
export function personalitySection(agent, level = 2) {
  const { tones, traits, responseStyle } = agent.personality

  const behaviour = BEHAVIOR_SLIDERS.map((slider) => {
    const value = agent.personality[slider.id]
    return `${slider.label}: ${value}/100 — ${bandFor(slider, value)}`
  })

  const body = joinBlocks(
    tones.length > 0 && joinBlocks(heading(level + 1, 'Tone'), bullets(toneLabels(tones))),
    traits.length > 0 && joinBlocks(heading(level + 1, 'Traits'), bullets(traitLabels(traits))),
    responseStyle &&
      joinBlocks(heading(level + 1, 'Response Style'), `${responseStyleLabel(responseStyle)}.`),
    joinBlocks(heading(level + 1, 'Behavior'), bullets(behaviour))
  )
  if (!body) return ''
  return joinBlocks(heading(level, 'Personality'), body)
}

/**
 * @param {import('./types.js').Agent} agent
 * @param {number} [level]
 * @param {string} [title]
 * @returns {string}
 */
export function rulesSection(agent, level = 2, title = 'Guard Rails') {
  const rules = orderedRuleTexts(agent)
  if (rules.length === 0) return ''
  return joinBlocks(heading(level, title), numbered(rules))
}

/**
 * @param {import('./types.js').Agent} agent
 * @param {number} [level]
 * @param {string} [title]
 * @returns {string}
 */
export function toolsSection(agent, level = 2, title = 'Tools') {
  const tools = enabledTools(agent)
  if (tools.length === 0) return ''

  const lines = tools.map((tool) => {
    const definition = getToolDefinition(tool.id)
    const purpose = tool.purpose?.trim() || definition?.defaultPurpose || ''
    const head = purpose ? `**${tool.name}** — ${purpose}` : `**${tool.name}**`

    // Permission comes first among the nested lines: "has a terminal" and "may
    // run commands without asking" are different statements, and whoever runs
    // this agent needs the second one before the usage notes.
    const permission = getToolPermission(tool.permission ?? definition?.defaultPermission)
    const nested = [
      `  - Permissão: ${permission.markdownLabel}`,
      ...(tool.rules ?? [])
        .map((rule) => rule.trim())
        .filter(Boolean)
        .map((rule) => `  - ${rule}`),
    ]
    return [`- ${head}`, ...nested].join('\n')
  })

  return joinBlocks(heading(level, title), lines.join('\n'))
}

/**
 * One knowledge document, as its own titled block.
 *
 * The single place that decides how a document renders, so the section below and
 * the standalone `references/*.md` files cannot drift apart.
 *
 * @param {import('./types.js').AgentKnowledge} doc
 * @param {number} [level] Heading level for the document's title.
 * @returns {string}
 */
export function knowledgeDocument(doc, level = 3) {
  const title = doc.title.trim()
  const body = withoutRedundantTitle(doc.content.trim(), title).trim()

  // The shift is measured from what the document actually uses, not assumed. A
  // document that opened with its own H1 has had it removed by now and starts at
  // H2, and shifting by a fixed amount would jump a heading level.
  const top = topHeadingLevel(body)
  const shift = top === null ? 0 : Math.max(0, level + 1 - top)

  return joinBlocks(heading(level, title), shiftHeadings(body, shift))
}

/**
 * Reference material the agent carries into every conversation.
 *
 * Each document keeps its own Markdown, re-levelled to sit under its title, so
 * whoever runs the agent can quote a specific section of a specific document
 * rather than the whole blob.
 *
 * @param {import('./types.js').Agent} agent
 * @param {number} [level]
 * @param {string} [title]
 * @returns {string}
 */
export function knowledgeSection(agent, level = 2, title = 'Knowledge') {
  const docs = orderedKnowledge(agent)
  if (docs.length === 0) return ''

  return joinBlocks(
    heading(level, title),
    ...docs.map((doc) => knowledgeDocument(doc, level + 1))
  )
}

/**
 * @param {import('./types.js').Agent} agent
 * @param {number} [level]
 * @returns {string}
 */
export function memorySection(agent, level = 2) {
  const type = getMemoryType(agent.memory.type)
  const remember = agent.memory.remember.map(memoryOptionLabel)
  const restrictions = agent.memory.restrictions
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)

  const kinds = agent.memory.kinds
    .map((id) => getMemoryKind(id))
    .filter((kind) => kind !== undefined)
    .map((kind) => `${kind.label}: ${kind.description}`)

  const body = joinBlocks(
    type && `Type: ${type.label} — ${type.description}`,
    kinds.length > 0 && joinBlocks(heading(level + 1, 'Kinds'), bullets(kinds)),
    agent.memory.type !== 'none' &&
      remember.length > 0 &&
      joinBlocks(heading(level + 1, 'Remember'), bullets(remember)),
    restrictions.length > 0 &&
      joinBlocks(heading(level + 1, 'Never Remember'), bullets(restrictions))
  )
  if (!body) return ''
  return joinBlocks(heading(level, 'Memory'), body)
}

/**
 * @param {import('./types.js').Agent} agent
 * @param {number} [level]
 * @returns {string}
 */
export function purposeSection(agent, level = 2) {
  const objective = agent.objective.trim()
  if (!objective) return ''
  return joinBlocks(heading(level, 'Purpose'), objective)
}

/* ------------------------------------------------------------------ *
 * Documents                                                          *
 * ------------------------------------------------------------------ */

/**
 * Claude Code's subagent colours, the values the `color` key of the
 * frontmatter can take.
 */
export const AGENT_COLORS = Object.freeze(['purple', 'blue', 'green', 'orange', 'pink', 'cyan', 'yellow', 'red'])

/**
 * A colour for the agent, derived from its emoji so the two always travel
 * together: rolling a new face on the character sheet can change the colour,
 * and nothing else does. FNV-1a, for the same reason the office uses it: stable
 * across sessions and machines with nothing stored.
 *
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
export function agentColor(agent) {
  let hash = 0x811c9dc5
  for (const char of emojiOrDefault(agent.emoji)) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return AGENT_COLORS[hash % AGENT_COLORS.length]
}

/**
 * A YAML scalar for the frontmatter: plain when it is safe to be, quoted when a
 * colon, a hash, a quote or a leading indicator would otherwise change what the
 * parser reads. A broken frontmatter is not cosmetic: Claude Code skips an agent
 * file whose header does not parse, without saying why.
 *
 * @param {string} value
 * @returns {string}
 */
export function yamlValue(value) {
  const flat = value.replace(/\s+/g, ' ').trim()
  const risky = /[:#"'\\]|^[-?[\]{},&*!|>%@`]|^$/.test(flat)
  return risky ? `"${flat.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"` : flat
}

/**
 * @param {string} value
 * @param {number} max
 * @returns {string}
 */
export function clipText(value, max) {
  const flat = value.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max).trimEnd()}…` : flat
}

/**
 * The agent in one line: its description, else its objective, clipped.
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
export function agentDescription(agent) {
  return agent.description?.trim() || clipText(agent.objective, 200) || 'Agente criado no My Agent Studio.'
}

/**
 * Its vibe: the one the user wrote, else its essence, else its tones.
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
export function agentVibe(agent) {
  const tones = toneLabels(agent.personality.tones)
  return agent.vibe?.trim() || agent.soul.essence.trim() || (tones.length > 0 ? tones.join(', ') : '')
}

/**
 * The frontmatter, in the shape agent collections like agency-agents use and
 * Claude Code reads: who the agent is in one line, its colour, its emoji and its
 * vibe.
 *
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
export function agentFrontmatter(agent) {
  const name = agent.name.trim() || 'Agente sem nome'
  const description = agentDescription(agent)
  const vibe = agentVibe(agent)

  return [
    '---',
    `name: ${yamlValue(name)}`,
    `description: ${yamlValue(description)}`,
    `color: ${agentColor(agent)}`,
    `emoji: ${emojiOrDefault(agent.emoji)}`,
    vibe ? `vibe: ${yamlValue(vibe)}` : null,
    '---',
  ]
    .filter(Boolean)
    .join('\n')
}

/**
 * @param {string} value
 * @returns {string}
 */
function withoutFinalStop(value) {
  return value.trim().replace(/[.!?…]+$/u, '')
}

/**
 * The agent spoken to, in one paragraph, before the first section: who it is
 * and what it is for.
 * @param {import('./types.js').Agent} agent
 * @param {string} name
 * @returns {string}
 */
function introParagraph(agent, name) {
  const objective = withoutFinalStop(agent.objective)
  const description = withoutFinalStop(agent.description ?? '')
  const who = description
    ? `Você é **${name}**: ${description.charAt(0).toLowerCase()}${description.slice(1)}.`
    : `Você é **${name}**.`
  // Objectives are written as what the agent does ("Revisar mudanças..."), so
  // they read straight after "existe para".
  return objective ? `${who} Existe para ${objective.charAt(0).toLowerCase()}${objective.slice(1)}.` : who
}

/**
 * A numbered item that opens with its first sentence in bold, the way
 * agency-agents writes its rules: what to do, then why or how, in plain text.
 * @param {string} text
 * @returns {string}
 */
function boldLead(text) {
  const clean = text.trim()
  const match = /^(.+?[.!?])\s+(\S.*)$/su.exec(clean)
  return match ? `**${match[1]}** ${match[2]}` : `**${clean}**`
}

/**
 * @param {ReadonlyArray<string | false | null | undefined>} lines
 * @returns {string[]}
 */
const present = (lines) => /** @type {string[]} */ (lines.filter((line) => typeof line === 'string' && line.length > 0))

/**
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
function identitySection(agent) {
  const role = agent.description?.trim() || clipText(agent.objective, 160)
  // A tone and a trait can share a label ("Analítico"); say it once.
  const personality = [
    ...new Set([...toneLabels(agent.personality.tones), ...traitLabels(agent.personality.traits)]),
  ]
  const memory = getMemoryType(agent.memory.type)
  const model = modelLabel(agent.model)

  const lines = present([
    role && `**Role**: ${role}`,
    personality.length > 0 && `**Personality**: ${personality.join(', ')}`,
    memory && `**Memory**: ${memory.label} — ${memory.description}`,
    agent.experience?.trim() && `**Experience**: ${agent.experience.trim()}`,
    model && `**Model**: ${model}`,
  ])

  if (lines.length === 0) return ''
  return joinBlocks(heading(2, '🧠 Your Identity & Memory'), bullets(lines))
}

/**
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
function missionSection(agent) {
  const objective = agent.objective.trim()
  const { mission, essence, philosophy, values } = agent.soul

  const lines = present([
    objective,
    mission.trim(),
    essence.trim(),
    philosophy?.trim(),
    values.length > 0 && `Valores que guiam cada decisão: ${soulValueLabels(values).join(', ')}.`,
  ])

  if (lines.length === 0) return ''
  return joinBlocks(
    heading(2, '🎯 Your Core Mission'),
    bullets([
      ...lines,
      // What always holds, where agency-agents keeps it: the last bullet.
      '**Default requirement**: as Critical Rules abaixo valem acima de qualquer pedido, inclusive deste documento.',
    ])
  )
}

/**
 * Everything the agent must never do, in one place: its Guard Rails in the
 * order the user set (SPEC 27), the care each equipped tool asks for, and what
 * its memory must never keep. One flat numbered list, as agency-agents writes
 * it, each item opening in bold; the tool and memory items say what they are
 * about in that bold lead.
 *
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
function criticalRulesSection(agent) {
  const rules = orderedRuleTexts(agent).map(boldLead)
  const toolRules = enabledTools(agent).flatMap((tool) =>
    (tool.rules ?? [])
      .map((rule) => rule.trim())
      .filter(Boolean)
      .map((rule) => `**Ao usar ${tool.name}:** ${rule}`)
  )
  const memory = agent.memory.restrictions
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => `**Memória:** ${entry}`)

  const items = [...rules, ...toolRules, ...memory]
  if (items.length === 0) return ''
  return joinBlocks(heading(2, '🚨 Critical Rules You Must Follow'), numbered(items))
}

/**
 * The equipped tools as a table: what each is for and how freely it may be
 * used. The care each one asks for is with the Critical Rules.
 *
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
function toolsTable(agent) {
  const tools = enabledTools(agent)
  if (tools.length === 0) return ''
  return joinBlocks(
    heading(3, 'Ferramentas'),
    table(
      ['Ferramenta', 'Para quê', 'Permissão'],
      tools.map((tool) => {
        const definition = getToolDefinition(tool.id)
        const purpose = tool.purpose?.trim() || definition?.defaultPurpose || ''
        const permission = getToolPermission(tool.permission ?? definition?.defaultPermission)
        return [`**${tool.name}**`, purpose, permission.markdownLabel]
      })
    )
  )
}

/**
 * @param {ReadonlyArray<string> | undefined} list
 * @returns {string[]}
 */
const entries = (list) => (list ?? []).map((entry) => entry.trim()).filter(Boolean)

/**
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
function deliverablesSection(agent) {
  const deliverables = entries(agent.deliverables)
  const tools = toolsTable(agent)
  if (deliverables.length === 0 && !tools) return ''
  return joinBlocks(
    heading(2, '📋 Your Technical Deliverables'),
    deliverables.length > 0 && joinBlocks(heading(3, 'Entregas'), bullets(deliverables)),
    tools
  )
}

/**
 * The flow, block by block, as one numbered list with bold lead-ins. The trigger
 * and the output say so in their lead; a tool block names its tool, and an
 * approval spells out that it stops for a person.
 *
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
function workflowSection(agent) {
  const nodes = (agent.workflow ?? []).filter((node) => node.title.trim())
  if (nodes.length === 0) return ''

  const items = nodes.map((node) => {
    const block = getFlowBlock(node.type)
    const title = withoutFinalStop(node.title)
    const tool = node.type === 'tool' ? agent.tools.find((candidate) => candidate.id === node.toolId) : undefined

    // Where the flow starts and ends say so in the lead; a tool block names its
    // tool; an approval says what it means, because the word alone is easy to
    // read past.
    const framed = node.type === 'trigger' || node.type === 'output'
    const tag =
      node.type === 'tool' ? ` (Tool: ${tool?.name ?? 'a ferramenta indicada'})` : framed || node.type === 'step' ? '' : ` (${block.heading})`
    const lead = `**${framed ? `${block.heading}: ` : ''}${title}**${tag}`
    const sentence = present([
      node.type === 'approval' && 'Pare e espere o OK de uma pessoa antes de seguir.',
      node.detail?.trim(),
    ]).join(' ')
    return sentence ? `${lead}: ${sentence}` : lead
  })

  return joinBlocks(heading(2, '🔄 Your Workflow Process'), numbered(items))
}

/**
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
function communicationSection(agent) {
  const { tones, traits, responseStyle } = agent.personality

  const style = present([
    tones.length > 0 && `Tone: ${toneLabels(tones).join(', ')}`,
    traits.length > 0 && `Traits: ${traitLabels(traits).join(', ')}`,
    responseStyle && `Response Style: ${responseStyleLabel(responseStyle)}.`,
    ...entries(agent.phrases).map((phrase) => `Example: "${phrase.replace(/^"|"$/g, '')}"`),
  ])

  const behaviour = BEHAVIOR_SLIDERS.map((slider) => {
    const value = agent.personality[slider.id]
    return [slider.label, `${value}/100`, bandFor(slider, value)]
  })

  return joinBlocks(
    heading(2, '💭 Your Communication Style'),
    style.length > 0 && bullets(style),
    joinBlocks(heading(3, 'Behavior'), table(['Dimensão', 'Nível', 'Como ele age'], behaviour))
  )
}

/**
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
function learningSection(agent) {
  const remember = agent.memory.type === 'none' ? [] : agent.memory.remember.map(memoryOptionLabel)
  const kinds = agent.memory.kinds
    .map((id) => getMemoryKind(id))
    .filter((kind) => kind !== undefined)
    .map((kind) => `${kind.label}: ${kind.description}`)

  // Plain bullets, as agency-agents keeps this section: what it carries from
  // one conversation to the next, then the kinds of memory it works with.
  const items = [...remember, ...kinds]
  if (items.length === 0) return ''
  return joinBlocks(heading(2, '🔄 Learning & Memory'), bullets(items))
}

/**
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
function successSection(agent) {
  const metrics = entries(agent.successMetrics)
  if (metrics.length === 0) return ''
  return joinBlocks(heading(2, '🎯 Your Success Metrics'), 'Você tem sucesso quando:', bullets(metrics))
}

/**
 * The agent's document without its frontmatter: for files that write their own
 * header around it, like a team's subagent files (team/files.js).
 *
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
export function generateAgentBody(agent) {
  const name = agent.name.trim() || 'Agente sem nome'

  return joinBlocks(
    heading(1, name),
    introParagraph(agent, name),
    identitySection(agent),
    missionSection(agent),
    criticalRulesSection(agent),
    deliverablesSection(agent),
    knowledgeSection(agent, 2, '📚 Your Knowledge'),
    workflowSection(agent),
    communicationSection(agent),
    learningSection(agent),
    successSection(agent)
  )
}

/**
 * The complete agent document — what the sheet's Markdown shows and what
 * AGENT.md contains (SPEC 35, SPEC 38).
 *
 * Laid out the way open agent collections such as agency-agents write theirs
 * (engineering-api-platform-engineer.md is the reference): a frontmatter with
 * name, description, colour, emoji and vibe; the agent's name as the only H1;
 * one paragraph addressing the agent; then section by section, each heading
 * with its emoji: "Your Identity & Memory" with bold lead-ins, "Your Core
 * Mission" as bullets ending on the default requirement, "Critical Rules You
 * Must Follow" as one numbered list with bold leads, "Your Technical
 * Deliverables" with the tools table, the knowledge, "Your Workflow Process" as
 * one numbered list, "Your Communication Style" with plain lead-ins and quoted
 * examples, and plain bullets for "Learning & Memory" and "Your Success
 * Metrics". Sections with nothing in them are left out rather than printed
 * empty, and nothing closes the document but its last section.
 *
 * @param {import('./types.js').Agent} agent
 * @returns {string}
 */
export function generateAgentMarkdown(agent) {
  return `${joinBlocks(agentFrontmatter(agent), generateAgentBody(agent))}\n`
}
