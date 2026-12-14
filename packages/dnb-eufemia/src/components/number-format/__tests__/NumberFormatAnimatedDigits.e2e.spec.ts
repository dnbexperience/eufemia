import { test, expect } from '@playwright/test'
import { compileString } from 'sass'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Currency from '../Currency'
import Percent from '../Percent'

let css: string

test.beforeAll(() => {
  css = compileString("@use '../style/dnb-number-format.scss';", {
    loadPaths: [__dirname],
  }).css
})

test('keeps animated currency selectable and preserves formatted values in forced colors', async ({
  page,
}) => {
  const props = {
    value: -28,
    locale: 'nb-NO',
    currencyDisplay: 'code' as const,
    currencyPosition: 'before' as const,
    selectAll: false,
  }
  const plain = renderToStaticMarkup(createElement(Currency, props))
  const animated = renderToStaticMarkup(
    createElement(Currency, { ...props, animate: true })
  )
  const percent = renderToStaticMarkup(
    createElement(Percent, { value: 28, locale: 'nb-NO', animate: true })
  )
  await page.setContent(
    `<style>${css}</style><p id="plain">${plain}</p><p id="animated">${animated}</p><p id="percent">${percent}</p>`
  )

  const selections: string[] = []
  for (const selector of [
    '#plain .dnb-number-format__visible',
    '#animated .dnb-number-format__animated-text',
  ]) {
    const position = await page.locator(selector).evaluate((element) => {
      window.getSelection().removeAllRanges()
      const start = element.textContent.indexOf('28')
      const range = document.createRange()
      range.setStart(element.firstChild, start)
      range.setEnd(element.firstChild, start + 1)
      const bounds = range.getBoundingClientRect()
      return {
        x: bounds.x + bounds.width / 2,
        y: bounds.y + bounds.height / 2,
      }
    })
    await page.mouse.dblclick(position.x, position.y)
    selections.push(
      await page.evaluate(() => window.getSelection().toString())
    )
  }
  expect(selections[0]).toContain('28')
  expect(selections[1]).toBe(selections[0])

  await page.emulateMedia({ forcedColors: 'active' })
  const visible = page.locator(
    '#animated .dnb-number-format__animated-text'
  )
  await expect(visible).toHaveText(/NOK\s+−28,00/u)
  await expect(visible).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)')
  await expect(
    page.locator('#percent .dnb-number-format__animated-text')
  ).toHaveText(/28\s+%/u)
  for (const visual of await page
    .locator('.dnb-number-format__animated-visual')
    .all()) {
    await expect(visual).toBeHidden()
  }
})
