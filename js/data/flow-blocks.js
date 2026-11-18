// @ts-check
/**
 * The blocks of the agent's step-by-step flow (components/flow-editor.js).
 *
 * In the spirit of node editors like n8n, kept small: what sets the agent off,
 * the steps it takes, the tools it reaches for, the decisions that change its
 * path, the points where a person has to say yes, what it remembers, and what
 * it hands over at the end. Each block is a title and an optional detail; a
 * trigger also offers the usual ways to start, and a tool block points at one
 * of the tools the agent has equipped.
 *
 * The flow is documentation, like everything the studio exports: it describes
 * how the agent works for whoever runs it, it does not run anything itself.
 */

/**
 * @typedef {import('../agent/types.js').FlowNodeType} FlowNodeType
 */

/**
 * @typedef {Object} FlowBlock
 * @property {FlowNodeType} type
 * @property {string} label    Shown on the picker and on the node.
 * @property {string} heading  How the AGENT.md names it, in English like the
 *   rest of its headings.
 * @property {import('../icons.js').IconName} icon
 * @property {string} description What the block is for, one line.
 * @property {string} title    The title a new block starts with.
 * @property {ReadonlyArray<string>} [presets] One-click titles (the triggers).
 */

/** @type {ReadonlyArray<FlowBlock>} */
export const FLOW_BLOCKS = Object.freeze([
  {
    type: 'trigger',
    label: 'Gatilho',
    heading: 'Trigger',
    icon: 'zap',
    description: 'O que faz ele começar.',
    title: 'Mensagem no chat',
    presets: [
      'Mensagem no chat',
      'Agenda (toda segunda às 9h)',
      'Webhook recebido',
      'Evento em outra ferramenta',
      'Acionado manualmente',
    ],
  },
  {
    type: 'step',
    label: 'Etapa',
    heading: 'Step',
    icon: 'list-ordered',
    description: 'Uma coisa que ele faz, nesta ordem.',
    title: 'Nova etapa',
  },
  {
    type: 'tool',
    label: 'Ferramenta',
    heading: 'Tool',
    icon: 'wrench',
    description: 'Usar uma das ferramentas equipadas.',
    title: 'Usar uma ferramenta',
  },
  {
    type: 'condition',
    label: 'Condição',
    heading: 'Condition',
    icon: 'filter',
    description: 'Um "se" que muda o caminho.',
    title: 'Se faltar informação, perguntar antes de seguir',
  },
  {
    type: 'approval',
    label: 'Aprovação',
    heading: 'Approval',
    icon: 'shield-check',
    description: 'Parar e pedir o OK de uma pessoa.',
    title: 'Pedir aprovação antes de executar',
  },
  {
    type: 'memory',
    label: 'Memória',
    heading: 'Memory',
    icon: 'brain',
    description: 'Consultar ou guardar algo para depois.',
    title: 'Registrar o que foi decidido',
  },
  {
    type: 'output',
    label: 'Entrega',
    heading: 'Output',
    icon: 'package',
    description: 'O que sai no final.',
    title: 'Entregar o resultado com um resumo',
  },
])

/** The types, for validating what comes in from a file. */
export const FLOW_TYPES = Object.freeze(FLOW_BLOCKS.map((block) => block.type))

/**
 * @param {FlowNodeType} type
 * @returns {FlowBlock}
 */
export function getFlowBlock(type) {
  return FLOW_BLOCKS.find((block) => block.type === type) ?? FLOW_BLOCKS[1]
}

/**
 * A flow as read from a file or from storage: blocks of known types with a
 * title, and plain strings (the list this field used to be) read as steps.
 * Anything else is dropped rather than shown as a broken block.
 *
 * @param {unknown} value
 * @param {{ titleMax: number, detailMax: number, max: number, newId: () => string }} limits
 * @returns {import('../agent/types.js').FlowNode[]}
 */
export function coerceFlow(value, limits) {
  if (!Array.isArray(value)) return []
  /** @param {unknown} text @param {number} max */
  const clip = (text, max) => (typeof text === 'string' ? text.trim().slice(0, max) : '')

  /** @type {import('../agent/types.js').FlowNode[]} */
  const nodes = []
  for (const entry of value) {
    if (typeof entry === 'string') {
      const title = clip(entry, limits.titleMax)
      if (title) nodes.push({ id: limits.newId(), type: 'step', title, detail: '' })
      continue
    }
    if (typeof entry !== 'object' || entry === null) continue
    const record = /** @type {Record<string, unknown>} */ (entry)
    const type = /** @type {import('../agent/types.js').FlowNodeType} */ (record.type)
    if (!FLOW_TYPES.includes(type)) continue
    const title = clip(record.title, limits.titleMax)
    if (!title) continue
    nodes.push({
      id: typeof record.id === 'string' && record.id ? record.id : limits.newId(),
      type,
      title,
      detail: clip(record.detail, limits.detailMax),
      ...(type === 'tool' && typeof record.toolId === 'string' ? { toolId: record.toolId } : {}),
    })
  }
  return nodes.slice(0, limits.max)
}
