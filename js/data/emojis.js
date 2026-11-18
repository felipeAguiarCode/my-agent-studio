// @ts-check
/**
 * The agent's emoji: its face on the character sheet and on every card, and the
 * `emoji` of its AGENT.md frontmatter.
 *
 * The dice on the sheet draws from this list. It is curated rather than the whole
 * Unicode set so every roll lands on something that reads as a character or a
 * craft, and it avoids joined sequences (people with professions, flags), which
 * some systems still draw as two glyphs side by side.
 *
 * An imported or stored agent may carry any emoji, not only these: the list is
 * where the dice draws from, not a whitelist.
 */

/** @type {ReadonlyArray<string>} */
export const AGENT_EMOJIS = Object.freeze([
  '🤖', '🧠', '🎯', '📊', '📈', '🧭', '🔍', '🔬', '🧪', '🛡️',
  '⚙️', '🛠️', '🧰', '🚀', '💡', '📚', '📝', '✍️', '🎨', '🎬',
  '📸', '📣', '📱', '💬', '🎧', '📧', '🗂️', '🧾', '📒', '📐',
  '⚖️', '💼', '🎓', '🗣️', '🩺', '🥗', '🏋️', '✈️', '🗺️', '🧱',
  '🔌', '🐛', '💰', '📥', '🃏', '🏷️', '🦉', '🦊', '🐙', '🐝',
  '🦄', '🐢', '🌱', '🔥', '⚡', '🌟', '🔮', '🎲', '👾', '🛰️',
])

/** What a new agent starts with, before anyone rolls the dice. */
export const DEFAULT_EMOJI = '🤖'

/** Longest emoji accepted from a file: a symbol plus its modifiers. */
const MAX_EMOJI_LENGTH = 16

/**
 * A different emoji from the list, so a roll always visibly changes something.
 * @param {string | undefined} current
 * @param {() => number} [random] Injectable for tests.
 * @returns {string}
 */
export function randomEmoji(current, random = Math.random) {
  const pool = AGENT_EMOJIS.filter((emoji) => emoji !== current)
  return pool[Math.floor(random() * pool.length)] ?? DEFAULT_EMOJI
}

/**
 * Whether a value can stand as an agent's emoji: short, and actually an emoji.
 * @param {unknown} value
 * @returns {value is string}
 */
export function isEmoji(value) {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= MAX_EMOJI_LENGTH &&
    /\p{Extended_Pictographic}/u.test(value)
  )
}

/**
 * @param {unknown} value
 * @returns {string}
 */
export function emojiOrDefault(value) {
  return isEmoji(value) ? value.trim() : DEFAULT_EMOJI
}
