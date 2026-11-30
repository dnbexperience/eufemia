import { test, expect } from '@playwright/test'

test('shows the edge of the dialog in forced colors mode', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit',
    'WebKit does not support forced colors emulation.'
  )
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/web/components/dialog/demos/')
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
    .locator('[data-visual-test="dialog-default"] button')
    .first()
    .click()

  // Forced colors mode removes the shadows that draw the edge, so only an
  // outline shows where the dialog ends and the page behind it starts
  const dialog = page.locator('.dnb-dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveCSS('box-shadow', 'none')
  await expect(dialog).toHaveCSS('outline-style', 'solid')
  await expect(dialog).toHaveCSS('outline-width', '1px')
  await expect(dialog).toHaveCSS('outline-color', canvasText)
})
