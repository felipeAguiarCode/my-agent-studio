// @ts-check
/** Landing page (SPEC 92). */

import { h, setChildren } from '../lib/dom.js'
import { icon } from '../icons.js'
import { avatarArt } from '../ui/avatar-art.js'
import { gradientRing } from '../ui/gradient-ring.js'
import { studioMark } from '../ui/studio-mark.js'
import { deleteAgent, libraryStore, listAgents } from '../stores/library-store.js'
import { navigate } from '../router.js'
import { relativeTime } from '../components/agent-card.js'
import { templateGrid } from '../components/template-picker.js'
import { compatStrip } from '../components/compat-strip.js'
import { confirmDialog } from '../ui/dialog.js'
import { showToast } from '../ui/toast.js'
import { openKeynote } from '../ui/keynote.js'
import { openNewAgentDialog } from '../ui/new-agent-dialog.js'
import { revealOnScroll } from '../ui/reveal.js'

const RECENT_LIMIT = 3

/** @returns {{ element: HTMLElement, destroy: () => void }} */
export function homeView() {
  const recentSection = h('section', { class: 'home__recent' })

  const renderRecent = () => {
    const recent = listAgents().slice(0, RECENT_LIMIT)

    if (recent.length === 0) {
      setChildren(recentSection)
      recentSection.hidden = true
      return
    }

    recentSection.hidden = false
    setChildren(
      recentSection,
      h('h2', { class: 'section-title' }, 'Agentes recentes'),
      h(
        'ul',
        { class: 'recent-list' },
        ...recent.map((agent) => {
          const name = agent.name || 'Agente sem nome'

          return h(
            'li',
            { class: 'recent-item' },
            h(
              'button',
              {
                type: 'button',
                class: 'recent-item__open',
                onclick: () => navigate(`/studio/${agent.id}`),
              },
              avatarArt(agent.emoji, 40),
              h(
                'span',
                { class: 'recent-item__text' },
                h('span', { class: 'recent-item__name' }, name),
                h('span', { class: 'recent-item__meta helper' }, `Editado ${relativeTime(agent.updatedAt)}`)
              )
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'recent-item__delete',
                'aria-label': `Excluir: ${name}`,
                title: 'Excluir',
                onclick: async () => {
                  const confirmed = await confirmDialog({
                    title: `Excluir ${name}?`,
                    description: 'Esta ação removerá o agente deste navegador.',
                    confirmLabel: 'Excluir',
                    cancelLabel: 'Cancelar',
                    danger: true,
                  })
                  if (!confirmed) return
                  deleteAgent(agent.id)
                  showToast({ message: 'Agente excluído.', variant: 'success' })
                },
              },
              icon('trash-2', { size: 15 })
            )
          )
        })
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'link-button home__see-all',
          onclick: () => navigate('/studio'),
        },
        'Ver todos os agentes'
      )
    )
  }

  const element = h(
    'div',
    { class: 'home' },
    h(
      'section',
      { class: 'hero' },
      h(
        'div',
        { class: 'hero__art', 'aria-hidden': 'true' },
        // The studio's own mark: the white robot on the brand gradient.
        gradientRing(studioMark(268), {
          size: 320,
          thickness: 7,
          glow: true,
          spin: true,
        })
      ),
      h(
        'div',
        { class: 'hero__text' },
        h('h1', { class: 'hero__title' }, 'My Agent Studio'),
        h('p', { class: 'hero__subtitle' }, 'Crie agentes de IA como você cria personagens.'),
        h(
          'p',
          { class: 'hero__description' },
          'Escolha o propósito, ajuste a personalidade e as regras. O My Agent Studio transforma tudo isso em documentação pronta para usar na sua ferramenta.'
        ),
        h(
          'div',
          { class: 'hero__actions' },
          h(
            'button',
            {
              type: 'button',
              class: 'btn btn-primary',
              onclick: openNewAgentDialog,
            },
            icon('plus', { size: 16 }),
            'Criar novo agente'
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'btn btn-secondary',
              // Wrapped, not passed by reference: the handler receives the click
              // event, and openKeynote reads its first argument as a track id.
              onclick: () => openKeynote(),
            },
            icon('sparkles', { size: 16 }),
            'Como funciona?'
          ),
          // The two ways in to what already exists, on their own line: the first
          // row is what to do next, this one is where things are.
          h(
            'div',
            { class: 'hero__actions-row' },
            h(
              'button',
              {
                type: 'button',
                class: 'btn btn-ghost',
                onclick: () => navigate('/studio'),
              },
              icon('folder', { size: 16 }),
              'Meus agentes'
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'btn btn-ghost',
                onclick: () => navigate('/times'),
              },
              icon('handshake', { size: 16 }),
              'Times de agentes'
            )
          )
        ),
        h(
          'p',
          { class: 'hero__privacy helper' },
          icon('lock', { size: 13 }),
          'Seus agentes permanecem neste navegador.'
        )
      )
    ),
    compatStrip(),
    templateGrid({
      title: 'Comece com um modelo',
      description:
        'Cada modelo já vem com objetivo, personalidade, regras e ferramentas definidos. Tudo é editável depois.',
    }),
    recentSection
  )

  renderRecent()
  const unsubscribe = libraryStore.select((state) => state.agents, renderRecent)

  /*
   * One query rather than a reference held at each call site, because the order
   * is the whole point: querySelectorAll returns document order, which is
   * reading order, which is the order the cascade has to follow. The `ref` prop
   * would not — a child's h() is evaluated as an argument before its parent's,
   * so refs fire inside out.
   *
   * It also reaches into templateGrid() and compatStrip() from the outside.
   * Both are shared with other views, and the reveal is the landing page's
   * alone, so neither component learns about it.
   *
   * `.home__recent` enters whole, not by item: renderRecent runs again on every
   * library change, and revealing the items would make the list re-animate every
   * time an agent is deleted.
   *
   * The ring is revealed instead of `.hero__art` around it because that wrapper
   * carries a standing `transform: scale(0.62)` below 860px
   * (css/builder.css:1445). playEnter animates transform, and a Web Animation
   * replaces the CSS value for its whole run, so revealing the wrapper would pop
   * the portrait to full size for 440ms and drop it back on every phone. The
   * ring itself has no transform of its own, and its spin lives on a
   * pseudo-element.
   */
  const stopReveal = revealOnScroll(
    element.querySelectorAll(
      [
        '.hero__art .gradient-ring',
        '.hero__title',
        '.hero__subtitle',
        '.hero__description',
        '.hero__actions',
        '.hero__privacy',
        '.compat',
        '.templates__header',
        '.template-grid > li',
        '.templates__more',
        '.home__recent',
      ].join(', ')
    )
  )

  const destroy = () => {
    stopReveal()
    unsubscribe()
  }

  return { element, destroy }
}
