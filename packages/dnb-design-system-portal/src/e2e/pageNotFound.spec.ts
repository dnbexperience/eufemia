import { test, expect } from '@playwright/test'

test.describe('Page not found', () => {
  test('opens the page when only the letter case differs', async ({
    page,
  }) => {
    await page.goto('/web/components/Button/#demos')

    await expect(page).toHaveURL(/\/web\/components\/button\/#demos$/)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toContainText('Button')
  })

  test('explains the missing page in English and suggests pages', async ({
    page,
  }) => {
    await page.goto('/web/components/buton/')

    const main = page.locator('#dnb-app-content')
    await expect(main.locator('h1')).toHaveText(
      "We can't find the page you're looking for …"
    )
    await expect(main).toContainText(
      "There's no page at the address: /web/components/buton/"
    )
    await expect(
      main.getByRole('link', { name: 'Button', exact: true })
    ).toHaveAttribute('href', '/web/components/button/')
    await expect(page.getByRole('banner')).toHaveCount(1)
  })
})
