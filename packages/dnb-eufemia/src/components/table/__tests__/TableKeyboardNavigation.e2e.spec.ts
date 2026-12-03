import { test, expect, type Page } from '@playwright/test'

// How much of the focused element is outside of the scroll view
const hiddenWidth = (page: Page) =>
  page.locator('.dnb-table__scroll-view').evaluate((element) => {
    const view = element.getBoundingClientRect()
    const left = view.left + element.clientLeft
    const right = left + element.clientWidth
    const rect = document.activeElement.getBoundingClientRect()

    return (
      Math.round(Math.max(0, left - rect.left)) +
      Math.round(Math.max(0, rect.right - right))
    )
  })

test.describe('Table keyboard focus in a scroll view', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 720 })
    await page.goto(
      '/web/components/table/visual-tests/keyboard-navigation/'
    )
    await expect(page.locator('html')).toHaveAttribute(
      'data-portal-ready',
      'true'
    )
  })

  test('scrolls a partly visible element into view with the arrow keys', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Button 0-0' }).focus()
    await page.keyboard.press('Shift')

    for (const [key, name] of [
      ['ArrowRight', 'Button 0-1'],
      ['ArrowRight', 'Button 0-2'],
      ['ArrowRight', 'Button 0-3'],
      ['ArrowRight', 'Button 0-4'],
      ['ArrowRight', 'Button 0-5'],
    ]) {
      await test.step(`${key} to ${name}`, async () => {
        await page.keyboard.press(key)
        await expect(page.getByRole('button', { name })).toBeFocused()
        await expect.poll(() => hiddenWidth(page)).toBe(0)
      })
    }
  })

  test('scrolls a partly visible field into view with Tab and Shift+Tab', async ({
    page,
  }) => {
    await page.getByRole('textbox', { name: 'Input 1-0' }).focus()
    await page.keyboard.press('Shift')

    for (const [key, name] of [
      ['Tab', 'Input 1-1'],
      ['Tab', 'Input 1-2'],
      ['Tab', 'Input 1-3'],
      ['Tab', 'Input 1-4'],
      ['Tab', 'Input 1-5'],
      ['Shift+Tab', 'Input 1-4'],
      ['Shift+Tab', 'Input 1-3'],
      ['Shift+Tab', 'Input 1-2'],
      ['Shift+Tab', 'Input 1-1'],
      ['Shift+Tab', 'Input 1-0'],
    ]) {
      await test.step(`${key} to ${name}`, async () => {
        await page.keyboard.press(key)
        await expect(page.getByRole('textbox', { name })).toBeFocused()
        await expect.poll(() => hiddenWidth(page)).toBe(0)
      })
    }
  })
})
