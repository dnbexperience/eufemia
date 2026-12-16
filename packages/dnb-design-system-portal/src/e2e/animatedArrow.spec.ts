import { expect, test } from '@playwright/test'
import waitForApp from './shared/waitForApp'

test('holds the animated arrow while its button is hovered', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/web/components/icon/#in-a-button')
  await waitForApp(page)

  const button = page.getByRole('button', {
    name: 'Continue',
    exact: true,
  })
  await expect(button).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  const getArrowOffset = () =>
    button.evaluate(async (element) => {
      const arrow = element.querySelector('svg')
      await Promise.all(
        arrow.getAnimations().map((animation) => animation.finished)
      )

      return (
        arrow.querySelector('path').getBoundingClientRect().right -
        element.getBoundingClientRect().right
      )
    })

  const resting = await getArrowOffset()
  await button.hover()
  expect(await getArrowOffset()).toBeGreaterThan(resting)

  await page.mouse.move(0, 0)
  expect(await getArrowOffset()).toBeCloseTo(resting, 1)
})
