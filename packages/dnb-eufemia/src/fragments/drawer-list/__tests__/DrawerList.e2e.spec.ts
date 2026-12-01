import { expect, test, type Locator } from '@playwright/test'
import { PNG } from 'pngjs'

// Computed colors do not include the backplate Chromium can paint behind text.
async function paintedContrast(label: Locator) {
  const clip = await label.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    const rect =
      element instanceof SVGElement
        ? element.getBoundingClientRect()
        : range.getBoundingClientRect()
    // Sample the glyphs, not the padding, rounded corners or adjacent row.
    return {
      x: Math.ceil(rect.left) + 1,
      y: Math.ceil(rect.top) + 1,
      width: Math.floor(rect.width) - 3,
      height: Math.floor(rect.height) - 3,
    }
  })
  const { data } = PNG.sync.read(await label.page().screenshot({ clip }))
  let darkest = 1
  let lightest = 0
  for (let i = 0; i < data.length; i += 4) {
    const luminance = [0.2126, 0.7152, 0.0722].reduce(
      (sum, weight, channel) => {
        const value = data[i + channel] / 255
        return (
          sum +
          weight *
            (value <= 0.04045
              ? value / 12.92
              : ((value + 0.055) / 1.055) ** 2.4)
        )
      },
      0
    )
    darkest = Math.min(darkest, luminance)
    lightest = Math.max(lightest, luminance)
  }
  return (lightest + 0.05) / (darkest + 0.05)
}

test('keeps inline content readable in the selected option in forced colors', async ({
  page,
}) => {
  await page.goto(
    '/web/components/fragments/drawer-list/visual-tests/selected-content/'
  )
  await page.getByRole('combobox', { name: /Account/ }).click()
  await expect(page.locator('html')).toHaveAttribute(
    'data-dnb-drawer-list-active',
    /.+/
  )
  const selected = page.getByRole('option', { selected: true })
  const other = page.getByRole('option', { selected: false })
  await selected.press('ArrowDown')
  await expect(other).toBeFocused()

  for (const colorScheme of ['light', 'dark'] as const) {
    await test.step(colorScheme, async () => {
      await page.emulateMedia({ forcedColors: 'active', colorScheme })
      await expect(other).toHaveCSS('outline-style', 'solid')
      const highlightText = await selected.evaluate(
        (row) => getComputedStyle(row).color
      )
      for (const text of ['Business', 'Account details']) {
        await expect(selected.getByText(text, { exact: true })).toHaveCSS(
          'color',
          highlightText
        )
      }
      for (const text of [
        'Business',
        'Account details',
        'EUR',
        'NO42',
        'New',
        'Priority',
      ]) {
        expect
          .soft(
            await paintedContrast(
              selected.getByText(text, { exact: true })
            ),
            text
          )
          .toBeGreaterThanOrEqual(4.5)
      }
      expect
        .soft(
          await paintedContrast(selected.locator('svg')),
          'Priority icon'
        )
        .toBeGreaterThanOrEqual(3)
    })
  }
})
