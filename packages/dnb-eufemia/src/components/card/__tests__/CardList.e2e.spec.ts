import { test, expect } from '@playwright/test'

test.describe('Card.List on a small screen', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test.beforeEach(async ({ page }) => {
    await page.goto(
      '/web/components/card/visual-tests/list-stacked-when-small/?data-visual-test'
    )
    await expect(page.locator('html')).toHaveAttribute(
      'data-portal-ready',
      'true'
    )
  })

  test('should not let a card cover the cards beside it', async ({
    page,
  }) => {
    const actions = page.locator(
      '[data-visual-test="card-list-short-cards"] .dnb-card-action'
    )
    await expect(actions).toHaveCount(3)

    for (let i = 0; i < 3; i++) {
      const isOnTop = await actions.nth(i).evaluate((element) => {
        const text = element.querySelector('p').getBoundingClientRect()
        const hit = document.elementFromPoint(
          text.x + text.width / 2,
          text.y + text.height / 2
        )
        return element.contains(hit)
      })
      expect(isOnTop).toBe(true)
    }
  })
})
