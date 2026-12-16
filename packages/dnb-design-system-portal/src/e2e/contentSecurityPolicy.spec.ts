import { test, expect, type Page } from '@playwright/test'
import { searchPath } from 'eufemia-portal-search/config'
import waitForApp from './shared/waitForApp'

test.use({ trace: 'retain-on-failure' })

let violations: string[]

test.beforeEach(async ({ page }) => {
  violations = []
  page.on('console', (message) => {
    if (/Content[- ]Security[- ]Policy/i.test(message.text())) {
      violations.push(message.text())
    }
  })
  await page.exposeFunction('reportCspViolation', (violation: string) => {
    violations.push(violation)
  })
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      ;(
        window as unknown as { reportCspViolation: (v: string) => void }
      ).reportCspViolation(
        `${event.effectiveDirective} blocked ${event.blockedURI} (${event.sourceFile}:${event.lineNumber})`
      )
    })
  })
})

async function open(page: Page, url: string) {
  await page.goto(url)
  await waitForApp(page)

  // The policy is only added to the production build
  test.skip(
    (await page.locator('script[src*="/@vite/client"]').count()) > 0
  )
  await expect(
    page.locator('head > meta[http-equiv="Content-Security-Policy"]')
  ).toHaveCount(1)
}

test.afterEach(() => {
  expect(violations).toEqual([])
})

test('applies a theme from the query parameter', async ({ page }) => {
  await open(page, '/?eufemia-theme=sbanken')

  await expect(page.locator('body')).toHaveClass(/eufemia-theme__sbanken/)
  await expect(
    page.locator('link[data-eufemia-theme="sbanken"]')
  ).toHaveJSProperty('disabled', false)
})

test('switches theme and color scheme', async ({ page }) => {
  await open(page, '/web/components/')

  await page.click('#portal-tools')
  const settings = page.getByRole('dialog', { name: 'Settings' })
  await settings
    .getByRole('radio', { name: 'Sbanken', exact: true })
    .click()
  await expect(page.locator('body')).toHaveClass(/eufemia-theme__sbanken/)

  await settings.getByRole('radio', { name: 'Dark', exact: true }).click()
  await expect(page.locator('.eufemia-theme').first()).toHaveClass(
    /eufemia-theme__color-scheme--dark/
  )
})

test('evaluates edited live examples', async ({ page }) => {
  await open(page, '/web/components/button/')

  const example = page.locator('#ButtonPrimary')
  await example.getByRole('button', { name: 'Code', exact: true }).click()
  await example.locator('.dnb-live-editor pre').click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type('<Button text="Edited" />')
  await expect(example.locator('.dnb-live-preview button')).toHaveText(
    'Edited'
  )
})

test('sends search requests', async ({ page }) => {
  await page.route(
    (url) => url.pathname === searchPath,
    (route) => route.fulfill({ json: { index: 'local', hits: [] } })
  )
  await open(page, '/web/components/overview/')

  const request = page.waitForRequest(
    (request) => new URL(request.url()).pathname === searchPath
  )
  await page.locator('#portal-search').fill('button')

  const sent = await request
  expect(sent.method()).toBe('GET')
  expect(new URL(sent.url()).searchParams.get('q')).toBe('button')
  expect((await sent.response())?.status()).toBe(200)
})
