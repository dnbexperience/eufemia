import { test, expect } from '@playwright/test'
import waitForApp from './shared/waitForApp'

test('static code blocks show keyboard focus and scroll with arrow keys', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/web/components/pagination/properties/')
  await waitForApp(page)

  const code = page
    .locator('pre[tabindex="0"]')
    .filter({ hasText: 'otherInternalMethods' })

  await code.locator('..').getByRole('button').press('Tab')
  await expect(code).toBeFocused()
  await expect(code).toHaveCSS('outline-style', 'solid')
  await expect(code).toHaveCSS('outline-width', '3px')
  expect(
    await code.evaluate(
      (element) => element.scrollWidth > element.clientWidth
    )
  ).toBe(true)

  await code.press('ArrowRight')
  await expect
    .poll(() => code.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0)

  await page.emulateMedia({ forcedColors: 'active' })
  await expect(code).toHaveCSS('outline-style', 'solid')
  await expect(code).not.toHaveCSS('outline-width', '0px')
})

test('live code editors show an outer focus outline with a transparent gap', async ({
  page,
}) => {
  await page.goto('/web/components/copy-on-click/')
  await waitForApp(page)

  const demo = page.locator('#Default')
  const editor = demo.locator('.dnb-live-editor')
  const code = editor.locator('pre[contenteditable]')

  await demo
    .getByRole('button', { name: 'Focus mode', exact: true })
    .press('Tab')
  await expect(code).toBeFocused()
  await expect(editor).toHaveCSS('outline-style', 'solid')
  await expect(editor).toHaveCSS('outline-width', '3px')
  await expect(editor).toHaveCSS('outline-offset', '2px')
  await expect(editor).toHaveCSS('box-shadow', 'none')
  await expect(code).toHaveCSS('outline-style', 'none')
  await expect(code).toHaveCSS('box-shadow', 'none')
})
