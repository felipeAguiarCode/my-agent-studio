// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { PUPPET_STAGES, puppet } from '../../js/ui/puppet.js'
import { SCENE_STAGES } from '../../js/ui/puppet-scenes.js'

/*
 * The sticker look is structure, not motion, so it can be checked without a
 * browser: the jsdom setup answers prefers-reduced-motion with "reduce", and
 * puppet() returns the still drawing with every border already in place.
 *
 * A sticker is drawn with geometry (ui/sticker.js `cutOut`): a white copy with
 * widened edges and an ink copy for the shadow, under the drawing. No filter is
 * involved, because a filter re-runs on every frame and the scenes never stop
 * moving.
 */

/**
 * @param {Element} el
 * @returns {string | null} The id a `filter="url(#…)"` attribute points at.
 */
function filterTarget(el) {
  const match = /^url\(#(.+)\)$/.exec(el.getAttribute('filter') ?? '')
  return match ? match[1] : null
}

describe('every figure is cut out as a sticker', () => {
  it.each(PUPPET_STAGES)('%s', (stage) => {
    const svg = puppet(stage, 200)

    // The figure carries its own border and shadow copies.
    const figure = svg.querySelector('[data-role="figure"]')
    expect(figure, stage).not.toBeNull()
    expect(figure?.querySelector(':scope > .sticker__border'), `${stage}: no border`).not.toBeNull()
    expect(figure?.querySelector(':scope > .sticker__shadow'), `${stage}: no shadow`).not.toBeNull()

    // So does every sticker in the scenery, and a stage with scenery has some.
    const stickers = svg.querySelectorAll('[data-sticker]')
    if (SCENE_STAGES.includes(stage)) expect(stickers.length, `${stage}: no scenery stickers`).toBeGreaterThan(0)
    for (const sticker of stickers) {
      expect(sticker.querySelector(':scope > .sticker__border'), stage).not.toBeNull()
      expect(sticker.querySelector(':scope > .sticker__shadow'), stage).not.toBeNull()
    }

    // No sticker filter is left behind, and every filter still in use resolves
    // inside the same drawing.
    expect(svg.querySelector('filter[id$="-sticker"]')).toBeNull()
    const ids = new Set([...svg.querySelectorAll('[id]')].map((el) => el.id))
    for (const el of svg.querySelectorAll('[filter]')) {
      expect(ids.has(/** @type {string} */ (filterTarget(el))), stage).toBe(true)
    }
  })

  /*
   * The Guard Rails e2e test finds the nose by the start of its path. The copies
   * trace the same shape, so they must not answer to the same search.
   */
  it('keeps the nose the only path that starts at the nose', () => {
    for (const stage of PUPPET_STAGES) {
      const svg = puppet(stage, 200)
      const noses = [...svg.querySelectorAll('path')].filter((path) =>
        (path.getAttribute('d') ?? '').startsWith('M100 100 L')
      )
      expect(noses.length, stage).toBeLessThanOrEqual(1)
    }
  })
})

describe('figures do not share filter ids', () => {
  it('gives two figures of the same stage different ids', () => {
    const first = puppet('guardrails', 200)
    const second = puppet('guardrails', 200)

    const idsOf = (/** @type {SVGSVGElement} */ svg) =>
      [...svg.querySelectorAll('defs [id]')].map((el) => el.id)

    const overlap = idsOf(first).filter((id) => idsOf(second).includes(id))
    expect(overlap).toEqual([])
  })
})

describe('the animated figure stays where the glossary test looks for it', () => {
  /*
   * tests/e2e/agent-flow.spec.js reads `.wiki__art .puppet > g` on the last
   * glossary term to prove the figure moves. If the sticker ever wrapped the
   * figure in a static group, that selector would find a puppet frozen still.
   */
  it('is the first group under the svg on a stage with no scenery behind it', () => {
    const svg = puppet('guardrails', 200)
    const first = svg.querySelector(':scope > g')
    expect(first?.getAttribute('data-role')).toBe('figure')
  })
})
