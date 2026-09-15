import { describe, expect, it } from 'vitest'
import { LLM_VENDORS, VENDORS_VERIFIED_ON } from '../../js/data/llm-vendors.js'

/**
 * The shelf of models behind the "Qual cérebro encaixar?" slide.
 *
 * Two kinds of rule here, and the second kind is the unusual one.
 *
 * The first is ordinary data hygiene: unique ids, one recommendation each.
 *
 * The second pins the *layout* from the data side, and it exists because the
 * block's floors are in CSS as pixel values. The shelf holds four rows open and
 * the company line holds two lines open (css/keynote-blocks.css) so that picking
 * a company with three models after one with four does not shift the whole
 * composition, the drawing included. Those floors are only correct while no
 * company has more than four models and no line wraps past the height budgeted
 * for it. A caption two words longer is exactly the sort of edit nobody would
 * think to re-measure, so the budget is asserted here rather than written in a
 * comment nobody reads.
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

  it.each(LLM_VENDORS.map((vendor) => [vendor.name, vendor]))(
    '%s fits the shelf',
    (_name, vendor) => {
      // Four rows is what .knote-picker__models holds open.
      expect(vendor.models.length, 'models').toBeGreaterThanOrEqual(2)
      expect(vendor.models.length, 'models').toBeLessThanOrEqual(4)

      // Two lines each at the column's width, so every row is the same height.
      // These are the companies' own sentences, so the cap is what the layout
      // can hold rather than a house style: past this a row grows to three lines
      // and the floor below stops matching the tallest shelf.
      for (const model of vendor.models) {
        expect(model.use.length, `${model.name}: ${model.use}`).toBeLessThanOrEqual(105)
      }

      // Two lines, which is what .knote-picker__note holds open.
      expect(vendor.note.length, vendor.note).toBeLessThanOrEqual(80)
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
