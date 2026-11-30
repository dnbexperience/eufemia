import { test, expect } from '@playwright/test'

test('shows the edge of the open list in forced colors mode', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit',
    'WebKit does not support forced colors emulation.'
  )
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/web/components/dropdown/demos/')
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

  await page
    .locator('[data-visual-test="dropdown-closed"] .dnb-dropdown__trigger')
    .click()

  const options = page.locator('.dnb-drawer-list__options').first()
  await expect(options).toBeVisible()

  // Forced colors mode removes the shadow that draws the edge, so only an
  // outline shows where the list ends and the page behind it starts
  const edge = await options.evaluate((element) => {
    const style = getComputedStyle(element, '::before')
    return {
      boxShadow: style.boxShadow,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
    }
  })
  expect(edge).toEqual({
    boxShadow: 'none',
    outlineStyle: 'solid',
    outlineWidth: '1px',
    outlineColor: canvasText,
  })
})
