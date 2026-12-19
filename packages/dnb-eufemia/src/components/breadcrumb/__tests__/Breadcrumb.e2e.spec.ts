import { test, expect } from '@playwright/test'

test.use({ viewport: { width: 320, height: 800 } })

test('aligns the icons with the first line of a wrapped label', async ({
  page,
}) => {
  await page.goto(
    '/web/components/breadcrumb/visual-tests/animation/?page=settings'
  )
  const items = page.locator('.dnb-breadcrumb__item')
  await expect(items).toHaveCount(3)
  await page.evaluate(() => document.fonts.ready)

  const offsets = await items.evaluateAll((items) =>
    items.map((item) => {
      const text = item.querySelector('.dnb-anchor, .dnb-p')
      text.textContent =
        'A long page name that should stay readable on narrow screens'

      const middle = (rect: DOMRect) => rect.top + rect.height / 2
      const range = document.createRange()
      range.selectNodeContents(text)
      const lines = range.getClientRects()

      return {
        lines: new Set(Array.from(lines).map(({ top }) => top)).size,
        icon:
          middle(item.querySelector('.dnb-icon').getBoundingClientRect()) -
          middle(lines[0]),
      }
    })
  )

  for (const { lines, icon } of offsets) {
    expect(lines).toBeGreaterThan(1)
    expect(Math.abs(icon)).toBeLessThanOrEqual(1)
  }
})

test('keeps the icons centered when the parent has a taller line height', async ({
  page,
}) => {
  await page.goto(
    '/web/components/breadcrumb/visual-tests/animation/?page=settings'
  )
  const items = page.locator('.dnb-breadcrumb__item')
  await expect(items).toHaveCount(3)
  await page.evaluate(() => document.fonts.ready)

  // The current page text used to inherit this line height,
  // so its chevron was 4px above the text
  const offsets = await items.evaluateAll((items) => {
    const breadcrumb = items[0].closest('.dnb-breadcrumb')
    ;(breadcrumb.parentElement as HTMLElement).style.lineHeight = '2rem'

    return items.map((item) => {
      const text = item.querySelector('.dnb-anchor, .dnb-p')
      const middle = (rect: DOMRect) => rect.top + rect.height / 2
      const range = document.createRange()
      range.selectNodeContents(text)

      return (
        middle(item.querySelector('.dnb-icon').getBoundingClientRect()) -
        middle(range.getClientRects()[0])
      )
    })
  })

  for (const icon of offsets) {
    expect(Math.abs(icon)).toBeLessThanOrEqual(1)
  }
})
