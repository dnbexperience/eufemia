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

  expect(contents).toEqual(['"\u2060" / ""', 'none'])
})

test('keeps step links intact when an app reset makes SVGs blocks', async ({
  page,
}) => {
  const css = compileString(
    `@use 'style/dnb-ui-core.scss';
     @use 'components/icon/style/dnb-icon.scss';
     @use 'components/anchor/style/dnb-anchor.scss';
     @use 'components/pagination/style/dnb-pagination.scss';`,
    { loadPaths: [path.resolve(__dirname, '../../..')], quietDeps: true }
  ).css

  const bar = `
    <div class="dnb-pagination__bar__inner">
      <a href="#prev" aria-label="Previous" class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--prev"><span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--inherit-color dnb-icon--default"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path d="M10 3 5 8l5 5"></path></svg></span></a>
      <a href="#1" aria-label="Page 1" class="dnb-a dnb-anchor dnb-pagination__button">1</a>
    </div>`

  const measure = async (styles: string) => {
    await page.setContent(`<!DOCTYPE html>
      ${styles}
      <div class="dnb-core-style">${bar}</div>`)

    return page.evaluate(() => {
      const inner = document
        .querySelector('.dnb-pagination__bar__inner')
        .getBoundingClientRect()
      const svg = document.querySelector('svg').getBoundingClientRect()

      return { barHeight: inner.height, svgTop: svg.top - inner.top }
    })
  }

  // Like Tailwind preflight and other popular CSS resets
  const appReset = 'svg { display: block; vertical-align: middle; }'
  const withoutReset = await measure(`<style>${css}</style>`)

  expect(
    await measure(`<style>${appReset}</style><style>${css}</style>`)
  ).toEqual(withoutReset)

  // Also when Eufemia is in a cascade layer, where unlayered app styles win
  const layered = await measure(
    `<style>@layer eufemia { ${css} }</style><style>${appReset}</style>`
  )
  expect(layered.barHeight).toBe(withoutReset.barHeight)
  expect(Math.abs(layered.svgTop - withoutReset.svgTop)).toBeLessThan(1)
})

test('keeps the size of step links when the page uses ISO-8859-1', async ({
  page,
}) => {
  const css = compileString(
    `@use 'style/dnb-ui-core.scss';
     @use 'style/themes/ui/ui-theme-basis.scss';
     @use 'components/icon/style/dnb-icon.scss';
     @use 'components/anchor/style/dnb-anchor.scss';
     @use 'components/pagination/style/dnb-pagination.scss';`,
    { loadPaths: [path.resolve(__dirname, '../../..')], quietDeps: true }
  ).css

  const linkHeight = async (charset: string) => {
    await page.route(`http://eufemia.test/${charset}`, (route) =>
      route.fulfill({
        contentType: `text/html; charset=${charset}`,
        body: Buffer.from(`<!DOCTYPE html>
          <meta charset="${charset}" />
          <style>${css}</style>
          <div class="dnb-core-style">
            <div class="dnb-pagination__bar__inner">
              <a href="#prev" aria-label="Previous" class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--prev"><span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--inherit-color dnb-icon--default"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path d="M10 3 5 8l5 5"></path></svg></span></a>
              <a href="#1" aria-label="Page 1" class="dnb-a dnb-anchor dnb-pagination__button">1</a>
            </div>
          </div>`),
      })
    )
    await page.goto(`http://eufemia.test/${charset}`)

    return page
      .locator('.dnb-pagination__button--prev')
      .evaluate((element) => element.getBoundingClientRect().height)
  }

  // The alignment character is decoded as several characters
  expect(await linkHeight('ISO-8859-1')).toBe(await linkHeight('UTF-8'))
})

test('keeps the accessible name of step links with text', async ({
  page,
}) => {
  const css = compileString(
    `@use 'style/dnb-ui-core.scss';
     @use 'components/icon/style/dnb-icon.scss';
     @use 'components/anchor/style/dnb-anchor.scss';
     @use 'components/pagination/style/dnb-pagination.scss';`,
    { loadPaths: [path.resolve(__dirname, '../../..')], quietDeps: true }
  ).css

  await page.setContent(`<!DOCTYPE html>
    <style>${css}</style>
    <div class="dnb-pagination__bar__inner">
      <a href="#prev" class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--prev">Previous</a>
      <a href="#1" class="dnb-a dnb-anchor dnb-pagination__button">1</a>
    </div>`)

  await expect(
    page.getByRole('link', { name: 'Previous', exact: true })
  ).toHaveCount(1)
})
