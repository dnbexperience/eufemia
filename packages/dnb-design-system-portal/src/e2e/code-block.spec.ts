import { test, expect } from '@playwright/test'
import waitForApp from './shared/waitForApp'

test.describe('CodeBlock', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/web/components/textarea/')

    // Check if app is mounted
    await waitForApp(page)
  })

  test('should tab to next element, also after a code change', async ({
    page,
  }) => {
    // The demos come after the examples of the overview
    const textareaList = page.locator(
      'xpath=//*[@id="demos"]/following::textarea'
    )
    const preList = page.locator('xpath=//*[@id="demos"]/following::pre')

    // Set our starting point
    textareaList.nth(0).focus()

    await expect(textareaList.nth(0)).toBeFocused()

    // Tab past the toolbar (Copy button + StackBlitz button + Dark mode checkbox + Focus mode button) to reach the code editor
    await page.keyboard.down('Tab')
    await page.keyboard.down('Tab')
    await page.keyboard.down('Tab')
    await page.keyboard.down('Tab')
    await page.keyboard.down('Tab')

    await expect(preList.nth(0)).toBeFocused()

    await page.keyboard.down('Tab')

    await expect(
      page.getByRole('link', {
        name: 'Link to Placeholder',
      })
    ).toBeFocused()

    await page.keyboard.down('Tab')

    await expect(textareaList.nth(1)).toBeFocused()

    // Tab past the toolbar (Copy button + StackBlitz button + Dark mode checkbox + Focus mode button) to reach the code editor
    await page.keyboard.down('Tab')
    await page.keyboard.down('Tab')
    await page.keyboard.down('Tab')
    await page.keyboard.down('Tab')
    await page.keyboard.down('Tab')

    await expect(preList.nth(1)).toBeFocused()

    // Make code change. Press (down and up) like a user does: with the key
    // still held down, older Firefox kept the focus in the editor.
    await page.keyboard.press('Space')

    // The editor uses tabMode="focus", so Tab still moves on
    await page.keyboard.press('Tab')

    await expect(
      page.getByRole('link', {
        name: 'Link to Label above',
      })
    ).toBeFocused()
  })
})
