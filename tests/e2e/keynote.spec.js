import { expect, test } from '@playwright/test'
import { KEYNOTE } from '../../js/data/keynote.js'
import { KEYNOTE_AGENTIC } from '../../js/data/keynote-agentic.js'

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} title
 */
const openTrack = async (page, title) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Como funciona?' }).click()
  await page.locator('.keynote__track', { hasText: title }).click()
}

/*
 * The narrating track is a storybook: the tale in a bubble beside the figure,
 * the lesson on a card under its own heading, a few short points. This pins the
 * shape, so a later edit cannot quietly put the wall of text back.
 */
test('the first track reads like a storybook page', async ({ page }) => {
  await openTrack(page, 'Meu primeiro agente')

  for (const [index, slide] of KEYNOTE.entries()) {
    await expect(page.locator('.keynote__title')).toHaveText(slide.title)

    // The tale is told by the picture: under the figure, unless the slide's
    // first column is taken by blocks.
    const bubble = slide.blocks?.length
      ? page.locator('.keynote__copy .keynote__bubble')
      : page.locator('.keynote__art .keynote__bubble')
    await expect(bubble, slide.id).toContainText(slide.story.slice(0, 24))

    await expect(page.locator('.keynote__takeaway .keynote__lesson'), slide.id).toContainText(
      slide.lesson.slice(0, 24)
    )
    await expect(page.locator('.keynote__point'), slide.id).toHaveCount(slide.points?.length ?? 0)

    if (index < KEYNOTE.length - 1) await page.keyboard.press('ArrowRight')
  }
})

test('every slide of the first track has scenery, not a bare figure', async ({ page }) => {
  await openTrack(page, 'Meu primeiro agente')

  for (const [index, slide] of KEYNOTE.entries()) {
    await expect(page.locator('.keynote__title')).toHaveText(slide.title)
    // The figure is a sticker of its own; scenery means at least one more.
    const stickers = await page.locator('.keynote__art svg.puppet [data-sticker]').count()
    expect(stickers, slide.id).toBeGreaterThan(0)
    if (index < KEYNOTE.length - 1) await page.keyboard.press('ArrowRight')
  }
})

test('the agentic track keeps its argument layout', async ({ page }) => {
  await openTrack(page, 'Sistemas agênticos')

  await expect(page.locator('.keynote__title')).toHaveText(KEYNOTE_AGENTIC[0].title)
  await expect(page.locator('.keynote__takeaway')).toHaveCount(0)
  await expect(page.locator('.keynote__bubble')).toHaveCount(0)
  await expect(page.locator('.keynote__copy .keynote__story')).toBeVisible()
})

/*
 * Reduced motion gets the whole scene, still: every sticker drawn where it
 * belongs, nothing left mid-entrance and nothing hidden.
 */
test('under reduced motion the scenery is all there, and still', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await context.newPage()
  await openTrack(page, 'Meu primeiro agente')

  const running = await page.evaluate(
    () => document.querySelector('.keynote__art svg.puppet')?.getAnimations({ subtree: true }).length ?? -1
  )
  expect(running).toBe(0)
  expect(await page.locator('.keynote__art svg.puppet [data-sticker]').count()).toBeGreaterThan(0)

  await context.close()
})

test('the production line fits the brain someone picks into the puppet', async ({ page }) => {
  await openTrack(page, 'Meu primeiro agente')
  const index = KEYNOTE.findIndex((slide) => slide.id === 'assembly')
  for (let step = 0; step < index; step += 1) await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', { name: 'A linha de produção' })).toBeVisible()

  // Anthropic's belt first, one brain per model.
  const belt = page.locator('.knote--assembly')
  await expect(belt.locator('select')).toHaveValue(String(0))
  await expect(belt.getByRole('button', { name: /^Claude Opus 5.5/ })).toBeVisible()

  await belt.getByRole('button', { name: /^Claude Opus 5.5/ }).click()
  await expect(belt.getByRole('button', { name: /^Claude Opus 5.5/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(belt.getByRole('status')).toHaveText('No boneco: Claude Opus 5.5, da Anthropic.')
  // The brain lights up in the head (the figure's own drawing is the last copy).
  await expect(page.locator('[data-brain-slot] [data-brain-network]').last()).toHaveAttribute('opacity', '1')

  // Another factory, another belt.
  await belt.locator('select').selectOption({ label: 'OpenAI' })
  await expect(belt.getByRole('button', { name: /^GPT-6.2 Sol/ })).toBeVisible()
  await expect(belt.getByRole('button', { name: /^Claude Opus 5.5/ })).toHaveCount(0)
})
