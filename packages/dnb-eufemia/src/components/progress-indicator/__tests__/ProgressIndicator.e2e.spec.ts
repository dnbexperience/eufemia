import { test, expect } from '@playwright/test'

test('keeps the indeterminate linear bar visible when reduced motion is requested', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/web/components/progress-indicator/demos/')

  const track = page
    .locator(
      '.dnb-progress-indicator__linear:has(.dnb-progress-indicator__linear__bar1-animation)'
    )
    .first()
  await expect(track).toBeVisible()

  const [trackWidth, ...barWidths] = await track.evaluate((element) =>
    [
      element,
      ...element.querySelectorAll('.dnb-progress-indicator__linear__bar'),
    ].map((node) => node.getBoundingClientRect().width)
  )

  expect(trackWidth).toBeGreaterThan(0)
  expect(barWidths).toEqual([trackWidth, trackWidth])
})

test('shows the value when the circle gets a progress value', async ({
  page,
}) => {
  await page.goto('/web/components/progress-indicator/demos/')

  const circular = page
    .locator(
      '.dnb-progress-indicator__circular:not(.dnb-progress-indicator__circular--has-progress-value)'
    )
    .first()
  await expect(circular).toBeVisible()

  // Let the busy animation run past its delay
  await expect
    .poll(() =>
      circular.evaluate((element) =>
        Number(
          element.querySelector('svg.dark').getAnimations()[0]?.currentTime
        )
      )
    )
    .toBeGreaterThan(400)

  // Make the same DOM changes as React does when the progress property is set to 40
  await circular.evaluate((element) => {
    element.setAttribute('data-switched', '')
    element.classList.add(
      'dnb-progress-indicator__circular--has-progress-value'
    )
    const dark = element.querySelector<SVGElement>('svg.dark')
    dark.classList.add('paused')
    dark.style.strokeDashoffset = '188.496%'
    element.querySelector('svg.dark ~ svg.light').remove()
  })

  const switched = page.locator(
    '.dnb-progress-indicator__circular[data-switched] svg.dark'
  )
  await expect
    .poll(() =>
      switched.evaluate(
        (element) => getComputedStyle(element).strokeDashoffset
      )
    )
    .toBe('188.496%')
})
