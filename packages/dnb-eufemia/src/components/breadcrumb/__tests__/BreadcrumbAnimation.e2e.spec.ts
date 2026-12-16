import { test, expect } from '@playwright/test'

const demo = '/web/components/breadcrumb/visual-tests/animation/'

test('keeps the home icon in the navigation link hit area', async ({
  page,
}) => {
  await page.goto(demo + '?page=accounts')
  const breadcrumb = page.getByRole('navigation', { name: 'Example path' })
  const icon = breadcrumb.locator('.dnb-breadcrumb__item__home-icon')
  await expect(icon).toBeVisible()
  await expect(
    breadcrumb.locator('.dnb-breadcrumb__item--enter')
  ).toHaveCount(0)

  const bounds = await icon.boundingBox()
  const linkBounds = await breadcrumb
    .getByRole('link', { name: 'Overview', exact: true })
    .boundingBox()
  expect(linkBounds.x).toBeLessThanOrEqual(bounds.x)
  expect(linkBounds.x + linkBounds.width).toBeGreaterThanOrEqual(
    bounds.x + bounds.width
  )
  await page.mouse.click(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2
  )
  await expect(page).toHaveURL(/\?page=overview$/, { timeout: 1000 })
})

test('preserves keyboard focus when a link becomes the current page', async ({
  page,
  browserName,
}) => {
  await page.goto(demo + '?page=accounts')
  const breadcrumb = page.getByRole('navigation', { name: 'Example path' })
  const home = breadcrumb.getByRole('link', {
    name: 'Overview',
    exact: true,
  })
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(
    'Accounts'
  )
  await home.focus()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', { name: 'Overview', level: 1, exact: true })
  ).toBeVisible()
  await expect(breadcrumb.locator('[aria-current="page"]')).toBeFocused()
  await expect(breadcrumb.locator('li')).toHaveCount(1)
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(
    page.getByRole('link', { name: 'Overview', exact: true })
  ).toBeFocused()
})
