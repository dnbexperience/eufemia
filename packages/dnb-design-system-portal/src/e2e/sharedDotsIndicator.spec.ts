import { test, expect } from '@playwright/test'
import { simulateOlderBrowser } from '@dnb/eufemia/src/core/test-utils/simulateOlderBrowser'
import waitForApp from './shared/waitForApp'

const selectors = {
  ai: '.dnb-ai-message-indicator__dots',
  form: '[data-visual-test="submit-indicator-default"] .dnb-forms-submit-indicator__content',
}

for (const kind of ['ai', 'form'] as const) {
  test(`${kind} indicator uses shared dots with reduced motion support`, async ({
    page,
  }) => {
    if (kind === 'ai') {
      await page.goto(
        '/web/patterns-and-extensions/chat/MessageIndicator/'
      )
    } else {
      await page.goto('/web/forms/Form/SubmitIndicator/')
    }
    await waitForApp(page)
    const indicator = page.locator(selectors[kind]).first()
    const dots = indicator.locator('.dnb-dots-indicator__dot')
    await expect(dots).toHaveCount(3)
    for (const dot of await dots.all()) {
      await expect(dot).toHaveAttribute('aria-hidden', 'true')
      await expect(dot).toHaveCSS(
        'animation-name',
        'dnb-dots-indicator-dot'
      )
      await expect(dot).toHaveCSS('animation-duration', '1.2s')
    }
    const sizes = await dots.evaluateAll((elements) =>
      elements.map((element) => ({
        width: getComputedStyle(element).width,
        height: getComputedStyle(element).height,
        delay: getComputedStyle(element).animationDelay,
      }))
    )
    expect(sizes.map(({ delay }) => delay)).toEqual([
      '0.05s',
      '0.2s',
      '0.4s',
    ])
    expect(sizes.every(({ width, height }) => width === height)).toBe(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const dot of await dots.all()) {
      await expect(dot).toHaveCSS('animation-name', 'none')
      await expect(dot).toHaveCSS('opacity', '0.6')
      await expect(dot).toHaveCSS('transform', 'none')
    }
    if (kind === 'ai') {
      await expect(indicator).toHaveAttribute('aria-hidden', 'true')
      await expect(
        page
          .locator('.dnb-ai-message-indicator')
          .first()
          .getByRole('status')
      ).toHaveText('Skriver svar …')
      await expect(dots.first()).toHaveCSS('width', '8px')
    } else {
      await expect(indicator).toHaveAttribute('role', 'status')
      await expect(indicator).toHaveAttribute('aria-busy', 'true')
      await expect(indicator).toHaveAccessibleName('Vennligst vent')
      const fontSize = await indicator.evaluate((element) =>
        parseFloat(getComputedStyle(element).fontSize)
      )
      expect(parseFloat(sizes[0].width)).toBe(fontSize * 0.25)
      await test.step('Border glow stops for reduced motion', async () => {
        const ring = page
          .locator(
            '[data-visual-test="submit-indicator-border-glow"] .dnb-input__row > .dnb-indicator-border-glow__ring'
          )
          .first()
        await expect(ring).toHaveAttribute('aria-hidden', 'true')
        await expect
          .poll(() =>
            ring.evaluate(
              (element) =>
                getComputedStyle(element, '::before').animationName
            )
          )
          .toBe('none')
      })
    }
  })
}

test('pending submit button displays its border glow', async ({
  page,
}) => {
  await page.goto('/web/forms/Form/SubmitIndicator/')
  await waitForApp(page)
  const button = page
    .locator('[data-visual-test="submit-indicator-submit-button"]')
    .getByRole('button', { name: 'Send' })
  const ring = button.locator('.dnb-indicator-border-glow__ring')

  await page.addStyleTag({
    content: '[hidden] { display: none !important; }',
  })
  await expect(button).not.toHaveClass(/dnb-indicator-border-glow--active/)
  await button.click()
  await expect(button).toHaveClass(/dnb-indicator-border-glow--active/)
  await expect(ring).toBeVisible()
  await expect(ring).toHaveCSS('opacity', '1')
  expect(
    await ring.evaluate((element) =>
      element instanceof HTMLElement ? element.offsetParent?.tagName : null
    )
  ).toBe('BUTTON')
})

test('pending submit button shows a static ring in older Safari', async ({
  page,
}) => {
  await page.goto('/web/forms/Form/SubmitIndicator/')
  await waitForApp(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await simulateOlderBrowser(page, 'safari-before-15.4')

  const button = page
    .locator('[data-visual-test="submit-indicator-submit-button"]')
    .getByRole('button', { name: 'Send' })
  const ring = button.locator('.dnb-indicator-border-glow__ring')

  await expect(ring).toHaveCSS('opacity', '0')
  await button.click()
  await expect(ring).toHaveCSS('opacity', '1')
  await expect(ring).toHaveCSS('border-top-style', 'solid')
})

test('a custom field glows while pending', async ({ page }) => {
  await page.goto('/web/forms/Form/SubmitIndicator/')
  await waitForApp(page)
  await page.clock.install({ time: 0 })
  await page.clock.pauseAt(1000)

  const block = page.locator('.dnb-forms-field-block').filter({
    has: page.getByRole('textbox', { name: 'Custom input' }),
  })
  const input = block.getByRole('textbox')
  const ring = block.locator(
    '.dnb-forms-field-block__contents > .dnb-indicator-border-glow__ring'
  )
  await expect(ring).toHaveCount(0)
  await input.focus()
  await page.keyboard.type('Ada')
  await expect(ring).toHaveCSS('opacity', '1')
  await expect(input).toBeFocused()
  await expect(ring).toHaveAttribute('aria-hidden', 'true')
  await expect(block.getByRole('status')).toHaveAttribute(
    'aria-busy',
    'true'
  )
  await expect(block.locator('.dnb-dots-indicator__dot')).toHaveCount(0)

  const animationName = () =>
    ring.evaluate(
      (element) => getComputedStyle(element, '::before').animationName
    )
  await expect.poll(animationName).toBe('border-glow-spin')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(animationName).toBe('none')
  await expect(ring).toHaveCSS('opacity', '1')

  await page.clock.runFor(1500)
  await expect(block.getByRole('status')).toHaveCount(0)
  await expect(ring).toHaveCSS('opacity', '0')
})
