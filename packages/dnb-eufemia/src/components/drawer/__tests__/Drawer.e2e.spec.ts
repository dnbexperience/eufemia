import { test, expect } from '@playwright/test'

test('shows the edge of the drawer in forced colors mode', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit',
    'WebKit does not support forced colors emulation.'
  )
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/web/components/drawer/demos/')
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
    .locator('[data-visual-test="simple-drawer"]')
    .getByRole('button', { name: 'Open drawer' })
    .click()

  // Forced colors mode removes the shadow that draws the edge, so only an
  // outline shows where the drawer ends and the page behind it starts
  const drawer = page.locator('.dnb-drawer')
  await expect(drawer).toBeVisible()
  await expect(drawer).toHaveCSS('box-shadow', 'none')
  await expect(drawer).toHaveCSS('outline-style', 'solid')
  await expect(drawer).toHaveCSS('outline-width', '1px')
  await expect(drawer).toHaveCSS('outline-color', canvasText)
})
