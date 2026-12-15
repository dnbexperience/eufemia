import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import waitForApp from './shared/waitForApp'

const getDemo = (page: Page, label: string) =>
  page.locator('.dnb-live-preview').filter({
    has: page.locator(`[aria-label^="${label}"]`),
  })

test.describe('Wizard location hooks', () => {
  test('keeps the reader at the demo when steps change the URL', async ({
    page,
  }) => {
    await page.goto('/web/forms/Wizard/location-hooks/')
    await waitForApp(page)

    const routerDemo = getDemo(page, 'Router wizard')
    const nextButton = routerDemo.getByRole('button', { name: 'Neste' })
    await nextButton.scrollIntoViewIfNeeded()

    await nextButton.click()
    await expect(page).toHaveURL(/\?wizard-with-router-step=1$/)
    await expect(routerDemo.getByText('Contents of Step 2')).toBeVisible()
    await page.waitForLoadState('networkidle')
    await expect(nextButton).toBeFocused()
    await expect(nextButton).toBeInViewport()

    await nextButton.click()
    await expect(page).toHaveURL(/\?wizard-with-router-step=2$/)

    await page.goBack()
    await expect(page).toHaveURL(/\?wizard-with-router-step=1$/)
    await expect(routerDemo.getByText('Contents of Step 2')).toBeVisible()
    await page.waitForLoadState('networkidle')
    await expect(nextButton).toBeInViewport()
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
