import { test, expect } from '@playwright/test'

test.describe('useTableKeyboardNavigation', () => {
  test('scrolls a partly visible focused element into view', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 600, height: 720 })
    await page.goto(
      '/web/components/table/visual-tests/keyboard-navigation/'
    )
    await expect(page.locator('html')).toHaveAttribute(
      'data-portal-ready',
      'true'
    )

    const scrollView = page.locator('.dnb-table__scroll-view')
    const hiddenWidth = () =>
      scrollView.evaluate((element) => {
        const view = element.getBoundingClientRect()
        const left = view.left + element.clientLeft
        const right = left + element.clientWidth
        const rect = document.activeElement.getBoundingClientRect()

        return (
          Math.round(Math.max(0, left - rect.left)) +
          Math.round(Math.max(0, rect.right - right))
        )
      })

    const first = page.getByRole('button', { name: 'Button 0-0' })
    await first.focus()
    await page.keyboard.press('Shift')

    for (const [key, name] of [
      ['ArrowRight', 'Button 0-1'],
      ['ArrowRight', 'Button 0-2'],
      ['ArrowRight', 'Button 0-3'],
      ['ArrowRight', 'Button 0-4'],
      ['ArrowRight', 'Button 0-5'],
      ['ArrowDown', 'Button 1-5'],
      ['ArrowLeft', 'Button 1-4'],
      ['ArrowLeft', 'Button 1-3'],
      ['ArrowLeft', 'Button 1-2'],
      ['ArrowLeft', 'Button 1-1'],
    ]) {
      await test.step(`${key} to ${name}`, async () => {
        await page.keyboard.press(key)
        await expect(page.getByRole('button', { name })).toBeFocused()
        await expect.poll(hiddenWidth).toBe(0)
      })
    }
  })
})
