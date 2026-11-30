import { test, expect } from '@playwright/test'

for (const variant of ['dialog', 'drawer']) {
  test(`restores tooltip delay and animation after closing a ${variant}`, async ({
    page,
  }) => {
    await page.goto(
      '/web/components/tooltip/visual-tests/modal-dismissal/'
    )
    await page.waitForFunction(() =>
      document.documentElement.hasAttribute('data-portal-ready')
    )

    const trigger = page.getByRole('button', { name: `Open ${variant}` })
    const tooltip = page.getByRole('tooltip')

    await trigger.hover()
    await expect(tooltip).toBeVisible()
    await trigger.click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(tooltip).toHaveCount(0)

    await page.locator('.dnb-modal__close-button').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await page.getByRole('heading', { level: 1 }).click()
    await expect(tooltip).toHaveCount(0)

    await trigger.evaluate((element) => {
      element.addEventListener(
        'mouseenter',
        () => {
          const startedAt = performance.now()
          const observer = new MutationObserver(() => {
            if (document.querySelector('.dnb-tooltip--active')) {
              element.setAttribute(
                'data-tooltip-show-delay',
                String(performance.now() - startedAt)
              )
              observer.disconnect()
            }
          })
          observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class'],
          })
        },
        { once: true }
      )
    })

    await trigger.hover()
    await expect(tooltip).toBeVisible()
    expect(
      Number(await trigger.getAttribute('data-tooltip-show-delay'))
    ).toBeGreaterThanOrEqual(250)
    await expect(tooltip).not.toHaveClass(/dnb-tooltip--no-animation/)
    await expect(tooltip).toHaveCSS('animation-name', 'show-popover')
    await expect(tooltip).toHaveCSS('animation-duration', '0.2s')
  })
}

test('shows the edge of the tooltip in forced colors mode', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit',
    'WebKit does not support forced colors emulation.'
  )
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/web/components/tooltip/demos/')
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
    .locator('[data-visual-test="tooltip-hover"]')
    .getByRole('button', { name: 'Hover' })
    .hover()

  // Forced colors mode removes the fill, so only an outline shows the edge
  const tooltip = page
    .locator('.dnb-tooltip--active')
    .filter({ hasText: 'Button tooltip' })
  await expect(tooltip).toBeVisible()
  await expect(tooltip).toHaveCSS('outline-style', 'solid')
  await expect(tooltip).toHaveCSS('outline-width', '1px')
  await expect(tooltip).toHaveCSS('outline-color', canvasText)

  // The arrow paints over the outline, so it needs an edge of its own
  const arrowEdge = await tooltip
    .locator('.dnb-popover__arrow')
    .evaluate((element) => {
      const style = getComputedStyle(element, '::before')
      return `${style.borderTopStyle} ${style.borderTopWidth} ${style.borderTopColor}`
    })
  expect(arrowEdge).toBe(`solid 1px ${canvasText}`)
})
