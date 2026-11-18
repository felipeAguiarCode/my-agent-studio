// @ts-check
/**
 * The game layer of the creation journey, derived entirely from the agent.
 *
 * XP and which objectives are met are never stored (ADR-013). They are
 * read off the Agent every time, so an agent loaded from a template arrives
 * with missions already done, an imported one shows exactly what it holds, and there is
 * no second copy of the truth to drift.
 *
 * Each mission pays out 100 XP across a few objectives. An objective is met by a
 * real choice, never by a default: a new agent starts at zero, which is why the
 * rules objective asks for a rule of the user's own rather than counting the
 * four every agent is born with.
 */

import { LIMITS, canExport } from './validate.js'
import { DEFAULT_GUARD_RAILS } from './defaults.js'
import { MISSIONS } from '../data/journey.js'
import { TONES } from '../data/tones.js'

/**
 * @typedef {import('./types.js').Agent} Agent
 * @typedef {import('./types.js').MissionId} MissionId
 */

/**
 * @typedef {Object} Quest
 * @property {string} id
 * @property {string} label
 * @property {number} xp
 * @property {boolean} done
 */

/** XP a mission is worth when every objective in it is met. */
export const MISSION_XP = 100

/** The top of the ladder: every mission complete. */
export const MAX_XP = MISSION_XP * MISSIONS.length

const DEFAULT_RULE_TEXTS = new Set(DEFAULT_GUARD_RAILS.map((text) => text.trim()))

/**
 * @param {string | undefined} value
 * @returns {string}
 */
const text = (value) => (typeof value === 'string' ? value.trim() : '')

/**
 * The objectives of one mission, each with whether this agent has met it.
 * @param {Agent} agent
 * @param {MissionId} mission
 * @returns {Quest[]}
 */
export function quests(agent, mission) {
  const enabledTools = agent.tools.filter((tool) => tool.enabled).length

  switch (mission) {
    case 'identity':
      return [
        { id: 'name', label: 'Dar um nome', xp: 40, done: text(agent.name).length >= LIMITS.nameMin },
        { id: 'description', label: 'Descrever em uma frase', xp: 30, done: text(agent.description).length > 0 },
        { id: 'model', label: 'Escolher o cérebro', xp: 30, done: Boolean(agent.model) },
      ]
    case 'objective':
      return [
        { id: 'objective', label: 'Declarar a missão', xp: 40, done: text(agent.objective).length > 0 },
        {
          id: 'soul',
          label: 'Dar uma alma',
          xp: 30,
          done: text(agent.soul.mission).length > 0 || text(agent.soul.essence).length > 0,
        },
        { id: 'values', label: 'Escolher valores', xp: 30, done: agent.soul.values.length > 0 },
      ]
    case 'knowledge':
      return [
        { id: 'document', label: 'Guardar um documento', xp: 50, done: agent.knowledge.length > 0 },
        {
          id: 'remember',
          label: 'Escolher o que lembrar',
          xp: 50,
          // Choosing to remember nothing is a decision too.
          done: agent.memory.remember.length > 0 || agent.memory.type === 'none',
        },
      ]
    case 'tools':
      return [
        { id: 'first-tool', label: 'Equipar uma ferramenta', xp: 50, done: enabledTools >= 1 },
        { id: 'tool-belt', label: 'Equipar três ferramentas', xp: 50, done: enabledTools >= 3 },
      ]
    case 'behavior':
      return [
        { id: 'tone', label: 'Definir o tom de voz', xp: 35, done: agent.personality.tones.length > 0 },
        {
          id: 'style',
          label: 'Escolher o estilo de resposta',
          xp: 30,
          done: text(agent.personality.responseStyle).length > 0,
        },
        {
          id: 'own-rule',
          label: 'Firmar um juramento seu',
          xp: 35,
          done: agent.guardRails.some(
            (rule) => text(rule.text).length > 0 && !DEFAULT_RULE_TEXTS.has(text(rule.text))
          ),
        },
      ]
    default: {
      /** @type {never} */
      const exhaustive = mission
      throw new Error(`Unknown mission: ${String(exhaustive)}`)
    }
  }
}

/**
 * @param {Agent} agent
 * @param {MissionId} mission
 * @returns {number}
 */
export function missionXp(agent, mission) {
  return quests(agent, mission).reduce((sum, quest) => sum + (quest.done ? quest.xp : 0), 0)
}

/**
 * @param {Agent} agent
 * @param {MissionId} mission
 * @returns {boolean}
 */
export function isMissionComplete(agent, mission) {
  return quests(agent, mission).every((quest) => quest.done)
}

/**
 * @param {Agent} agent
 * @returns {number}
 */
export function totalXp(agent) {
  return MISSIONS.reduce((sum, mission) => sum + missionXp(agent, mission.id), 0)
}

/**
 * Whether the journey is over: every mission complete and the agent exportable.
 * @param {Agent} agent
 * @returns {boolean}
 */
export function isJourneyComplete(agent) {
  return totalXp(agent) === MAX_XP && canExport(agent)
}

/* -------------------------------- greeting ------------------------------- */

const GREETING_OBJECTIVE_MAX = 140

/**
 * What the character says on its stage, put together from what it has been
 * given so far. It is the agent introducing itself, not a simulated reply: the
 * product never pretends a model is answering (SPEC 102.17).
 *
 * @param {Agent} agent
 * @returns {string}
 */
export function greeting(agent) {
  const name = text(agent.name)
  const lines = [name ? `Olá! Eu sou ${name}.` : 'Olá! Ainda não tenho nome.']

  const objective = text(agent.objective).replace(/[.!?…]+$/u, '')
  if (objective) {
    // A clipped objective ends on its ellipsis, not on an ellipsis and a full stop.
    const clipped =
      objective.length > GREETING_OBJECTIVE_MAX
        ? `${objective.slice(0, GREETING_OBJECTIVE_MAX).trimEnd()}…`
        : `${objective}.`
    lines.push(`Estou aqui para ${clipped.charAt(0).toLowerCase()}${clipped.slice(1)}`)
  } else {
    lines.push('Ainda estou descobrindo para que existo.')
  }

  const tones = agent.personality.tones
    .map((id) => TONES.find((tone) => tone.id === id)?.label.toLowerCase())
    .filter(Boolean)
  if (tones.length === 1) lines.push(`Pode esperar um jeito ${tones[0]}.`)
  if (tones.length > 1) {
    lines.push(`Pode esperar um jeito ${tones.slice(0, -1).join(', ')} e ${tones[tones.length - 1]}.`)
  }

  return lines.join(' ')
}
