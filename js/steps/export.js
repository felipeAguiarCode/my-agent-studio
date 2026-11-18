// @ts-check
/**
 * Exportar, the finale of the journey (SPEC 36, 50).
 *
 * The journey ends in one Markdown file to take to the AI. The user says which
 * tool it is for (Claude Code, Codex, Antigravity, Cursor…) and the file takes
 * the light changes that tool needs: where it is saved, its header, how its
 * name is written (agent/targets.js). The file is shown as it will be saved,
 * and follows the agent while the finale is open.
 *
 * The save file (the agent's JSON) stays on offer whatever else is missing:
 * a half-filled agent is exactly what someone wants to carry to another
 * browser, or hand to a colleague to finish.
 */

import { h, setChildren } from '../lib/dom.js'
import { icon } from '../icons.js'
import { rafSchedule } from '../lib/debounce.js'
import { AGENT_TARGETS, DEFAULT_TARGET, TARGETS_VERIFIED_ON, generateTargetFile, getTarget } from '../agent/targets.js'
import { getExportBlockers } from '../agent/validate.js'
import { copyTargetFile, downloadAgentJson, downloadTargetFile } from '../agent/export.js'
import { builderStore, setStep } from '../stores/builder-store.js'
import { wireRadioGroup } from '../ui/option-card.js'
import { showToast } from '../ui/toast.js'
import { reactiveBlock, section } from './step-shell.js'
import { missionOfTopic } from '../data/journey.js'

/**
 * The tool chosen last, so coming back to the finale finds it where it was.
 * How the editor is being used, not part of the agent: never saved with it.
 * @type {import('../agent/targets.js').TargetId}
 */
let chosenTarget = DEFAULT_TARGET

/**
 * @param {number} value
 * @returns {string}
 */
const count = (value) => value.toLocaleString('pt-BR')

/**
 * Where a tool keeps the file, short enough for its card: the folder, or the
 * file's own name when it has a fixed one.
 * @param {import('../agent/targets.js').AgentTarget} target
 * @returns {string}
 */
function folderOf(target) {
  const path = target.path('x')
  if (path.includes('/')) return path.slice(0, path.lastIndexOf('/') + 1)
  return path === 'x.md' ? 'arquivo .md' : path
}

/** @returns {import('./step-shell.js').TopicView} */
export function exportTopic() {
  /* ------------------------------ the tools ------------------------------ */

  const targets = h(
    'div',
    { class: 'vendor-grid target-grid', 'aria-label': 'Ferramenta' },
    ...AGENT_TARGETS.map((target) =>
      h(
        'button',
        {
          type: 'button',
          class: 'vendor-card target-card',
          role: 'radio',
          'aria-checked': String(target.id === chosenTarget),
          dataset: { target: target.id },
          onclick: () => {
            if (chosenTarget === target.id) return
            chosenTarget = target.id
            for (const card of targets.querySelectorAll('[role="radio"]')) {
              if (card instanceof HTMLElement) {
                card.setAttribute('aria-checked', String(card.dataset.target === chosenTarget))
              }
            }
            renderFile()
          },
        },
        h(
          'span',
          { class: 'vendor-badge target-card__badge', 'aria-hidden': 'true', style: { background: target.color } },
          target.mark
        ),
        h(
          'span',
          { class: 'vendor-card__text' },
          h('span', { class: 'vendor-card__name' }, target.name),
          h('span', { class: 'vendor-card__count target-card__path' }, folderOf(target))
        )
      )
    )
  )
  wireRadioGroup(targets)

  /* ------------------------------- the file ------------------------------ */

  const where = h('div', { class: 'target-file__where' })
  const preview = h('code', {})
  const previewBox = h(
    'pre',
    { class: 'target-file__preview', tabindex: '0', 'aria-label': 'Conteúdo do arquivo' },
    preview
  )

  function renderFile() {
    const agent = builderStore.getState().agent
    const target = getTarget(chosenTarget)
    const file = generateTargetFile(agent, chosenTarget)

    setChildren(
      where,
      h(
        'p',
        { class: 'target-file__path' },
        icon('folder', { size: 15 }),
        h('span', { class: 'sr-only' }, 'Salve em: '),
        h('code', {}, file.path)
      ),
      h('p', { class: 'helper' }, h('strong', {}, 'O que muda: '), target.summary),
      h('p', { class: 'helper' }, h('strong', {}, 'Como usar: '), target.invoke),
      file.overLimit
        ? h(
            'p',
            { class: 'target-file__limit', role: 'status' },
            icon('alert-triangle', { size: 15 }),
            `${target.limitNote ?? ''} Este arquivo tem ${count(file.size)}${target.id === 'codex' ? ' bytes' : ' caracteres'}: tire documentos da missão Conhecimento para caber.`
          )
        : null
    )
    preview.textContent = file.content
  }

  const schedule = rafSchedule(renderFile)
  renderFile()
  const unsubscribeFile = builderStore.select((state) => state.agent, schedule)

  /* ------------------------------ the actions ---------------------------- */

  /** @param {HTMLElement} container */
  const renderActions = (container) => {
    const agent = builderStore.getState().agent
    const blockers = getExportBlockers(agent)

    const stateExport = h(
      'div',
      { class: 'export-state' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-secondary',
          onclick: () => {
            downloadAgentJson(builderStore.getState().agent)
            showToast({ message: 'JSON do agente baixado.', variant: 'success' })
          },
        },
        icon('hard-drive', { size: 15 }),
        'Baixar JSON do agente'
      ),
      h(
        'p',
        { class: 'helper' },
        'Guarda todas as etapas como estão. Ao criar um novo agente, este arquivo pode ser importado de volta.'
      )
    )

    if (blockers.length > 0) {
      setChildren(
        container,
        h(
          'div',
          { class: 'export-gate' },
          h('p', { class: 'export-gate__title' }, icon('alert-circle', { size: 16 }), 'Falta pouco para exportar'),
          h(
            'ul',
            { class: 'export-gate__list' },
            ...blockers.map((blocker) =>
              h(
                'li',
                null,
                blocker.message,
                ' ',
                h(
                  'button',
                  { type: 'button', class: 'link-button', onclick: () => setStep(missionOfTopic(blocker.step)) },
                  'Resolver'
                )
              )
            )
          )
        ),
        stateExport
      )
      return
    }

    setChildren(
      container,
      h(
        'div',
        { class: 'export-actions' },
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn-primary',
            onclick: () => {
              downloadTargetFile(builderStore.getState().agent, chosenTarget)
              showToast({ message: 'Arquivo baixado.', variant: 'success' })
            },
          },
          icon('download', { size: 15 }),
          'Baixar arquivo'
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn-secondary',
            onclick: async () => {
              const ok = await copyTargetFile(builderStore.getState().agent, chosenTarget)
              showToast({
                message: ok ? 'Markdown copiado.' : 'Não foi possível copiar. Tente baixar o arquivo.',
                variant: ok ? 'success' : 'error',
              })
            },
          },
          icon('copy', { size: 15 }),
          'Copiar Markdown'
        )
      ),
      stateExport
    )
  }

  const actions = reactiveBlock(
    (state) => ({ name: state.agent.name.trim(), objective: state.agent.objective.trim() }),
    renderActions
  )

  const sections = [
    section(
      {
        title: 'Para qual ferramenta?',
        emoji: '🧰',
        description: `Um arquivo só, com pequenos ajustes para a ferramenta escolhida. Convenções conferidas em ${TARGETS_VERIFIED_ON}.`,
      },
      targets
    ),
    section({ title: 'Seu arquivo', emoji: '📄' }, where, previewBox, actions.element),
  ]

  return {
    sections,
    destroy: () => {
      actions.destroy()
      unsubscribeFile()
    },
  }
}
