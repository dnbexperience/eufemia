import { expect, test } from '@playwright/test'
import waitForApp from './shared/waitForApp'

test.use({ browserName: 'chromium' })

test('contains sidebar wheel scrolling only while its content overflows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1300 })
  await page.goto('/design-system/')
  await waitForApp(page)
  await page.evaluate(() => {
    document.querySelector('main').style.minHeight = '20000px'
  })

  const scroll = page.locator(
    '#portal-sidebar-menu .portal-sidebar-scroll-view'
  )
  const overflow = () =>
    scroll.evaluate(
      (element) => element.scrollHeight - element.clientHeight
    )
  const resetPage = () =>
    page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))

  await test.step('lets a fitting sidebar scroll the page', async () => {
    await expect.poll(overflow).toBe(0)
    await scroll.hover()
    await page.mouse.wheel(0, 400)
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0)
    await expect(scroll).toHaveCSS('overscroll-behavior-y', 'auto')
  })

  const components = scroll.locator(
    '[data-sidebar-menu-id="web-components"] > .dnb-sidebar-menu__accordion__trigger'
  )

  await test.step('updates containment when a group opens and closes', async () => {
    await components.click()
    await expect.poll(overflow).toBeGreaterThan(0)
    await expect(scroll).toHaveCSS('overscroll-behavior-y', 'contain')
    await components.click()
    await expect.poll(overflow).toBe(0)
    await expect(scroll).toHaveCSS('overscroll-behavior-y', 'auto')
  })

  await test.step('contains gestures at both ends after a viewport resize', async () => {
    await page.setViewportSize({ width: 1920, height: 420 })
    await expect.poll(overflow).toBeGreaterThan(0)
    await expect(scroll).toHaveCSS('overscroll-behavior-y', 'contain')
    for (const deltaY of [400, -400]) {
      await page.evaluate(() =>
        window.scrollTo({ top: 1000, behavior: 'instant' })
      )
      await scroll.evaluate((element, deltaY) => {
        element.scrollTo({
          top: deltaY > 0 ? element.scrollHeight : 0,
          behavior: 'instant',
        })
      }, deltaY)
      await scroll.hover()
      await page.mouse.wheel(0, deltaY)
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve())
            )
          })
      )
      expect(await page.evaluate(() => window.scrollY)).toBe(1000)
    }
  })

  await test.step('lets a stylesheet override scroll containment', async () => {
    const style = await page.addStyleTag({
      content:
        '.eufemia-scope--portal .portal-sidebar-scroll-view { overscroll-behavior-y: none; }',
    })
    await expect(scroll).toHaveCSS('overscroll-behavior-y', 'none')
    await style.evaluate((element) => {
      element.parentNode?.removeChild(element)
    })
  })

  await test.step('restores page scrolling when the viewport fits the list', async () => {
    await page.setViewportSize({ width: 1920, height: 1300 })
    await expect.poll(overflow).toBe(0)
    await expect(scroll).toHaveCSS('overscroll-behavior-y', 'auto')
    await resetPage()
    await scroll.hover()
    await page.mouse.wheel(0, 400)
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0)
  })
})
