import { test, expect, type Page } from '@playwright/test'

// How much of the focused element and its focus ring is outside of the scroll view
const hiddenWidth = (page: Page) =>
  page.locator('.dnb-table__scroll-view').evaluate((element) => {
    const view = element.getBoundingClientRect()
    const left = view.left + element.clientLeft
    const right = left + element.clientWidth
    const rect = document.activeElement.getBoundingClientRect()

    // A Button draws its focus ring with an outline on "::before"
    const ring = window.getComputedStyle(
      document.activeElement,
      '::before'
    )
    const ringWidth = (side: 'left' | 'right') =>
      ring.content === 'none' || ring.outlineStyle === 'none'
        ? 0
        : -parseFloat(ring[side]) +
          parseFloat(ring.outlineOffset) +
          parseFloat(ring.outlineWidth)

    return (
      Math.round(Math.max(0, left - (rect.left - ringWidth('left')))) +
      Math.round(Math.max(0, rect.right + ringWidth('right') - right))
    )
  })

const scrollLeft = (page: Page) =>
  page
    .locator('.dnb-table__scroll-view')
    .evaluate((element) => element.scrollLeft)

// Resolves once the scroll position has not changed for a while, so also after a delayed scrolling
const waitForScrollEnd = (page: Page) =>
  page.locator('.dnb-table__scroll-view').evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        let scrollLeft: number
        let stillFrames = 0
        const check = () => {
          stillFrames =
            element.scrollLeft === scrollLeft ? stillFrames + 1 : 0
          scrollLeft = element.scrollLeft

          if (stillFrames > 20) {
            resolve()
          } else {
            window.requestAnimationFrame(check)
          }
        }
        check()
      })
  )

test.describe('Table keyboard focus in a scroll view', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 720 })
    await page.goto(
      '/web/components/table/visual-tests/keyboard-navigation/'
    )
    await expect(page.locator('html')).toHaveAttribute(
      'data-portal-ready',
      'true'
    )

    // The buttons get wider once the font has loaded
    await page.evaluate(async () => {
      await document.fonts.ready
    })
  })

  test('scrolls a partly visible element and its focus ring into view with the arrow keys', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Button 0-0' }).focus()
    await page.keyboard.press('Shift')

    for (const [key, name] of [
      ['ArrowRight', 'Button 0-1'],
      ['ArrowRight', 'Button 0-2'],
      ['ArrowRight', 'Button 0-3'],
      ['ArrowRight', 'Button 0-4'],
      ['ArrowRight', 'Button 0-5'],
    ]) {
      await test.step(`${key} to ${name}`, async () => {
        await page.keyboard.press(key)
        await expect(page.getByRole('button', { name })).toBeFocused()
        await expect.poll(() => hiddenWidth(page)).toBe(0)
      })
    }
  })

  test('scrolls a partly visible field into view with Tab and Shift+Tab', async ({
    page,
  }) => {
    await page.getByRole('textbox', { name: 'Input 1-0' }).focus()
    await page.keyboard.press('Shift')

    for (const [key, name] of [
      ['Tab', 'Input 1-1'],
      ['Tab', 'Input 1-2'],
      ['Tab', 'Input 1-3'],
      ['Tab', 'Input 1-4'],
      ['Tab', 'Input 1-5'],
      ['Shift+Tab', 'Input 1-4'],
      ['Shift+Tab', 'Input 1-3'],
      ['Shift+Tab', 'Input 1-2'],
      ['Shift+Tab', 'Input 1-1'],
      ['Shift+Tab', 'Input 1-0'],
    ]) {
      await test.step(`${key} to ${name}`, async () => {
        await page.keyboard.press(key)
        await expect(page.getByRole('textbox', { name })).toBeFocused()
        await expect.poll(() => hiddenWidth(page)).toBe(0)
      })
    }
  })

  test('does not scroll a partly visible field when it is clicked', async ({
    page,
  }) => {
    const view = await page
      .locator('.dnb-table__scroll-view')
      .boundingBox()
    const input = page.getByRole('textbox', { name: 'Input 1-2' })
    const box = await input.boundingBox()
    expect(box.x).toBeLessThan(view.x + view.width)
    expect(box.x + box.width).toBeGreaterThan(view.x + view.width)

    // With a position, only that point is scrolled into view
    await input.click({ position: { x: 8, y: box.height / 2 } })
    await expect(input).toBeFocused()
    await waitForScrollEnd(page)

    expect(await scrollLeft(page)).toBe(0)
  })

  test('does not scroll an element that gets focus with "preventScroll"', async ({
    page,
  }) => {
    await page.getByRole('textbox', { name: 'Input 1-0' }).focus()
    await page.keyboard.press('Shift')

    for (const name of ['Input 1-2', 'Input 1-5']) {
      await test.step(name, async () => {
        const input = page.getByRole('textbox', { name })
        await input.evaluate((element) => {
          element.focus({ preventScroll: true })
        })
        await expect(input).toBeFocused()
        await waitForScrollEnd(page)

        expect(await scrollLeft(page)).toBe(0)
      })
    }
  })
})
