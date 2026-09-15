import { expect, test } from '@playwright/test'

/**
 * The landing page reveals section by section: what is already on screen
 * cascades on load, the rest enters as it is scrolled to (js/ui/reveal.js).
 *
 * The assertions are about opacity on purpose. `toBeVisible()` looks at the box
 * and at display/visibility and says nothing about opacity, so the smoke test
 * would pass with the whole page faded to nothing — which is the one failure
 * this feature could introduce and the one the module is built to prevent.
 */

/** Everything the home page reveals, in reading order. */
const REVEALED = [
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
]

/** What the opening cascade covers on a desktop viewport. */
const ABOVE_FOLD = '.hero__title'
/** Far enough down that it can only arrive by scrolling. */
const BELOW_FOLD = '.templates__more'

/**
 * Count entrances by wrapping the single API they all go through.
 * @param {import('@playwright/test').Page} page
 */
async function countEntrances(page) {
  await page.addInitScript(() => {
    const counter = /** @type {{ __enters: number }} */ (/** @type {unknown} */ (window))
    counter.__enters = 0

    const real = Element.prototype.animate
    /**
     * @param {Keyframe[] | PropertyIndexedKeyframes | null} keyframes
     * @param {number | KeyframeAnimationOptions} [options]
     * @returns {Animation}
     */
    Element.prototype.animate = function animate(keyframes, options) {
      counter.__enters += 1
      return real.call(this, keyframes, options)
    }
  })
}

/**
 * How many entrances have played so far.
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<number>}
 */
function entrances(page) {
  return page.evaluate(
    () => /** @type {{ __enters?: number }} */ (/** @type {unknown} */ (window)).__enters ?? 0
  )
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} selector
 */
function opacityOf(page, selector) {
  return page.locator(selector).first().evaluate((node) => getComputedStyle(node).opacity)
}

test('the opening cascade plays and settles fully opaque', async ({ page }) => {
  await countEntrances(page)
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'My Agent Studio' })).toBeVisible()

  // Something entered rather than simply appearing.
  await expect.poll(() => entrances(page)).toBeGreaterThan(0)
  await expect.poll(() => opacityOf(page, ABOVE_FOLD)).toBe('1')
})

test('what is below the fold waits, then enters when it is scrolled to', async ({ page }) => {
  await countEntrances(page)
  await page.goto('/')
  await expect.poll(() => opacityOf(page, ABOVE_FOLD)).toBe('1')

  // Held back rather than revealed with the rest: this is the half of the
  // feature that the load cascade alone would not prove.
  expect(await opacityOf(page, BELOW_FOLD)).toBe('0')
  const afterLoad = await entrances(page)

  // The document does not scroll — .page does — and scrollIntoViewIfNeeded
  // walks the real scroll container rather than assuming the window.
  await page.locator(BELOW_FOLD).scrollIntoViewIfNeeded()

  await expect.poll(() => entrances(page)).toBeGreaterThan(afterLoad)
  await expect.poll(() => opacityOf(page, BELOW_FOLD)).toBe('1')
})

test('nothing is left faded after a pass down the page', async ({ page }) => {
  await page.goto('/')
  await page.locator(BELOW_FOLD).scrollIntoViewIfNeeded()

  for (const selector of REVEALED) {
    const nodes = page.locator(selector)
    const count = await nodes.count()
    expect(count, `${selector} should be on the page`).toBeGreaterThan(0)

    for (let i = 0; i < count; i += 1) {
      await expect
        .poll(() => nodes.nth(i).evaluate((node) => getComputedStyle(node).opacity))
        .toBe('1')
    }
  }
})

test('reduced motion gets the page whole and still, with nothing ever hidden', async ({ page }) => {
  await countEntrances(page)
  // Set on the page rather than through `test.use`, which did not reach
  // matchMedia here — and matchMedia is what the JS guard actually reads.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'My Agent Studio' })).toBeVisible()
  expect(await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true)

  // The strong form of "nothing was hidden": a section far below the fold is
  // already fully opaque without a single scroll.
  expect(await opacityOf(page, BELOW_FOLD)).toBe('1')
  expect(await opacityOf(page, ABOVE_FOLD)).toBe('1')
  expect(await entrances(page)).toBe(0)
})
