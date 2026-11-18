// @ts-check
/**
 * The creation journey: five missions and a finale.
 *
 * Creating an agent is a character creation. The nine things an agent is made of
 * (its topics: name, objective, soul, personality, rules, tools, knowledge,
 * memory, export) are grouped into five missions the way the project's game
 * prototype groups them, and each mission reads as a chapter: a hero line, a
 * pose for the character, and a short list of objectives (agent/journey.js)
 * that pay out XP when they are met.
 *
 * Nothing is mandatory and the order is free. Missions are a way of grouping
 * and of rewarding progress, never a gate: only a name and an objective block
 * the export (SPEC 50), exactly as before.
 */

/**
 * @typedef {import('../agent/types.js').TopicId} TopicId
 * @typedef {import('../agent/types.js').MissionId} MissionId
 * @typedef {import('../agent/types.js').JourneyId} JourneyId
 */

/**
 * @typedef {Object} JourneyStage
 * @property {JourneyId} id
 * @property {string} label    Short name: the mission bar, the summary, the palette.
 * @property {import('../icons.js').IconName} icon
 * @property {string} title    The page heading.
 * @property {string} subtitle Plain-language framing (SPEC 61).
 * @property {{ title: string, text: string }} hero What the character says in
 *   the quest banner.
 * @property {import('./avatars.js').PoseId} pose The character's pose while here.
 * @property {ReadonlyArray<TopicId>} topics Rendered in this order.
 */

/**
 * @typedef {JourneyStage & { id: MissionId, index: number }} MissionDefinition
 */

/** @type {ReadonlyArray<MissionDefinition>} */
export const MISSIONS = Object.freeze([
  {
    id: 'identity',
    index: 1,
    label: 'Identidade',
    icon: 'user-round',
    title: 'Identidade do agente',
    subtitle: 'Dê um nome, conte em uma frase para quem ele existe e escolha o cérebro dele.',
    hero: {
      title: 'Vamos dar vida ao seu agente!',
      text: 'Todo personagem começa por um nome. Na ficha ao lado, role o dado para sortear o emoji dele.',
    },
    pose: 'wave',
    topics: ['identity'],
  },
  {
    id: 'objective',
    index: 2,
    label: 'Objetivo',
    icon: 'target',
    title: 'Qual será a missão dele?',
    subtitle: 'Diga o resultado que ele deve entregar e a alma que guia cada decisão.',
    hero: {
      title: 'Todo herói precisa de uma missão!',
      text: 'Um objetivo claro separa um agente útil de um que só conversa. A Soul é o motivo por trás dele.',
    },
    pose: 'idea',
    topics: ['objective', 'soul'],
  },
  {
    id: 'knowledge',
    index: 3,
    label: 'Conhecimento',
    icon: 'file-text',
    title: 'Equipe seu agente com conhecimento',
    subtitle: 'Reúna o que ele deve consultar e decida o que ele guarda de uma conversa para outra.',
    hero: {
      title: 'Como vai ser o conhecimento?',
      text: 'Conhecimento vai junto com ele para toda conversa. Memória é o que ele guarda do caminho.',
    },
    pose: 'read',
    topics: ['knowledge', 'memory'],
  },
  {
    id: 'tools',
    index: 4,
    label: 'Ferramentas',
    icon: 'wrench',
    title: 'Desbloqueie novas habilidades',
    subtitle: 'Escolha o que ele pode usar e com quanta liberdade.',
    hero: {
      title: 'Uma mochila cheia de habilidades!',
      text: 'Cada ferramenta equipada é uma habilidade nova. Você decide quais ele usa sozinho e quais pedem permissão.',
    },
    pose: 'type',
    topics: ['tools'],
  },
  {
    id: 'behavior',
    index: 5,
    label: 'Comportamento',
    icon: 'shield-check',
    title: 'Defina as regras do jogo',
    subtitle: 'Ajuste o tom, o jeito de responder e os limites que ele nunca cruza.',
    hero: {
      title: 'Última missão: regras e proteção!',
      text: 'Personalidade é como ele joga. Guard Rails são as regras que valem sempre, mesmo quando pedirem o contrário.',
    },
    pose: 'alert',
    topics: ['personality', 'rules'],
  },
])

/**
 * Where the journey ends: the agent, finished, and the ways to take it along.
 *
 * The cast is on the literal rather than on the constant because Object.freeze
 * would otherwise widen `topics` to string[] before the annotation applies.
 */
export const FINALE = Object.freeze(
  /** @type {JourneyStage & { id: 'export' }} */ ({
    id: 'export',
    label: 'Exportar',
    icon: 'package',
    title: 'Seu agente está pronto',
    subtitle: 'Um arquivo Markdown só, com os ajustes da ferramenta em que você vai usar o agente.',
    hero: {
      title: 'Jornada concluída!',
      text: 'Seu personagem está pronto para a aventura. Escolha a ferramenta e leve o arquivo dele.',
    },
    pose: 'cheer',
    topics: ['export'],
  })
)

/**
 * Every place the builder can be, in the order Back and Next walk them.
 * @type {ReadonlyArray<JourneyId>}
 */
export const JOURNEY_IDS = Object.freeze([...MISSIONS.map((mission) => mission.id), FINALE.id])

/**
 * The nine topics, each in the mission that holds it. `label` is the name the
 * topic has always had in the product; the tooltips are the ones the old steps
 * carried for their less obvious concepts (SPEC 60).
 *
 * @type {ReadonlyArray<{ id: TopicId, label: string, mission: JourneyId, tooltip?: string }>}
 */
export const TOPICS = Object.freeze([
  { id: 'identity', label: 'Nome', mission: 'identity' },
  { id: 'objective', label: 'Objetivo', mission: 'objective' },
  {
    id: 'soul',
    label: 'Soul',
    mission: 'objective',
    tooltip:
      'A Soul é o que seu agente leva para toda conversa: a mudança que quer gerar, o valor de que nunca abre mão e como enxerga o próprio papel.',
  },
  {
    id: 'knowledge',
    label: 'Conhecimento',
    mission: 'knowledge',
    tooltip:
      'Conhecimento é material de consulta que vai junto com o agente e vale para todas as conversas. Diferente da memória, ele não depende do que já foi conversado.',
  },
  { id: 'memory', label: 'Memória', mission: 'knowledge' },
  { id: 'tools', label: 'Ferramentas', mission: 'tools' },
  { id: 'personality', label: 'Personalidade', mission: 'behavior' },
  {
    id: 'rules',
    label: 'Guard Rails',
    mission: 'behavior',
    tooltip:
      'Guard Rails são limites inegociáveis. Diferente de preferências, elas não podem ser flexibilizadas durante a conversa.',
  },
  { id: 'export', label: 'Exportar', mission: 'export' },
])

/**
 * @param {string} value
 * @returns {value is MissionId}
 */
export function isMissionId(value) {
  return MISSIONS.some((mission) => mission.id === value)
}

/**
 * @param {string} value
 * @returns {value is JourneyId}
 */
export function isJourneyId(value) {
  return JOURNEY_IDS.includes(/** @type {JourneyId} */ (value))
}

/**
 * @param {MissionId} id
 * @returns {MissionDefinition}
 */
export function getMission(id) {
  const mission = MISSIONS.find((candidate) => candidate.id === id)
  if (!mission) throw new Error(`Unknown mission: ${id}`)
  return mission
}

/**
 * The mission, or the finale, for any place in the journey.
 * @param {JourneyId} id
 * @returns {JourneyStage}
 */
export function getStage(id) {
  return id === FINALE.id ? FINALE : getMission(id)
}

/**
 * @param {TopicId} id
 * @returns {{ id: TopicId, label: string, mission: JourneyId, tooltip?: string }}
 */
export function getTopic(id) {
  const topic = TOPICS.find((candidate) => candidate.id === id)
  if (!topic) throw new Error(`Unknown topic: ${id}`)
  return topic
}

/**
 * Where a topic lives, so anything that points at one (an export blocker, a
 * keynote slide, a summary row) can send someone to the right mission.
 * @param {TopicId} id
 * @returns {JourneyId}
 */
export function missionOfTopic(id) {
  return getTopic(id).mission
}
