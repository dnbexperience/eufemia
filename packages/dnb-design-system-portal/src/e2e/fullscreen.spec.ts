import { test, expect } from '@playwright/test'
import waitForApp from './shared/waitForApp'

test.describe('Fullscreen', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/web/components/button/')
    await waitForApp(page)
  })

  test('click on fullscreen button should navigate to the fullscreen page', async ({
    page,
  }) => {
    await page.waitForSelector('#portal-sidebar-menu')

    await page.click('a.fullscreen')
    await page.waitForURL('**/web/components/button/?fullscreen')

    expect(page.url()).toContain('/web/components/button/?fullscreen')

    await page.click('a.fullscreen')
    await page.waitForURL('**/web/components/button/')

    expect(page.url()).toContain('/web/components/button/')
  })

  test('should not produce hydration errors when visiting a fullscreen URL directly', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
      }
    })

    await page.goto('/web/components/button/?fullscreen')
    await waitForApp(page)

    const hydrationErrors = errors.filter(
      (e) =>
        e.includes('#418') || e.includes('#423') || e.includes('Hydration')
    )
    expect(hydrationErrors).toHaveLength(0)
  })

  test('should show header and sidebar after quitting fullscreen from a direct fullscreen URL', async ({
    page,
  }) => {
    await page.goto('/web/components/button/?fullscreen')
    await waitForApp(page)

    // Header and sidebar should be hidden
    await expect(page.locator('header.sticky-menu')).toHaveCount(0)
    await expect(page.locator('#portal-sidebar-menu')).toHaveCount(0)

    // Quit fullscreen
    await page.click('a.fullscreen')
    await page.waitForURL('**/web/components/button/')

    // Header and sidebar should reappear
    await expect(page.locator('header.sticky-menu')).toBeVisible()
    await expect(page.locator('#portal-sidebar-menu')).toBeVisible()
  })

  test('should highlight the correct tab when visiting a fullscreen URL directly', async ({
    page,
  }) => {
    await page.goto('/web/components/heading/properties/?fullscreen')
    await waitForApp(page)

    const selectedTab = page.locator(
      '.dnb-tabs .dnb-tabs__button.selected'
    )
    await expect(selectedTab).toBeVisible()
    await expect(selectedTab).toContainText('Properties')
  })

  test('keeps the fullscreen button next to the title of a page with one tab', async ({
    page,
  }) => {
    await page.goto('/web/forms/Form/getData/')
    await waitForApp(page)

    await expect(page.getByRole('tab')).toHaveCount(0)

    const button = page.getByRole('link', { name: 'Fullscreen' })
    const title = page.locator('main h1').first()
    await expect(button).toBeVisible()

    const buttonBox = await button.boundingBox()
    const titleBox = await title.boundingBox()
    expect(buttonBox.y).toBeGreaterThanOrEqual(titleBox.y)
    expect(buttonBox.y + buttonBox.height).toBeLessThanOrEqual(
      titleBox.y + titleBox.height
    )

    await button.click()
    await page.waitForURL('**/web/forms/Form/getData/?fullscreen')
    await expect(page.locator('#portal-sidebar-menu')).toHaveCount(0)

    await page.getByRole('link', { name: 'Quit Fullscreen' }).click()
    await page.waitForURL('**/web/forms/Form/getData/')
  })
})
