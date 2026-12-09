import { test, expect, type Page } from '@playwright/test'
import { compileString } from 'sass'
import path from 'node:path'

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

test('lets verticalAlign on the row or cell position the chevron', async ({
  page,
}) => {
  const css = compileString(
    `@use 'style/dnb-ui-core.scss';
     @use 'components/table/style/dnb-table.scss';`,
    { loadPaths: [path.resolve(__dirname, '../../..')], quietDeps: true }
  ).css

  const row = (rowClass: string, cellClass = '') => `
    <tr class="dnb-table__tr dnb-table__tr--clickable ${rowClass}">
      <td class="dnb-table__td">Row</td>
      <td class="dnb-table__td dnb-table__td__button-icon ${cellClass}">
        <span class="dnb-table__button"></span>
      </td>
    </tr>`

  await page.setContent(`<!DOCTYPE html>
    <style>${css}</style>
    <table class="dnb-table">
      <tbody>
        ${row('')}
        ${row('dnb-table__tr--vertical-align-top')}
        ${row('dnb-table__tr--vertical-align-bottom')}
        ${row('dnb-table__tr--vertical-align-top', 'dnb-table__td--vertical-align-bottom')}
      </tbody>
    </table>`)

  const alignments = await page
    .locator('.dnb-table__td__button-icon')
    .evaluateAll((cells) =>
      cells.map((cell) => getComputedStyle(cell).verticalAlign)
    )

  expect(alignments).toEqual(['middle', 'top', 'bottom', 'bottom'])
})
