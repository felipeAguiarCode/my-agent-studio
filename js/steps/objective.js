// @ts-check
/** Objetivo macro and how the agent works, in the mission Objetivo (SPEC 18, 19). */

import { textField } from '../ui/field.js'
import { LIMITS } from '../agent/validate.js'
import { builderStore, updateAgentFields } from '../stores/builder-store.js'
import { section } from './step-shell.js'
import { textList } from '../components/text-list.js'
import { flowEditor } from '../components/flow-editor.js'

/** @returns {import('./step-shell.js').TopicView} */
export function objectiveTopic() {
  const agent = builderStore.getState().agent
  const flow = flowEditor()
  const deliverables = textList({
    field: 'deliverables',
    label: 'Entregável',
    listLabel: 'Entregáveis',
    inputLabel: 'Novo entregável',
    placeholder: 'Um resumo em tópicos com os próximos passos.',
    iconName: 'package',
    suggestions: ['Resposta direta com os próximos passos', 'Resumo em tópicos', 'Documento em Markdown'],
  })
  const metrics = textList({
    field: 'successMetrics',
    label: 'Métrica',
    listLabel: 'Métricas de sucesso',
    inputLabel: 'Nova métrica',
    placeholder: 'A pessoa resolve o que veio resolver sem precisar perguntar de novo.',
    iconName: 'target',
    suggestions: [
      'A pessoa resolve o que veio resolver',
      'Nenhuma Guard Rail é quebrada',
      'Toda afirmação de fato tem fonte',
    ],
  })

  const objective = textField({
    label: 'O que este agente existe para fazer?',
    value: agent.objective,
    placeholder:
      'Ajudar pessoas a aprender inteligência artificial de forma prática, clara e aplicada ao trabalho.',
    maxLength: LIMITS.objectiveMax,
    multiline: true,
    rows: 5,
    required: true,
    autofocus: true,
    validateAs: 'objective',
    helper: 'Uma frase clara vale mais do que um parágrafo genérico.',
    onInput: (value) => updateAgentFields({ objective: value }),
  })

  const sections = [
    section({ title: 'Objetivo macro', emoji: '🎯' }, objective.element),
    section(
      {
        title: 'Workflow Process',
        emoji: '🧩',
        description:
          'Como ele trabalha, bloco a bloco: o que faz ele começar, as etapas, as ferramentas, as decisões e o que ele entrega. Use o + entre os blocos.',
      },
      flow.element
    ),
    section(
      {
        title: 'Entregáveis',
        emoji: '📋',
        description: 'O que ele produz quando termina um pedido.',
      },
      deliverables.element
    ),
    section(
      {
        title: 'Métricas de sucesso',
        emoji: '🏁',
        description: 'Como saber que ele foi bem. Viram "Você tem sucesso quando" no AGENT.md.',
      },
      metrics.element
    ),
  ]

  return {
    sections,
    destroy: () => {
      flow.destroy()
      deliverables.destroy()
      metrics.destroy()
    },
  }
}
