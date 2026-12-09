import { test, expect, type Page } from '@playwright/test'

// Legacy doctypes like this one make browsers render in Limited Quirks mode
const limitedQuirksDoctype =
  '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">'

async function useLimitedQuirksMode(page: Page) {
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') {
      return route.fallback()
    }

    const response = await route.fetch()
    const body = (await response.text()).replace(
      /<!doctype html>/i,
      limitedQuirksDoctype
    )

    return route.fulfill({ response, body })
  })
}

async function chevrons(page: Page) {
  await page.goto('/web/components/table/?data-visual-test=true')

  const rows = page.locator(
    ':is([data-visual-test="table-accordion"], [data-visual-test="table-navigation"]) tbody tr.dnb-table__tr--clickable'
  )
  await expect(rows.first()).toBeVisible()

  return rows.evaluateAll((elements) => {
    return elements.map((row) => {
      const rowBox = row.getBoundingClientRect()
      const icon = row
        .querySelector('.dnb-table__button .dnb-icon')
        .getBoundingClientRect()

      return {
        rowHeight: rowBox.height,
        iconOffset:
          icon.top + icon.height / 2 - (rowBox.top + rowBox.height / 2),
      }
    })
  })
}

test('centers the accordion and navigation chevrons in Limited Quirks mode', async ({
  page,
}) => {
  const standards = await test.step('render in standards mode', () =>
    chevrons(page))

  const limitedQuirks =
    await test.step('render in Limited Quirks mode', async () => {
      await useLimitedQuirksMode(page)
      return chevrons(page)
    })

  for (const { iconOffset } of [...standards, ...limitedQuirks]) {
    expect(Math.abs(iconOffset)).toBeLessThanOrEqual(0.5)
  }
  expect(limitedQuirks).toEqual(standards)
})
