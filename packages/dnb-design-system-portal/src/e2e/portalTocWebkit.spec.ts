import { test, expect } from '@playwright/test'

test.use({ browserName: 'webkit' })

test.describe('Portal table of contents', () => {
  test('starts a new page at the top after leaving a long page in WebKit', async ({
    page,
  }) => {
    for (const width of [1440, 1194]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/web/components/card/')
      await expect(page.locator('html')).toHaveAttribute(
        'data-portal-ready',
        'true'
      )
      await page.evaluate(() =>
        window.scrollTo({
          top: document.documentElement.scrollHeight,
          behavior: 'instant',
        })
      )
      const link = page
        .locator('#portal-sidebar-menu')
        .getByRole('link', { name: 'Button', exact: true })
      await link.click()
      await expect(page).toHaveURL(/\/web\/components\/button\/?$/)
      await expect(page.locator('main h1')).toHaveText('Button#')
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    }
  })
})
