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

test('reverses an unfinished entrance from its current width', async ({
  page,
}) => {
  await page.goto(demo + '?page=overview')
  await expect(
    page.getByRole('heading', { name: 'Overview', level: 1, exact: true })
  ).toBeVisible()
  await page.evaluate(() => {
    document
      .querySelector<HTMLAnchorElement>('a[href$="?page=accounts"]')
      .click()
  })
  const entering = page.locator('.dnb-breadcrumb__item--enter')
  await expect(entering).toHaveCount(1)
  const before = await entering.evaluate((element) => {
    const animation = element.getAnimations()[0]
    animation.pause()
    animation.currentTime = 180
    const expandedHeight = element.getBoundingClientRect().height
    animation.currentTime = 0
    const collapsedWidth = element.getBoundingClientRect().width
    animation.currentTime = 90
    return {
      collapsedWidth,
      expandedHeight,
      height: element.getBoundingClientRect().height,
      width: element.getBoundingClientRect().width,
    }
  })
  expect(before.collapsedWidth).toBeLessThan(1)
  expect(before.width).toBeGreaterThan(1)
  expect(before.height).toBe(before.expandedHeight)

  await page.evaluate(() => {
    document
      .querySelector<HTMLAnchorElement>('a[href$="?page=overview"]')
      .click()
  })
  const exiting = page.locator('.dnb-breadcrumb__item--exit')
  await expect(exiting).toHaveCount(1)
  const after = await exiting.evaluate((element) => {
    const animation = element.getAnimations()[0]
    animation.pause()
    animation.currentTime = 0
    return element.getBoundingClientRect().width
  })
  expect(Math.abs(after - before.width)).toBeLessThan(1)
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

test('removes items immediately with reduced motion and retains the icon node', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(demo + '?page=accounts')
  const breadcrumb = page.getByRole('navigation', { name: 'Example path' })
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(
    'Accounts'
  )
  const icon = await breadcrumb
    .locator('li > .dnb-icon')
    .first()
    .elementHandle()
  await breadcrumb
    .getByRole('link', { name: 'Overview', exact: true })
    .click()
  await expect(breadcrumb.locator('li')).toHaveCount(1)
  expect(await icon.evaluate((element) => element.isConnected)).toBe(true)
  expect(
    await breadcrumb.evaluate((element) =>
      element
        .getAnimations({ subtree: true })
        .some(
          (animation) => Number(animation.effect.getTiming().duration) > 1
        )
    )
  ).toBe(false)
})
