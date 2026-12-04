import { test, expect } from '@playwright/test'
import type { Locator } from '@playwright/test'

const activationMethods = {
  click: {
    moveAway: (link: Locator) => link.page().mouse.move(-1, -1),
    showTooltip: (link: Locator) => link.hover(),
    activate: (link: Locator) => link.click(),
  },
  Enter: {
    moveAway: (link: Locator) =>
      link.evaluate((element) => element.blur()),
    showTooltip: (link: Locator) => link.focus(),
    activate: (link: Locator) => link.press('Enter'),
  },
}

for (const [key, { moveAway, showTooltip, activate }] of Object.entries(
  activationMethods
)) {
  test(`dismisses the new-tab tooltip after activation with ${key}`, async ({
    page,
  }) => {
    await page.clock.install()
    await page.goto('/web/components/button/?fullscreen#anchor-button')
    await page.waitForFunction(() =>
      document.documentElement.hasAttribute('data-portal-ready')
    )

    const link = page.getByRole('link', { name: 'Open in a new tab' })
    const otherLink = page.getByRole('link', { name: 'View accounts' })
    const tooltip = page.getByRole('tooltip')

    await moveAway(link)
    await showTooltip(link)
    await expect(tooltip).toBeVisible()
    await expect(link).toHaveAttribute('aria-describedby', /.+/)

    // The destination is only used to switch tabs. Its page scripts can steal focus.
    await page.context().route('/web/components/button/', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<title>Link destination</title>',
      })
    )

    const [newTab] = await Promise.all([
      page.waitForEvent('popup'),
      activate(link),
    ])
    await newTab.waitForLoadState()
    await newTab.bringToFront()
    await page.bringToFront()
    await page.clock.runFor(250)

    await expect(tooltip).toHaveCount(0)
    await expect(link).toHaveAttribute('aria-describedby', /.+/)

    await otherLink.hover()
    await expect(tooltip).toHaveCount(0)

    await moveAway(link)
    await showTooltip(link)
    await expect(tooltip).toBeVisible()
  })
}

test('ARIA disabled buttons keep their appearance on hover and press', async ({
  page,
}) => {
  await page.goto(
    '/web/components/button/?data-visual-test&eufemia-theme=ui'
  )
  await page.addStyleTag({
    content: '.dnb-button, .dnb-button * { transition: none !important; }',
  })

  for (const variant of ['primary', 'tertiary']) {
    await test.step(variant, async () => {
      const button = page.locator(
        `button[data-visual-test="button-${variant}"]`
      )
      await button.evaluate((element) => {
        element.setAttribute('aria-disabled', 'true')
      })
      await page.mouse.move(0, 0)

      const appearance = () =>
        button.evaluate((element) => {
          const text = element.querySelector('.dnb-button__text')
          if (!text) {
            throw new Error('Button text is missing')
          }

          return {
            background: getComputedStyle(element).backgroundColor,
            border: getComputedStyle(element).boxShadow,
            underline: getComputedStyle(text).textDecoration,
          }
        })
      const disabled = await appearance()

      await button.hover()
      expect(
        await button.evaluate((element) => element.matches(':hover'))
      ).toBe(true)
      expect(await appearance()).toEqual(disabled)

      await page.mouse.down()
      expect(
        await button.evaluate((element) => element.matches(':active'))
      ).toBe(true)
      expect(await appearance()).toEqual(disabled)
      await page.mouse.up()

      await button.evaluate((element) => {
        element.setAttribute('aria-disabled', 'false')
      })
      await page.mouse.move(0, 0)
      const rest = await appearance()

      await button.hover()
      const hovered = await appearance()
      expect(hovered).not.toEqual(rest)

      await page.mouse.down()
      expect(await appearance()).not.toEqual(hovered)
      await page.mouse.up()
    })
  }
})

for (const theme of ['ui', 'sbanken', 'eiendom', 'carnegie']) {
  for (const variant of ['primary', 'secondary', 'tertiary']) {
    test(`keeps ${variant} keyboard focus styles while hovered in ${theme}`, async ({
      page,
    }) => {
      await page.goto(
        `/uilib/components/button/?data-visual-test&eufemia-theme=${theme}`
      )
      const button = page.locator(
        `button[data-visual-test="button-${variant}"]`
      )
      await expect(button).toBeVisible()
      await page.keyboard.press('Tab')
      await button.focus()

      const focusOutline = () =>
        button.evaluate(
          (element, pseudo) => {
            const style = getComputedStyle(element, pseudo)
            return {
              style: style.outlineStyle,
              width: style.outlineWidth,
              offset: style.outlineOffset,
            }
          },
          variant === 'tertiary' ? '::before' : null
        )

      expect(await focusOutline()).toEqual({
        style: 'solid',
        width: '3px',
        offset: '2px',
      })

      await button.hover()
      await page.keyboard.press('Shift')

      await expect(button).toBeFocused()
      expect(
        await button.evaluate((element) =>
          element.matches(':focus-visible')
        )
      ).toBe(true)
      expect(
        await button.evaluate((element) => element.matches(':hover'))
      ).toBe(true)

      expect(await focusOutline()).toEqual({
        style: 'solid',
        width: '3px',
        offset: '2px',
      })
    })
  }
}
