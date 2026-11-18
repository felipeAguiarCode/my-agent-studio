// @ts-check
/**
 * Importing an agent from a JSON file, from anywhere in the app.
 *
 * The entry dialog offers it as one of the three ways in, and the character
 * sheet offers it as a quick action. Both go through here, so an import always
 * behaves the same: the file is coerced against today's catalogues
 * (agent/transfer.js), handed to the builder through the pending-agent seam and
 * opened as a new agent, draft first and promoted once it has a name. Nothing
 * that is open is overwritten: the agent being edited stays in the library.
 */

import { h, on } from '../lib/dom.js'
import { currentRoute, navigate, reloadRoute } from '../router.js'
import { parseAgentJson } from '../agent/transfer.js'
import { setPendingAgent } from '../stores/pending-agent.js'
import { showToast } from './toast.js'
import { logger } from '../lib/logger.js'
import { trackEvent } from '../lib/analytics.js'

/**
 * @param {File} file
 * @returns {Promise<boolean>} Whether the file was read and opened.
 */
export async function importAgentFile(file) {
  try {
    const agent = parseAgentJson(await file.text())
    setPendingAgent(agent)
    trackEvent('agent_created', { source: 'import' })

    // The address may already be the right one, in which case assigning the
    // hash would do nothing and the import would vanish silently.
    if (currentRoute().name === 'new') reloadRoute()
    else navigate('/studio/new')

    showToast({
      message: agent.name ? `${agent.name} importado.` : 'Agente importado.',
      variant: 'success',
    })
    return true
  } catch (error) {
    logger.warn('Agent import failed', error)
    showToast({
      message: error instanceof Error ? error.message : 'Não foi possível ler o arquivo.',
      variant: 'error',
    })
    return false
  }
}

/**
 * Ask for a file and import it. The input lives only for this one pick.
 * @returns {void}
 */
export function pickAgentFile() {
  const input = h('input', { type: 'file', accept: 'application/json,.json', hidden: true })
  on(input, 'change', () => {
    const file = input.files?.[0]
    input.remove()
    if (file) void importAgentFile(file)
  })
  document.body.append(input)
  input.click()
}
