import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import waitForApp from './shared/waitForApp'

const getDemo = (page: Page, label: string) =>
  page.locator('.dnb-live-preview').filter({
    has: page.locator(`[aria-label^="${label}"]`),
  })

test.describe('Wizard location hooks', () => {
  test('keeps focus at the demo when steps change the URL', async ({
    page,
  }) => {
    await page.goto('/web/forms/Wizard/location-hooks/')
    await waitForApp(page)

    // Route focus would move focus to the page heading and scroll to the top
    await page.evaluate(() => {
      document.addEventListener('focusin', (event) => {
        if ((event.target as Element).matches('h1')) {
          document.documentElement.dataset.headingFocused = 'true'
        }
      })
    })

    await test.step('router demo', async () => {
      const demo = getDemo(page, 'Router wizard')
      const nextButton = demo.getByRole('button', { name: 'Neste' })
      await nextButton.scrollIntoViewIfNeeded()

      await nextButton.click()
      await expect(page).toHaveURL(/\?wizard-with-router-step=1$/)
      await expect(demo.getByText('Contents of Step 2')).toBeVisible()

      await nextButton.click()
      await expect(page).toHaveURL(/\?wizard-with-router-step=2$/)
      await expect(demo.getByText('Contents of Step 3')).toBeVisible()
    })

    await test.step('query demo with browser back', async () => {
      const demo = getDemo(page, 'Query parameters wizard')
      const nextButton = demo.getByRole('button', { name: 'Neste' })
      await nextButton.scrollIntoViewIfNeeded()

      await nextButton.click()
      await expect(demo.getByText('Contents of Step 2')).toBeVisible()
      await nextButton.click()
      await expect(demo.getByText('Contents of Step 3')).toBeVisible()

      await page.goBack()
      await expect(page).toHaveURL(/unique-id-step=1$/)
      await expect(demo.getByText('Contents of Step 2')).toBeVisible()
      await expect(nextButton).toBeInViewport()
    })

    await expect(page.locator('html')).not.toHaveAttribute(
      'data-heading-focused'
    )
  })

  test('stays on the page when the URL has a hash', async ({ page }) => {
    await page.goto('/web/forms/Wizard/location-hooks/#reach-router')
    await waitForApp(page)

    const routerDemo = getDemo(page, 'Router wizard')
    await routerDemo.getByRole('button', { name: 'Neste' }).click()

    await expect(page).toHaveURL(
      /\?wizard-with-router-step=1#reach-router$/
    )
    expect(new URL(page.url()).pathname).toBe(
      '/web/forms/Wizard/location-hooks/'
    )
    await expect(routerDemo.getByText('Contents of Step 2')).toBeVisible()
  })
})
