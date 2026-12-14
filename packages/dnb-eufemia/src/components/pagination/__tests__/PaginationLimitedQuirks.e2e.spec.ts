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

async function stepLinks(page: Page) {
  await page.goto('/web/components/pagination/?data-visual-test=true')

  const bar = page.locator(
    '[data-visual-test="pagination-href"] .dnb-pagination__bar__inner'
  )
  await expect(bar.locator('.dnb-anchor').first()).toBeVisible()

  return bar.evaluate((element) => {
    const barBox = element.getBoundingClientRect()

    return Array.from(
      element.querySelectorAll(
        '.dnb-pagination__button--prev, .dnb-pagination__button--next'
      )
    ).map((link) => {
      const box = link.getBoundingClientRect()

      return {
        top: box.top - barBox.top,
        height: box.height,
      }
    })
  })
}

test('keeps the size of icon-only step links in Limited Quirks mode', async ({
  page,
}) => {
  const standards = await test.step('render in standards mode', () =>
    stepLinks(page))

  const limitedQuirks =
    await test.step('render in Limited Quirks mode', async () => {
      await useLimitedQuirksMode(page)
      return stepLinks(page)
    })

  expect(standards).toHaveLength(2)
  expect(limitedQuirks).toEqual(standards)
})

test('leaves skeleton step links without the alignment character', async ({
  page,
}) => {
  const css = compileString(
    `@use 'style/dnb-ui-core.scss';
     @use 'components/pagination/style/dnb-pagination.scss';`,
    { loadPaths: [path.resolve(__dirname, '../../..')], quietDeps: true }
  ).css

  // Chromium paints the character as a block with the skeleton font
  const link = (className: string) =>
    `<a class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--prev ${className}" href="#prev" aria-label="Previous"></a>`

  await page.setContent(`<!DOCTYPE html>
    <style>${css}</style>
    <div class="dnb-pagination__bar__inner">
      ${link('')}
      ${link('dnb-skeleton dnb-skeleton--font')}
    </div>`)

  const contents = await page
    .locator('.dnb-pagination__button--prev')
    .evaluateAll((links) =>
      links.map((element) => getComputedStyle(element, '::before').content)
    )

  expect(contents).toEqual(['"\u2060"', 'none'])
})
