import { test, expect } from '@playwright/test'
import type { ConsoleMessage, Page } from '@playwright/test'
import isDev from './shared/isDev'
import waitForApp from './shared/waitForApp'

async function openInApp(page: Page, href: string) {
  await page.evaluate((href) => {
    const link = document.createElement('a')
    link.href = href
    document.body.appendChild(link)
    link.click()
  }, href)
}

function captureConsoleErrors(page: Page) {
  const errors: Array<Promise<string[]>> = []
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(readConsoleMessage(message))
    }
  })

  return async () => (await Promise.all(errors)).flat()
}

async function readConsoleMessage(message: ConsoleMessage) {
  const args = message.args()
  if (args.length === 0) {
    return [message.text()]
  }

  return Promise.all(
    args.map(async (argument) => {
      try {
        return await argument.evaluate((value) =>
          value instanceof Error ? value.message : String(value)
        )
      } catch {
        return message.text()
      }
    })
  )
}

function isHydrationError(message: string) {
  return message.includes('#418') || message.includes('Hydration failed')
}

async function markCurrentDocument(page) {
  await page.evaluate(() => {
    ;(
      window as Window & { portalNavigationMarker?: boolean }
    ).portalNavigationMarker = true
  })
}

async function expectCurrentDocument(page) {
  expect(
    await page.evaluate(
      () =>
        (window as Window & { portalNavigationMarker?: boolean })
          .portalNavigationMarker
    )
  ).toBe(true)
}

test('home page hydrates without recoverable errors', async ({ page }) => {
  const getConsoleErrors = captureConsoleErrors(page)

  await page.goto('/')
  await waitForApp(page)

  expect((await getConsoleErrors()).filter(isHydrationError)).toEqual([])
})

test.describe('Page Navigation', () => {
  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test.beforeEach(async ({ page }) => {
      await page.goto('/')
      await page.waitForURL('**/')
    })

    test.skip('noscript element should be visible', async ({ page }) => {
      if (await isDev(page)) {
        return // stop here
      }

      const noscript = page.locator('noscript')
      await expect(noscript).toHaveCount(1)
      await expect(noscript).toBeAttached()
    })

    test('should not be able to open settings', async ({ page }) => {
      if (await isDev(page)) {
        return // stop here
      }

      await page.goto('/web/components/overview/')
      await page.click('#portal-tools', { force: true })
      expect(await page.locator('#switch-grid').count()).toBe(0)
    })

    test('should contain page title and heading', async ({ page }) => {
      if (await isDev(page)) {
        return // stop here
      }

      await page.goto('/web/components/button/')

      const title = await page.title()
      expect(title).toContain('Button | Eufemia')

      const heading = await page.textContent('h1')
      expect(heading).toContain('Button')
    })

    test('should contain button properties page with tab name in title', async ({
      page,
    }) => {
      if (await isDev(page)) {
        return // stop here
      }

      await page.goto('/web/components/button/properties/')

      const title = await page.title()
      expect(title).toContain('Button → Properties | Eufemia')

      const heading = await page.textContent('h2')
      expect(heading).toContain('Properties')
    })

    test.skip('components page should include summary list of components', async ({
      page,
    }) => {
      if (await isDev(page)) {
        return // stop here
      }

      await page.goto('/web/components/overview/')

      const heading = await page.textContent('h1')
      expect(heading).toContain('Components')

      const accordionLinkText = await page.textContent(
        'a[href="/web/components/accordion/"]'
      )
      expect(accordionLinkText).toContain('Accordion')
    })

    test('should navigate to a sub-page via link click', async ({
      page,
    }) => {
      if (await isDev(page)) {
        return // stop here
      }

      await page.goto('/web/components/overview/')

      const href = '/web/components/button/'
      const link = page.locator(`#tab-bar-content a[href="${href}"]`)
      await link.click()

      await page.waitForURL('**/web/components/button/')

      const title = await page.title()
      expect(title).toContain('Button | Eufemia')

      const heading = await page.textContent('h1')
      expect(heading).toContain('Button')
    })
  })

  test.describe('with JavaScript', () => {
    test.use({ viewport: { width: 1280, height: 720 } })

    test.beforeEach(async ({ page }) => {
      await page.goto('/')
      await page.waitForURL('**/')
      await waitForApp(page)
    })

    test('uses client-side navigation for the Design card', async ({
      page,
    }) => {
      await markCurrentDocument(page)
      await page
        .getByRole('navigation', { name: 'Get started', exact: true })
        .getByRole('link', { name: /^Design/ })
        .click()
      await expect(page).toHaveURL('/web/get-started/design-for-web/')
      await expectCurrentDocument(page)
    })

    test('uses client-side navigation for the Develop card', async ({
      page,
    }) => {
      await markCurrentDocument(page)
      await page.getByRole('link', { name: /Develop/ }).click()
      await expect(page).toHaveURL('/web/get-started/quick-start/')
      await expect(
        page.getByRole('heading', { name: 'Quick start', level: 1 })
      ).toBeVisible()
      await expectCurrentDocument(page)
    })

    test('marks the page content as a tab panel only on pages with tabs', async ({
      page,
    }) => {
      await page.goto('/web/components/button/')
      await waitForApp(page)

      const content = page.locator('#tab-bar-content')
      await expect(content).toHaveAttribute('role', 'tabpanel')
      const labelledBy = await content.getAttribute('aria-labelledby')
      await expect(page.locator(`[id="${labelledBy}"]`)).toHaveCount(1)

      await markCurrentDocument(page)
      await openInApp(page, '/web/get-started/quick-start/')
      await expect(
        page.getByRole('heading', { name: 'Quick start', level: 1 })
      ).toBeVisible()
      await expectCurrentDocument(page)

      await expect(content).not.toHaveAttribute('role', 'tabpanel')
      await expect(content).not.toHaveAttribute('aria-labelledby')

      await openInApp(page, '/web/components/button/')
      await expect(
        page.getByRole('heading', { name: 'Button', level: 1 })
      ).toBeVisible()
      await expect(content).toHaveAttribute('role', 'tabpanel')
      await expect(content).toHaveAttribute(
        'aria-labelledby',
        'tab-bar-tab-/web/components/button'
      )
      await expect(
        page.locator('[id="tab-bar-tab-/web/components/button"]')
      ).toHaveCount(1)
    })

    test('does not mark the content of a page with one tab as a tab panel', async ({
      page,
    }) => {
      await page.goto('/web/forms/Form/getData/')
      await waitForApp(page)

      const content = page.locator('#tab-bar-content')
      await expect(page.getByRole('tablist')).toHaveCount(0)
      await expect(content).not.toHaveAttribute('role', 'tabpanel')
      await expect(content).not.toHaveAttribute('aria-labelledby')
    })

    test('prerendered content should stay visible during JS hydration', async ({
      page,
    }) => {
      if (await isDev(page)) {
        return // stop here
      }

      // Go directly to a sub-page (full page load, not SPA navigation)
      await page.goto('/web/components/button/', {
        waitUntil: 'domcontentloaded',
      })

      // The prerendered <h1> should be visible immediately and never
      // flash away while React mounts.
      const heading = page.locator('h1')
      await expect(heading).toContainText('Button', { timeout: 10000 })

      const title = await page.title()
      expect(title).toContain('Button | Eufemia')
    })

    test('hydrates a Portal page without recoverable errors', async ({
      page,
    }) => {
      const getConsoleErrors = captureConsoleErrors(page)

      await page.goto('/web/components/button/')
      await waitForApp(page)

      expect((await getConsoleErrors()).filter(isHydrationError)).toEqual(
        []
      )
    })

    test('home page should show the sidebar menu', async ({ page }) => {
      const sidebar = page.getByRole('navigation', {
        name: 'Section Content Menu',
      })

      await expect(
        sidebar.getByRole('button', { name: 'About', exact: true })
      ).toBeVisible()
      await expect(
        sidebar.getByRole('button', {
          name: 'Design foundations',
          exact: true,
        })
      ).toBeVisible()
      await expect(
        page.getByRole('link', { name: 'Suggest an edit' })
      ).toHaveCount(0)
    })

    test('should contain a Suggest an edit link', async ({ page }) => {
      await page.goto('/web/components/button/')
      await waitForApp(page)

      const editLink = page.getByRole('link', { name: 'Suggest an edit' })

      await expect(editLink).toHaveAttribute(
        'href',
        '/web/contribute/suggest-edit/?page=%2Fweb%2Fcomponents%2Fbutton%2F&source=packages%2Fdnb-design-system-portal%2Fsrc%2Fdocs%2Fweb%2Fcomponents%2Fbutton%2Foverview.mdx'
      )
    })

    test('click on Design should open the designer guide', async ({
      page,
    }) => {
      const titleBeforeClick = await page.title()
      expect(titleBeforeClick).toContain('DNB Design System | Eufemia')

      await page
        .getByRole('navigation', { name: 'Get started', exact: true })
        .getByRole('link', { name: /^Design/ })
        .click()
      await expect(page).toHaveURL('/web/get-started/design-for-web/')
      await waitForApp(page)
      await expect(
        page.getByRole('heading', { name: 'Set up Eufemia Web in Figma' })
      ).toBeVisible()
    })

    test('click on button page should open /web/components/button', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('/web/components/overview/')
      await waitForApp(page)

      const menu = page.getByRole('navigation', {
        name: 'Platform Content Menu',
      })
      await menu.getByRole('link', { name: 'Button', exact: true }).click()
      await page.waitForURL('**/web/components/button**')
      await waitForApp(page)

      await page.waitForFunction(() => document.title.includes('Button'))

      const title = await page.title()
      expect(title).toContain('Button | Eufemia')

      const heading = await page.textContent('h1')
      expect(heading).toContain('Button')
    })

    test.skip('click on properties tab should open /web/components/button/properties/ and include tab name in title', async ({
      page,
    }) => {
      // Vite renders all component content on a single page without tabs.

      await page.goto('/web/components/button/')
      await waitForApp(page)
      const propertiesLink = page.locator(
        'a[href="/web/components/button/properties/"]'
      )
      await propertiesLink.first().waitFor({
        state: 'visible',
        timeout: 10000,
      })
      await propertiesLink.first().click()
      await page.waitForURL('**/web/components/button/properties/')
      await waitForApp(page)

      const title = await page.title()
      expect(title).toContain('Button → Properties | Eufemia')

      const heading = await page.textContent('h2')
      expect(heading).toContain('Properties')
    })

    test.skip('components page should include summary list of components', async ({
      page,
    }) => {
      // Vite does not render component summary links on the listing page.

      await page.goto('/web/components/overview/')
      await waitForApp(page)

      const heading = await page.textContent('h1')
      expect(heading).toContain('Components')

      const accordionLinkText = await page.textContent(
        'a[href="/web/components/accordion/"]'
      )
      expect(accordionLinkText).toContain('Accordion')
    })
  })
})
