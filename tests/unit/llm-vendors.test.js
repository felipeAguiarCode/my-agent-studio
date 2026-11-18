import { describe, expect, it } from 'vitest'
import { LLM_VENDORS, SHELF_SIZE, VENDORS_VERIFIED_ON, keynoteShelf } from '../../js/data/llm-vendors.js'

/**
 * The shelf of models: the brain picker in the builder, and the production line
 * in the keynote (the slide after "O cérebro artificial").
 *
 * Two kinds of rule here, and the second kind is the unusual one.
 *
 * The first is ordinary data hygiene: unique ids, one recommendation each.
 *
 * The second pins the *layout* from the data side. The keynote's belt has a
 * height budget (no slide may scroll at 1024x700), so it takes at most four
 * brains per company (`keynoteShelf`), and the descriptions and company lines
 * are capped at what a card in the builder holds on two lines. A caption two
 * words longer is exactly the sort of edit nobody would think to re-measure, so
 * the budget is asserted here rather than written in a comment nobody reads.
 */
describe('a prateleira de modelos', () => {
  it('has unique ids', () => {
    const ids = LLM_VENDORS.map((vendor) => vendor.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('says when it was last checked', () => {
    expect(VENDORS_VERIFIED_ON).toMatch(/\d{4}$/)
  })

  it.each(LLM_VENDORS.map((vendor) => [vendor.name, vendor]))(
    '%s recommends exactly one model',
    (_name, vendor) => {
      const picks = vendor.models.filter((model) => model.pick)
      expect(picks.map((model) => model.name)).toHaveLength(1)
    }
  )

  it.each(keynoteShelf().map((vendor) => [vendor.name, vendor]))(
    '%s fits the shelf',
    (_name, vendor) => {
      // Four brains is what the keynote's belt holds without scrolling the
      // slide. The builder lists every model; the belt takes the first four
      // and the pick.
      expect(vendor.models.length, 'models').toBeGreaterThanOrEqual(2)
      expect(vendor.models.length, 'models').toBeLessThanOrEqual(SHELF_SIZE)
      expect(vendor.models.filter((model) => model.pick)).toHaveLength(1)

      // Two lines each on a model card. These are the companies' own
      // sentences, so the cap is what the layout can hold rather than a house
      // style.
      for (const model of vendor.models) {
        expect(model.use.length, `${model.name}: ${model.use}`).toBeLessThanOrEqual(105)
      }

      // Two lines, under the company in the builder's picker.
      expect(vendor.note.length, vendor.note).toBeLessThanOrEqual(80)
    }
  )

  it.each(LLM_VENDORS.map((vendor) => [vendor.name, vendor]))(
    '%s keeps every description to the length a row holds',
    (_name, vendor) => {
      for (const model of vendor.models) {
        expect(model.use.length, `${model.name}: ${model.use}`).toBeLessThanOrEqual(105)
        expect(model.level).toBeGreaterThanOrEqual(1)
        expect(model.level).toBeLessThanOrEqual(5)
      }
      const names = vendor.models.map((model) => model.name)
      expect(new Set(names).size).toBe(names.length)
    }
  )

  /**
   * The descriptions are quoted from the companies, so the slide has to be able
   * to say from where. It is shown under every shelf, and it is also the line
   * that tells whoever re-checks this list next year where to go looking.
   */
  it.each(LLM_VENDORS.map((vendor) => [vendor.name, vendor]))(
    '%s says where its descriptions came from',
    (_name, vendor) => {
      expect(vendor.source.length).toBeGreaterThan(8)
    }
  )

  /**
   * The same rule the keynote copy lives under. This data is reached through
   * `slide.blocks`, so the sweep in puppet-content.test.js already covers it;
   * asserting it here too is what makes the failure point at this file.
   */
  it('keeps the em dash out', () => {
    for (const vendor of LLM_VENDORS) {
      const text = [
        vendor.name,
        vendor.note,
        vendor.source,
        ...vendor.models.flatMap((m) => [m.name, m.use]),
      ]
      expect(text.join(' '), vendor.id).not.toContain('—')
    }
  })
})
