import { test, expect, type Page } from '@playwright/test'
import { compileString } from 'sass'
import path from 'node:path'

const standardsDoctype = '<!DOCTYPE html>'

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

const compiledCss = () =>
  compileString(
    `@use 'style/dnb-ui-core.scss';
     @use 'components/icon/style/dnb-icon.scss';
     @use 'components/table/style/dnb-table.scss';`,
    { loadPaths: [path.resolve(__dirname, '../../..')], quietDeps: true }
  ).css

const clickableRow = (rowClass: string, content: string) => `
  <tr class="dnb-table__tr dnb-table__tr--clickable ${rowClass}">
    <td class="dnb-table__td">${content}</td>
    <td class="dnb-table__td dnb-table__td__button-icon">
      <span class="dnb-table__button">
        <span class="dnb-icon dnb-icon--medium"><svg width="24" height="24"></svg></span>
      </span>
    </td>
  </tr>`

test('keeps the chevron on the first line of a multi-line row', async ({
  page,
}) => {
  const lines = 'Line 1<br />Line 2<br />Line 3'

  for (const doctype of [standardsDoctype, limitedQuirksDoctype]) {
    await page.setContent(`${doctype}
      <style>${compiledCss()}</style>
      <table class="dnb-table">
        <tbody>
          ${clickableRow('', lines)}
          ${clickableRow('dnb-table__tr--vertical-align-top', lines)}
          ${clickableRow('dnb-table__tr--vertical-align-bottom', lines)}
        </tbody>
      </table>`)

    const [firstLine, top, bottom] = await page
      .locator('tbody tr')
      .evaluateAll((rows) =>
        rows.map((row) => {
          const rowBox = row.getBoundingClientRect()
          const icon = row
            .querySelector('.dnb-icon')
            .getBoundingClientRect()
          const range = document.createRange()
          range.selectNodeContents(row.querySelector('td').firstChild)
          const line = range.getClientRects()[0]

          return {
            fromFirstLine:
              icon.top + icon.height / 2 - (line.top + line.height / 2),
            fromTop: icon.top - rowBox.top,
            fromBottom: rowBox.bottom - icon.bottom,
          }
        })
      )

    expect(Math.abs(firstLine.fromFirstLine)).toBeLessThanOrEqual(0.5)

    // verticalAlign on the row still positions the chevron
    expect(top.fromTop).toBe(0)
    expect(bottom.fromBottom).toBe(0)
  }
})

test('keeps skeleton chevrons aligned without painting the alignment character', async ({
  page,
}) => {
  await page.setContent(`${standardsDoctype}
    <style>${compiledCss()}</style>
    <table class="dnb-table"><tbody>${clickableRow('', 'Row')}</tbody></table>
    <table class="dnb-table dnb-skeleton dnb-skeleton--font"><tbody>${clickableRow('', 'Row')}</tbody></table>`)

  const [loaded, skeleton] = await page
    .locator('tbody tr')
    .evaluateAll((rows) =>
      rows.map((row) => {
        const before = getComputedStyle(
          row.querySelector('.dnb-table__button'),
          '::before'
        )

        return {
          iconTop:
            row.querySelector('.dnb-icon').getBoundingClientRect().top -
            row.getBoundingClientRect().top,

          // Chromium would paint the character as a block with the skeleton font
          visibility: before.visibility,
        }
      })
    )

  expect(skeleton.iconTop).toBe(loaded.iconTop)
  expect([loaded.visibility, skeleton.visibility]).toEqual([
    'hidden',
    'hidden',
  ])
})

test('does not paint the alignment character when the page uses ISO-8859-1', async ({
  page,
}) => {
  await page.route('http://eufemia.test/', (route) =>
    route.fulfill({
      contentType: 'text/html; charset=ISO-8859-1',
      body: Buffer.from(`${limitedQuirksDoctype}
        <style>${compiledCss()}</style>
        <table class="dnb-table"><tbody>${clickableRow('', 'Row')}</tbody></table>`),
    })
  )
  await page.goto('http://eufemia.test/')

  const button = page.locator('.dnb-table__button')
  const withCharacter = await button.screenshot()

  await page.addStyleTag({
    content:
      '.dnb-table__button::before { visibility: hidden !important }',
  })

  expect(await button.screenshot()).toEqual(withCharacter)
})

test('keeps the accessible name of the chevron cell', async ({ page }) => {
  await page.setContent(`${standardsDoctype}
    <style>${compiledCss()}</style>
    <table class="dnb-table">
      <tbody>
        <tr class="dnb-table__tr dnb-table__tr--clickable">
          <td class="dnb-table__td">Row</td>
          <td class="dnb-table__td dnb-table__td__button-icon">
            <span class="dnb-table__button">
              <span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--medium"><svg width="24" height="24"></svg></span>
              <button class="dnb-sr-only" aria-expanded="false">Show more</button>
            </span>
          </td>
        </tr>
      </tbody>
    </table>`)

  await expect(
    page.getByRole('cell', { name: 'Show more', exact: true })
  ).toHaveCount(1)
})
