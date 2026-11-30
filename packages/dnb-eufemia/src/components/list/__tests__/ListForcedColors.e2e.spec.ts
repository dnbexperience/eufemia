import path from 'node:path'
import * as sass from 'sass'
import { expect, test } from '@playwright/test'

const css = sass.compile(
  path.resolve(__dirname, '../style/dnb-list.scss')
).css

const row = (title: string, selected = false) => `
  <li class="dnb-list__item dnb-list--variant-basic dnb-list__item__action${
    selected ? ' dnb-list__item--selection dnb-list__item--selected' : ''
  }">
    <div class="dnb-list__item__action__button" role="button" tabindex="0">
      <div class="dnb-list__item__title"><span>${title}</span></div>
    </div>
  </li>
`

test.beforeEach(async ({ page, browserName }) => {
  test.skip(
    browserName === 'webkit',
    'WebKit does not support forced colors emulation.'
  )
  await page.emulateMedia({ forcedColors: 'active' })
  await page.setContent(`
    <style>${css}</style>
    <ul class="dnb-list dnb-list__container dnb-list--variant-basic">
      ${row('First')}
      ${row('Selected', true)}
    </ul>
  `)
})

const zIndex = (element: Element) =>
  Number(getComputedStyle(element).zIndex)

// Each outline reaches into the next item, so the item with the outline
// must be painted above a selected item that follows it
test('keeps the outline of a focused or hovered item above a selected item in forced colors mode', async ({
  page,
}) => {
  const [first, selected] = await page.locator('.dnb-list__item').all()
  const button = first.locator('.dnb-list__item__action__button')

  await test.step('keyboard focus', async () => {
    await page.locator('html').evaluate((element) => {
      element.dataset.whatinput = 'keyboard'
      element.dataset.whatintent = 'keyboard'
    })
    await page.keyboard.press('Tab')
    await expect(button).toBeFocused()

    expect(await first.evaluate(zIndex)).toBeGreaterThan(
      await selected.evaluate(zIndex)
    )
  })

  await test.step('mouse hover', async () => {
    await button.blur()
    await page.locator('html').evaluate((element) => {
      element.dataset.whatinput = 'mouse'
      element.dataset.whatintent = 'mouse'
    })
    await button.hover()

    expect(await first.evaluate(zIndex)).toBeGreaterThan(
      await selected.evaluate(zIndex)
    )
  })
})
