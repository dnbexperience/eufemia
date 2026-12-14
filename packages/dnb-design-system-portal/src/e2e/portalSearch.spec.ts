import { AxeBuilder } from '@axe-core/playwright'
import { test, expect } from '@playwright/test'
import waitForApp from './shared/waitForApp'
import { querySearch } from 'eufemia-portal-search/api'
import { searchPath } from 'eufemia-portal-search/config'
import {
  loadSearchIndex,
  serializeSearchIndex,
} from 'eufemia-portal-search/index'
import type { SearchRecord } from '../../vite/search/search-records'

test.use({ trace: 'retain-on-failure', screenshot: 'only-on-failure' })

const searchApi = (url: URL) => url.pathname === searchPath
const sections: SearchRecord[] = [
  { title: 'Date picker', hash: 'date-picker' },
  { title: 'Translations', hash: 'translations' },
  { title: 'Shortcuts', hash: 'shortcuts' },
].map(({ title, hash }, index) => ({
  id: hash,
  slug: 'web/components/date-picker/properties',
  url: '/web/components/date-picker/properties/#' + hash,
  title,
  hash,
  pageTitle: 'Date picker',
  headings: [],
  content: 'Custom update behavior described in the section body.',
  keywords: 'custom update '.repeat(2 - index).trim(),
  platform: ['web'],
}))
const buttons: SearchRecord[] = [1, 2, 3].map((index) => ({
  id: 'button-' + index,
  slug: 'web/components/button',
  url: '/web/components/button/#button-' + index,
  title: 'Button',
  hash: 'button-' + index,
  pageTitle: 'Button',
  headings: [],
  content: 'Use Button to confirm an action.',
  keywords: '',
  platform: ['web'],
}))
const platformButtons: SearchRecord[] = (['web', 'android'] as const).map(
  (platform) => ({
    id: platform,
    slug: platform + '/components/button',
    url: '/' + platform + '/components/button/',
    title: platform + ' button',
    hash: '',
    pageTitle: platform + ' button',
    headings: [],
    content: '',
    keywords: 'platform switch',
    platform: [platform],
  })
)
const index = loadSearchIndex(
  serializeSearchIndex([...sections, ...buttons, ...platformButtons])
)

test.beforeEach(async ({ page }) => {
  await page.route(searchApi, async (route) => {
    const { search } = new URL(route.request().url())
    const json = await querySearch(
      search,
      async () => ({ id: 'local', index }),
      'local'
    )
    await route.fulfill({ json })
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/web/components/overview/')
  await waitForApp(page)
})

test('keeps search and settings right aligned while search expands', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const search = page.locator('header.sticky-menu .portal-search')
  const portalTools = page.locator('header.sticky-menu #portal-tools')

  for (const width of [1440, 1200, 1121, 1120, 800, 640, 375]) {
    await test.step(`aligns collapsed and focused search at ${width}px`, async () => {
      await page.setViewportSize({ width, height: 800 })
      for (const focused of [false, true]) {
        if (focused) {
          await search.locator('input').focus()
        } else {
          await page.locator('h1').click()
        }
        await expect(search).toBeVisible()
        await expect
          .poll(async () =>
            portalTools.evaluate((element) => {
              const padding = innerWidth > 960 ? 32 : 16
              return Math.abs(
                document.documentElement.clientWidth -
                  padding -
                  element.getBoundingClientRect().right
              )
            })
          )
          .toBeLessThan(1)
        const gap = await portalTools.evaluate((element) => {
          const search = document.querySelector('header .portal-search')
          return (
            element.getBoundingClientRect().left -
            search.getBoundingClientRect().right
          )
        })
        expect(gap).toBeCloseTo(8, 0)

        if (focused) {
          const input = search.locator('input')
          const before = await search.boundingBox()
          for (const value of ['b', 'button', '']) {
            await input.fill(value)
            await page.evaluate(
              () =>
                new Promise<void>((resolve) => {
                  requestAnimationFrame(() =>
                    requestAnimationFrame(() => resolve())
                  )
                })
            )
            const after = await search.boundingBox()
            expect(after.width).toBeCloseTo(before.width, 0)
            expect(after.x).toBeCloseTo(before.x, 0)
          }
        }
      }
    })
  }
})

test('keeps header and hero results aligned across screen sizes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [id, url, widths] of [
    [
      'portal-search',
      '/web/components/overview/',
      [320, 375, 640, 641, 1440],
    ],
    ['portal-home-search', '/', [375, 639, 641, 1100, 1440]],
  ] as const) {
    await page.goto(url)
    await waitForApp(page)
    await page.evaluate(() => document.fonts.ready)
    const input = page.locator(`#${id}`)
    const search = page.locator('.portal-search').filter({ has: input })
    const results = page.locator(`#${id}-ul`)
    const panel = page.locator('.dnb-search__panel:visible')

    for (const width of widths) {
      await test.step(`${id} at ${width}px`, async () => {
        await page.setViewportSize({ width, height: 800 })
        await input.fill('')
        await input.focus()
        await input.fill('date')
        await expect(results.getByRole('option')).toHaveCount(3)

        await expect
          .poll(async () => {
            const panelBox = await panel.boundingBox()
            const inputBox = await search.boundingBox()
            const expectedWidth = Math.min(
              Math.max(inputBox.width, 340),
              560,
              width - 32
            )
            return panelBox.width - expectedWidth
          })
          .toBeCloseTo(0, 0)
        const box = await panel.boundingBox()
        const inputBox = await search.boundingBox()
        expect(box.x).toBeGreaterThanOrEqual(15)
        expect(box.x + box.width).toBeLessThanOrEqual(width - 15)
        const alignedX =
          id === 'portal-search'
            ? inputBox.x + inputBox.width - box.width
            : inputBox.x
        expect(
          Math.abs(
            box.x -
              Math.max(16, Math.min(alignedX, width - box.width - 16))
          )
        ).toBeLessThan(1)
        for (const delta of [64, -64]) {
          await page.evaluate((delta) => window.scrollBy(0, delta), delta)
          await expect
            .poll(async () => {
              const resultsBox = await panel.boundingBox()
              const field = await input.boundingBox()
              return Math.min(
                Math.abs(resultsBox.y - field.y - field.height - 8),
                Math.abs(field.y - resultsBox.y - resultsBox.height - 8)
              )
            })
            .toBeLessThan(1)
        }
        await input.press('Escape')
      })
    }
  }

  await test.step('shows a complete hero result in a short mobile viewport', async () => {
    const input = page.locator('#portal-home-search')
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 495 })
      await input.evaluate((element) => {
        window.scrollTo(
          0,
          element.getBoundingClientRect().top + window.scrollY - 264
        )
      })
      await input.fill('confirm')
      const options = page.getByRole('option')
      await expect(options).toHaveCount(3)
      await expect(options.first()).toBeInViewport({ ratio: 1 })
      await expect
        .poll(() =>
          options.first().evaluate((element) => {
            const row = element.getBoundingClientRect()
            const list = element.closest('[role="listbox"]')
            const viewport = list.getBoundingClientRect()
            return row.top >= viewport.top && row.bottom <= viewport.bottom
          })
        )
        .toBe(true)
      await input.press('Escape')
      await input.fill('')
    }
  })
})

test('keeps the platform chips clickable near the panel corners on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.locator('#portal-search').fill('date')
  await expect(page.getByRole('option')).toHaveCount(3)

  const web = page.getByRole('radio', { name: 'Web', exact: true })
  await web.click({ position: { x: 4, y: 4 }, timeout: 5000 })
  await expect(web).toBeFocused()
})

test('keeps keyboard-focused results readable in dark mode', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('body')).toHaveClass(
    /eufemia-theme__color-scheme--dark/
  )

  const input = page.locator('#portal-search')
  await input.fill('button')
  const option = page.getByRole('option').first()
  await expect(option).toContainText('Use Button to confirm an action.')
  await expect(option).toBeVisible()
  const optionId = await option.getAttribute('id')
  await input.press('ArrowDown')
  await expect(input).toHaveAttribute('aria-activedescendant', optionId)

  const result = await new AxeBuilder({ page })
    .include(`#${optionId}`)
    .withRules(['color-contrast'])
    .analyze()

  expect(result.violations).toEqual([])
  await expect(option).toHaveCSS('outline-style', 'solid')
})

test('opens the third section with the keyboard and focuses its anchor', async ({
  page,
}) => {
  await page.addStyleTag({
    content:
      'code { font-family: DNBMono, Arial, sans-serif !important; }',
  })
  await page.evaluate(() => {
    document.fonts.forEach((font) => {
      font.display = 'swap'
    })
  })
  let releaseFonts: () => void
  const fontsReleased = new Promise<void>((resolve) => {
    releaseFonts = resolve
  })
  await page.route(/DNBSansMono.*\.woff2?(?:\?|$)/i, async (route) => {
    await fontsReleased
    await route.continue()
  })

  const input = page.locator('#portal-search')
  await input.fill('custom update')
  const options = page.getByRole('option')
  await expect(options).toHaveCount(3)
  await expect(options.nth(2)).toContainText('Custom update behavior')
  await expect(options.locator('a, button')).toHaveCount(0)
  for (let index = 0; index < 3; index++) {
    await input.press('ArrowDown')
  }
  await expect(input).toHaveAttribute(
    'aria-activedescendant',
    'option-portal-search-2'
  )
  await input.press('Enter')
  await expect(page).toHaveURL(
    '/web/components/date-picker/properties/#shortcuts'
  )
  const heading = page
    .locator('main h2')
    .filter({ has: page.locator('#shortcuts') })
  await heading.waitFor()
  await page.waitForFunction(() => document.fonts.status === 'loading')
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      )
  )
  releaseFonts()
  await page.evaluate(() => document.fonts.ready)
  await expect(heading).toBeInViewport()
  await expect(heading).toBeFocused()

  await test.step('focuses the section again when it is already open', async () => {
    await input.fill('custom update behavior')
    await expect(options).toHaveCount(3)
    await options.nth(2).click()
    await expect(heading).toBeFocused()
    await expect(heading).toBeInViewport()
    await expect(options).toHaveCount(0)
  })
})

test('clears sections and tabs out of results without scrolling the page', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => window.scrollTo(0, 208))
  const input = page.locator('#portal-search')
  await input.fill('custom update')
  await expect(page.getByRole('option')).toHaveCount(3)
  const scrollY = await page.evaluate(() => window.scrollY)
  await input.press('Tab')
  const clear = page.locator('header .dnb-input--clear button')
  await expect(clear).toBeFocused()
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY)
  await clear.press('Tab')
  const web = page.getByRole('radio', { name: 'Web', exact: true })
  await expect(web).toBeFocused()
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY)
  await web.press('Tab')
  await expect(page.locator('#portal-tools')).toBeFocused()
  await expect(page.getByRole('option')).toHaveCount(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY)
  await input.focus()
  await input.fill('custom update')
  await expect(page.getByRole('option')).toHaveCount(3)
  await clear.click()
  await expect(input).toHaveValue('')
  await expect(page.getByRole('option')).toHaveCount(0)
})

test('switches platforms with the keyboard and keeps chips available with no results', async ({
  page,
}) => {
  const input = page.locator('#portal-search')
  await input.fill('platform switch')
  await expect(page.getByRole('option')).toHaveText('web button')
  const web = page.getByRole('radio', { name: 'Web', exact: true })
  const ios = page.getByRole('radio', { name: 'iOS', exact: true })
  const android = page.getByRole('radio', {
    name: 'Android',
    exact: true,
  })
  await expect(web).toBeChecked()
  await input.press('ArrowDown')
  await expect(input).toBeFocused()
  await expect(input).toHaveAttribute(
    'aria-activedescendant',
    'option-portal-search-0'
  )
  await expect(web).toBeChecked()
  await input.press('Tab')
  const clear = page.locator('header .dnb-input--clear button')
  await expect(clear).toBeFocused()
  await clear.press('Tab')
  await expect(web).toBeFocused()
  await web.press('ArrowDown')
  await expect(ios).toBeFocused()
  await expect(ios).toBeChecked()
  await expect(page.locator('[data-item="noOptions"]')).toBeVisible()
  await ios.press('ArrowRight')
  await expect(android).toBeFocused()
  await expect(android).toBeChecked()
  await expect(page.getByRole('option')).toHaveText('android button')
  await expect(android).toBeFocused()
  await android.press('ArrowUp')
  await expect(ios).toBeFocused()
  await expect(ios).toBeChecked()
  await expect(page.locator('[data-item="noOptions"]')).toBeVisible()
  await ios.press('ArrowLeft')
  await expect(web).toBeFocused()
  await expect(web).toBeChecked()
  await expect(page.getByRole('option')).toHaveText('web button')
  await web.press('Shift+Tab')
  await expect(clear).toBeFocused()
  await clear.press('Shift+Tab')
  await expect(input).toBeFocused()
  await input.press('ArrowDown')
  await expect(input).toHaveAttribute(
    'aria-activedescendant',
    'option-portal-search-0'
  )
  await expect(web).toBeChecked()
  await expect(input).toHaveValue('platform switch')
})

test('shows an outage in the search panel and recovers on the next query', async ({
  page,
}) => {
  await page.route(searchApi, async (route) => {
    const { searchParams } = new URL(route.request().url())
    if (searchParams.get('q') === 'button') {
      await route.fulfill({ status: 503 })
    } else {
      await route.fallback()
    }
  })

  const input = page.locator('#portal-search')
  const panel = page.locator('.dnb-search__panel:visible')
  await input.fill('button')
  const message = panel.getByText(
    'Search is temporarily unavailable. Try again.'
  )
  await expect(message).toBeVisible()
  await expect(panel.getByText('No results found')).toHaveCount(0)
  await expect(panel.getByRole('radio', { name: 'Web' })).toBeVisible()
  await input.press('ArrowDown')
  await input.press('Enter')
  await expect(page).toHaveURL('/web/components/overview/')
  await expect(input).toBeFocused()

  await input.fill('platform switch')
  await expect(panel.getByRole('option')).toHaveText('web button')
  await expect(message).toHaveCount(0)
})

test('queries the built index and opens a documentation anchor without AbortSignal.timeout', async ({
  page,
}) => {
  await page.unroute(searchApi)
  await page.evaluate(() => Reflect.deleteProperty(AbortSignal, 'timeout'))
  const input = page.locator('#portal-search')
  await input.fill('keyboard shortcut')
  const result = page
    .getByRole('option')
    .filter({ hasText: 'Keyboard shortcut' })
    .filter({ hasText: 'Search' })
    .first()
  await result.click()
  await expect(page).toHaveURL('/web/components/search/#keyboard-shortcut')
  await expect(
    page.getByRole('heading', { name: 'Keyboard shortcut', level: 4 })
  ).toBeFocused()
})
