import type { Locator } from '@playwright/test'
import { expect, test } from './shared/homeTest'
import waitForApp from './shared/waitForApp'

const backTabByBrowser = {
  chromium: 'Shift+Tab',
  firefox: 'Shift+Tab',
  webkit: 'Alt+Shift+Tab',
}

function getArrowPosition(link: Locator) {
  return link.evaluate(async (element) => {
    const arrow = element.querySelector('svg')
    await Promise.all(
      arrow.getAnimations().map((animation) => animation.finished)
    )

    const bounds = element.getBoundingClientRect()
    const { x, y, right } = arrow
      .querySelector('path')
      .getBoundingClientRect()
    return {
      x: x - bounds.x,
      y: y - bounds.y,
      right: right - bounds.right,
    }
  })
}

test('holds the resource arrow at full extension while hovered or keyboard focused', async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#resources-heading')
  await waitForApp(page)
  await page.evaluate(() => document.fonts.ready)

  const resources = page.getByRole('navigation', { name: 'Resources' })
  const link = resources.getByRole('link', { name: 'Components' })
  const resting = await getArrowPosition(link)
  expect((await link.locator('svg').boundingBox()).height).toBeCloseTo(
    24,
    1
  )

  await link.hover({ position: { x: 8, y: 12 } })
  const extended = await getArrowPosition(link)
  expect(extended.x).toBeGreaterThan(resting.x)
  expect(extended.y).toBeCloseTo(resting.y, 1)
  expect(extended.right).toBeLessThan(0)

  await page.mouse.move(0, 0)
  expect((await getArrowPosition(link)).x).toBeCloseTo(resting.x, 1)

  await resources.getByRole('link', { name: 'AI', exact: true }).focus()
  const backTab = backTabByBrowser[browserName]
  await page.keyboard.press(backTab)
  await expect(link).toBeFocused()
  await expect(link).toHaveCSS('outline-style', 'solid')
  expect((await getArrowPosition(link)).x).toBeCloseTo(extended.x, 1)

  await page.keyboard.press(backTab)
  await expect(link).not.toBeFocused()
  expect((await getArrowPosition(link)).x).toBeCloseTo(resting.x, 1)
})

test('extends the resource arrow while the hero is offscreen on mobile', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await waitForApp(page)
  await page.evaluate(() => document.fonts.ready)
  await page
    .getByRole('heading', { name: 'Resources' })
    .evaluate((heading) => heading.scrollIntoView({ behavior: 'instant' }))
  await expect(page.locator('[data-portal-home]')).toHaveAttribute(
    'data-motion-hidden'
  )
  await page.mouse.move(380, 95)

  const link = page
    .getByRole('navigation', { name: 'Resources' })
    .getByRole('link', { name: 'Components' })
  const resting = await getArrowPosition(link)
  await link.hover({ position: { x: 8, y: 12 } })
  expect((await getArrowPosition(link)).x).toBeGreaterThan(resting.x)
})

test('keeps the resource arrow still with reduced motion', async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#resources-heading')
  await waitForApp(page)
  await page.evaluate(() => document.fonts.ready)

  const resources = page.getByRole('navigation', { name: 'Resources' })
  const link = resources.getByRole('link', { name: 'Components' })
  const arrow = link.locator('svg')
  const resting = await getArrowPosition(link)

  await link.hover({ position: { x: 8, y: 12 } })
  expect(
    await arrow.evaluate((element) => element.getAnimations())
  ).toEqual([])
  expect(await getArrowPosition(link)).toEqual(resting)

  await page.mouse.move(0, 0)
  await resources.getByRole('link', { name: 'AI', exact: true }).focus()
  await page.keyboard.press(backTabByBrowser[browserName])
  await expect(link).toBeFocused()
  await expect(link).toHaveCSS('outline-style', 'solid')
  expect(
    await arrow.evaluate((element) => element.getAnimations())
  ).toEqual([])
  expect(await getArrowPosition(link)).toEqual(resting)
})
