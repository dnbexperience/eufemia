import { test, expect } from '@playwright/test'

test.describe('with reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/web/components/skip-content/demos/')
  })

  test('moves keyboard focus to the skip button and skips to the target', async ({
    page,
  }) => {
    const skipContent = page
      .locator('.dnb-skip-content:not(.dnb-skip-content__return)')
      .first()
    const helper = skipContent.locator('button.dnb-sr-only')
    await expect(helper).toHaveCount(1)

    // Like a Tab press that lands on the helper button: focus it, then release Tab on it
    await helper.focus()
    await page.keyboard.up('Tab')

    const button = skipContent.locator('.dnb-button')
    await expect(button).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(page.locator('#submit-area')).toBeFocused()
  })
})
