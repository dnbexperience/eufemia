import { test, expect } from '@playwright/test'

test('List task cards keep equal widths and readable content across breakpoints', async ({
  page,
}) => {
  await page.goto('/web/components/list/demos/#responsive-task-cards')

  const payments = page.getByRole('list', {
    name: 'Payments',
    exact: true,
  })
  const agreements = page.getByRole('list', {
    name: 'Agreements',
    exact: true,
  })
  const cards = payments.or(agreements)
  await expect(payments).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  for (const width of [720, 320, 640, 641, 960, 961, 1280]) {
    await test.step(`Layout at ${width}px`, async () => {
      await page.setViewportSize({ width, height: 900 })

      await expect
        .poll(async () => {
          const widths = await cards.evaluateAll((elements) =>
            elements.map(
              (element) => element.getBoundingClientRect().width
            )
          )
          return Math.abs(widths[0] - widths[1])
        })
        .toBeLessThan(1)

      const [first, second] = await cards.evaluateAll((elements) =>
        elements.map((element) => element.getBoundingClientRect().toJSON())
      )
      if (width <= 640) {
        expect(second.y).toBeGreaterThanOrEqual(first.y + first.height)
      } else {
        expect(second.y).toBeCloseTo(first.y, 0)
      }

      for (const card of [payments, agreements]) {
        const title = card.locator('.dnb-list__item__title')
        await expect
          .poll(() =>
            title.evaluate((element) => {
              const bounds = element.getBoundingClientRect()
              const range = document.createRange()
              range.selectNodeContents(element)
              return Array.from(range.getClientRects()).every(
                (rect) =>
                  rect.left >= bounds.left - 1 &&
                  rect.right <= bounds.right + 1
              )
            })
          )
          .toBe(true)
      }
    })
  }

  await test.step('Static badge text is included in action names', async () => {
    await expect(payments.getByRole('button')).toHaveAccessibleName(
      /Payment awaiting approval Due today/
    )
    await expect(agreements.getByRole('button')).toHaveAccessibleName(
      /Agreements awaiting signature 1 unread/
    )
  })
})
