import { test, expect, type Page } from '@playwright/test'

// The color the browser uses for the GrayText system color
const getGrayText = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement('span')
    probe.style.color = 'GrayText'
    document.body.appendChild(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  })

test('shows disabled headers in the disabled system color in forced colors mode', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit',
    'WebKit does not support forced colors emulation.'
  )
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/web/components/accordion/demos/')

  const disabledHeaders = page.locator(
    '[data-visual-test="accordion-disabled"] .dnb-accordion__header'
  )
  await expect(disabledHeaders).toHaveCount(2)

  const grayText = await getGrayText(page)

  for (const header of await disabledHeaders.all()) {
    await expect(header).toHaveAttribute('disabled')
    await expect(header).toHaveCSS('color', grayText)
    await expect(
      header.locator('.dnb-accordion__header__title')
    ).toHaveCSS('color', grayText)
  }

  // An enabled header keeps the normal text color
  const enabledHeader = page
    .locator('.dnb-accordion__header:not([disabled])')
    .first()
  await expect(enabledHeader).toBeVisible()
  await expect(enabledHeader).not.toHaveCSS('color', grayText)
})
