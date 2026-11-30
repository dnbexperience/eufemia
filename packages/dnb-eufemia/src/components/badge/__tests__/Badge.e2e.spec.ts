import { test, expect } from '@playwright/test'

test('keeps notification badges visible in forced colors mode', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit',
    'WebKit does not support forced colors emulation.'
  )
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/web/components/badge/demos/')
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
  // thing that paints the indicator dot
  const dots = page.locator(
    '[data-visual-test="badge-notification-indicator"] .dnb-badge--indicator'
  )
  expect(await dots.count()).toBeGreaterThan(0)
  for (const dot of await dots.all()) {
    await expect(dot).toHaveCSS('background-color', canvasText)
  }

  // A count keeps its text, and an outline keeps its shape
  const count = page
    .locator(
      '[data-visual-test="badge-notification-numbers"] .dnb-badge--variant-notification'
    )
    .first()
  await expect(count).toHaveCSS('outline-style', 'solid')
  await expect(count).toHaveCSS('outline-color', canvasText)

  // On a highlighted background, like a selected option, the count keeps
  // its own text color, so it does not become the same color as its fill
  await count.evaluate((element) => {
    const parent = element.parentElement as HTMLElement
    parent.style.color = 'HighlightText'
    parent.style.backgroundColor = 'Highlight'
  })
  await expect(count).toHaveCSS('color', canvasText)
})
