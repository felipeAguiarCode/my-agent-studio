import { describe, expect, it } from 'vitest'
import { LLM_VENDORS } from '../../js/data/llm-vendors.js'
import { MODEL_STATS, MODEL_STATS_VERIFIED_ON, blendedPrice, getModelStats, taskCost } from '../../js/data/model-stats.js'

/**
 * The numbers behind the model card's hover window. Each model on the shelf has
 * its row, and a row is either a number or an honest null: the window says
 * "não publicado" rather than show a guess.
 */
describe('the model numbers', () => {
  it('says when they were last checked', () => {
    expect(MODEL_STATS_VERIFIED_ON).toMatch(/\d{4}$/)
  })

  it.each(LLM_VENDORS.flatMap((vendor) => vendor.models.map((model) => [`${vendor.id}/${model.name}`, vendor.id, model.name])))(
    '%s has its numbers',
    (_key, vendorId, name) => {
      const stats = getModelStats(vendorId, name)
      expect(stats).toBeDefined()
      for (const value of [stats?.input, stats?.output, stats?.cached, stats?.context, stats?.maxOutput, stats?.speed]) {
        if (value !== null) expect(value).toBeGreaterThanOrEqual(0)
      }
      expect(stats?.source.length).toBeGreaterThan(8)
      if (stats?.released) expect(stats.released).toMatch(/^\d{4}-\d{2}$/)
      // A missing price is explained, never left as a bare blank.
      if (stats?.input === null) expect(stats.note).toBeTruthy()
    }
  )

  it('has no row for a model that is not on the shelf', () => {
    const shelf = new Set(LLM_VENDORS.flatMap((vendor) => vendor.models.map((model) => `${vendor.id}/${model.name}`)))
    for (const key of Object.keys(MODEL_STATS)) expect(shelf.has(key), key).toBe(true)
  })

  it('blends three parts of input to one of output, and prices a typical task', () => {
    const stats = /** @type {import('../../js/data/model-stats.js').ModelStats} */ ({
      input: 2,
      output: 10,
      cached: null,
      context: null,
      maxOutput: null,
      speed: null,
      released: null,
      source: 'example.com/pricing',
    })
    expect(blendedPrice(stats)).toBe(4)
    // 20 mil lidos a US$ 2 e 2 mil escritos a US$ 10, por milhão.
    expect(taskCost(stats)).toBeCloseTo(0.06)
    expect(blendedPrice({ ...stats, input: null })).toBeNull()
  })
})
