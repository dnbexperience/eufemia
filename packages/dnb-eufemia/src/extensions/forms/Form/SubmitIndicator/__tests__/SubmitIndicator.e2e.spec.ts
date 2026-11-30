import { test, expect } from '@playwright/test'

test('keeps the busy dots visible in forced colors mode', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit',
    'WebKit does not support forced colors emulation.'
  )
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/web/forms/Form/SubmitIndicator/demos/')
  await page.waitForFunction(() =>
    document.documentElement.hasAttribute('data-portal-ready')
  )

  // The color the browser uses for the CanvasText system color
  const canvasText = await page.evaluate(() => {
    const probe = document.createElement('span')
    probe.style.color = 'CanvasText'
    document.body.appendChild(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  })

  // Forced colors mode removes the background color, which is the only
  // thing that paints the dots, in both Chromium and Firefox
  const dots = page.locator(
    '[data-visual-test="submit-indicator-with-label"] .dnb-dots-indicator__dot'
  )
  await expect(dots).toHaveCount(3)
  for (const dot of await dots.all()) {
    await expect(dot).toHaveCSS('background-color', canvasText)
  }
})
