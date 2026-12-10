import path from 'node:path'
import * as sass from 'sass'
import { expect, test, type Page } from '@playwright/test'

const css = sass.compile(
  path.resolve(__dirname, '../style/dnb-menu.scss')
).css

const hoverBackground = 'rgb(248, 248, 248)'

const setIntent = (page: Page, whatinput: string, whatintent: string) =>
  page.locator('html').evaluate(
    (element, { whatinput, whatintent }) => {
      element.dataset.whatinput = whatinput
      element.dataset.whatintent = whatintent
    },
    { whatinput, whatintent }
  )

// Touch browsers keep :hover on the last tapped action, for example an
// accordion trigger that stays visible after it closes.
test('keeps hover styles off and the focus outline on after a tap', async ({
  page,
}) => {
  await page.setContent(`
    <style>
      :root {
        --token-color-background-neutral-subtle: ${hoverBackground};
        --token-color-stroke-action-focus: rgb(0, 114, 114);
        --focus-outline-width: 0.125rem;
      }
      ${css}
    </style>
    <div class="dnb-menu">
      <button class="dnb-menu__action">
        <span class="dnb-menu__action__text">Action</span>
      </button>
    </div>
  `)

  const action = page.locator('.dnb-menu__action')
  await action.hover()

  await test.step('touch intent shows no hover background', async () => {
    await setIntent(page, 'touch', 'touch')
    await expect(action).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  })

  await test.step('mouse intent shows the hover background', async () => {
    await setIntent(page, 'mouse', 'mouse')
    await expect(action).toHaveCSS('background-color', hoverBackground)
  })

  await test.step('keyboard focus shows the outline while hovered', async () => {
    await action.focus()
    await setIntent(page, 'keyboard', 'keyboard')
    await expect(action).toHaveCSS('outline-style', 'solid')
    await expect(action).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  })
})

test('scrolls the long menu to keep the keyboard focus visible', async ({
  page,
}) => {
  await page.goto('/web/components/menu/#max-visible-list-items')

  const trigger = page.getByRole('button', { name: 'Long list' })
  await trigger.click()

  const menu = page.locator('.dnb-menu__list[role="menu"]:visible')
  const firstItem = menu.getByRole('menuitem', { name: 'Item 1' })
  const lastItem = menu.getByRole('menuitem', { name: 'Item 8' })
  await expect(menu).toBeFocused()
  const pageScroll = await page.evaluate(() => window.scrollY)

  await page.keyboard.press('End')
  await expect(lastItem).toBeFocused()
  await expect
    .poll(() => menu.evaluate((list) => list.scrollTop))
    .toBeGreaterThan(0)

  await page.keyboard.press('Home')
  await expect(firstItem).toBeFocused()
  await expect(menu).toHaveJSProperty('scrollTop', 0)
  expect(await page.evaluate(() => window.scrollY)).toBe(pageScroll)
})
