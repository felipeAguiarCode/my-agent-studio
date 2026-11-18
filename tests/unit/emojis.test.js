import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { AGENT_EMOJIS, DEFAULT_EMOJI, emojiOrDefault, isEmoji, randomEmoji } from '../../js/data/emojis.js'
import { AVATARS, DEFAULT_AVATAR_ID, getAvatar } from '../../js/data/avatars.js'
import { TEMPLATES } from '../../js/data/templates.js'
import { createAgentFromTemplate, createEmptyAgent } from '../../js/agent/defaults.js'
import { agentFromJson } from '../../js/agent/transfer.js'
import { reviveAgent } from '../../js/stores/library-store.js'

describe('the agent emoji', () => {
  it('starts every new agent with the default face', () => {
    expect(createEmptyAgent().emoji).toBe(DEFAULT_EMOJI)
  })

  it('rolls a different face every time', () => {
    for (const current of AGENT_EMOJIS) {
      const rolled = randomEmoji(current, () => 0.5)
      expect(rolled).not.toBe(current)
      expect(AGENT_EMOJIS).toContain(rolled)
    }
  })

  it('has only emoji in the dice, and no duplicates', () => {
    for (const emoji of AGENT_EMOJIS) expect(isEmoji(emoji), emoji).toBe(true)
    expect(new Set(AGENT_EMOJIS).size).toBe(AGENT_EMOJIS.length)
  })

  it('gives an agent made from a template the template emoji', () => {
    for (const template of TEMPLATES) {
      expect(createAgentFromTemplate(template.id).emoji, template.id).toBe(emojiOrDefault(template.emoji))
    }
  })

  it('falls back to the default for anything that is not an emoji', () => {
    expect(emojiOrDefault('abc')).toBe(DEFAULT_EMOJI)
    expect(emojiOrDefault(undefined)).toBe(DEFAULT_EMOJI)
    expect(emojiOrDefault('🦊')).toBe('🦊')
  })

  it('survives import and storage, and fills in for agents from before it existed', () => {
    expect(agentFromJson({ name: 'X', emoji: '🦉' }).emoji).toBe('🦉')
    expect(agentFromJson({ name: 'X', emoji: '<script>' }).emoji).toBe(DEFAULT_EMOJI)

    const { emoji, ...legacy } = createEmptyAgent({ name: 'Antigo' })
    expect(emoji).toBe(DEFAULT_EMOJI)
    expect(reviveAgent(legacy)?.emoji).toBe(DEFAULT_EMOJI)
  })
})

describe('the guide robots', () => {
  it('ships a sprite sheet for every class', () => {
    expect(AVATARS).toHaveLength(8)
    for (const avatar of AVATARS) expect(existsSync(avatar.sprite), avatar.sprite).toBe(true)
  })

  it('resolves an unknown or legacy id to the default class', () => {
    expect(getAvatar('friendly-bot').id).toBe(DEFAULT_AVATAR_ID)
    expect(reviveAgent({ ...createEmptyAgent(), avatarId: 'friendly-bot' })?.avatarId).toBe(DEFAULT_AVATAR_ID)
  })
})
