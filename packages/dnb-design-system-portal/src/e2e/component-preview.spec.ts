import { expect, test } from '@playwright/test'
import waitForApp from './shared/waitForApp'

test.use({ colorScheme: 'dark', reducedMotion: 'reduce' })

test('keeps variant option labels on one line in the Button preview', async ({
  page,
}) => {
  await page.setViewportSize({ width: 600, height: 900 })
  await page.goto('/web/components/button/#preview')
  await waitForApp(page)

  await page
    .getByRole('combobox', { name: 'Variant', exact: true })
    .click()
  const drawer = page.getByRole('listbox')
  await expect(drawer).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  const labels = drawer.getByText(/^(Primary|Secondary|Tertiary)$/)
  await expect
    .poll(() =>
      labels.evaluateAll((elements) => {
        const range = document.createRange()
        return elements.map((element) => {
          range.selectNodeContents(element)
          return range.getClientRects().length
        })
      })
    )
    .toEqual([1, 1, 1])
})

test('keeps more properties in one column while opening', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 600, height: 900 })
  await page.goto('/web/components/button/#preview')
  await waitForApp(page)

  const properties = page.getByRole('group', {
    name: 'Properties',
    exact: true,
  })
  const toggle = properties.getByRole('button', {
    name: 'More properties',
    exact: true,
  })

  const overflow = await toggle.evaluate(
    async (button: HTMLButtonElement) => {
      const panel = document.getElementById(
        button.getAttribute('aria-controls')
      )

      const content = await new Promise<HTMLElement>((resolve) => {
        panel.addEventListener(
          'transitionrun',
          function onTransition(event) {
            const content = event.target as HTMLElement
            if (
              event.propertyName === 'height' &&
              content.parentElement === panel
            ) {
              panel.removeEventListener('transitionrun', onTransition)
              resolve(content)
            }
          }
        )

        button.click()
      })

      const animation = content
        .getAnimations()
        .find(
          (animation) =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === 'height'
        )
      const labels = Array.from(content.querySelectorAll('label'))
      if (!animation?.effect || labels.length === 0) {
        throw new Error('Expected an animated panel with property fields')
      }

      const { activeDuration } = animation.effect.getComputedTiming()
      const currentTime = animation.currentTime
      const { right } = panel.getBoundingClientRect()
      const overflows = [0.1, 0.25, 0.5].flatMap((progress) => {
        animation.currentTime = Number(activeDuration) * progress
        return labels.map(
          (label) => label.getBoundingClientRect().right - right
        )
      })
      animation.currentTime = currentTime
      return Math.max(...overflows)
    }
  )

  expect(overflow).toBeLessThan(1)

  await test.step('leaves room above the first expanded property', async () => {
    const firstField = properties.getByText('Label', { exact: true })
    await expect(firstField).toBeVisible()
    const header = await toggle.boundingBox()
    const label = await firstField.boundingBox()
    expect(label.y - (header.y + header.height)).toBeGreaterThanOrEqual(16)
  })
})

test('insets the generated code and fills the bottom of the Button preview', async ({
  page,
}) => {
  await page.setViewportSize({ width: 600, height: 900 })
  await page.goto('/web/components/button/#preview')
  await waitForApp(page)

  const properties = page.getByRole('group', {
    name: 'Properties',
    exact: true,
  })
  await properties.getByRole('button', { name: 'More properties' }).click()
  await properties.getByText('Disabled', { exact: true }).click()
  await page
    .getByRole('button', { name: 'Code', exact: true })
    .first()
    .click()

  const code = page
    .locator('pre[tabindex="0"]')
    .filter({ hasText: /Button label.*disabled/s })
  await expect(code).toBeVisible()
  await expect
    .poll(() =>
      code.evaluate((element) => ({
        padding: getComputedStyle(element).padding,
        gapBelow:
          element.parentElement.getBoundingClientRect().bottom -
          element.getBoundingClientRect().bottom,
      }))
    )
    .toEqual({ padding: '16px', gapBelow: 0 })
})

test('lays out a Button with a status message like the editable demo', async ({
  page,
}) => {
  await page.goto('/web/components/button/#preview')
  await waitForApp(page)

  const properties = page.getByRole('group', { name: 'Properties' })
  await properties.getByRole('combobox', { name: 'Variant' }).click()
  await page
    .getByRole('option', { name: 'Secondary', exact: true })
    .click()
  await properties.getByRole('button', { name: 'More properties' }).click()
  await properties
    .getByRole('textbox', { name: 'Status message' })
    .fill('Saved')
  await properties.getByRole('combobox', { name: 'Status state' }).click()
  await page.getByRole('option', { name: 'Success', exact: true }).click()

  const demo = page.locator('#ButtonPrimary')
  await demo.getByRole('button', { name: 'Code', exact: true }).click()
  await demo.locator('.dnb-live-editor pre').click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type(
    '<Button text="Button label" variant="secondary" status="Saved" statusState="success" />'
  )

  const preview = page.getByRole('group', { name: 'Live preview' })
  const demoOutput = demo.locator('.dnb-live-preview')
  await expect(preview.getByText('Saved', { exact: true })).toBeVisible()
  await expect(
    demoOutput.getByText('Saved', { exact: true })
  ).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  const layout = async (output: typeof preview) => {
    const canvas = await output.boundingBox()
    const button = await output
      .getByRole('button', { name: 'Button label' })
      .boundingBox()
    const status = await output
      .getByText('Saved', { exact: true })
      .boundingBox()

    return {
      buttonHeight: Math.round(button.height),
      buttonInset: Math.round(button.x - canvas.x),
      statusOffset: Math.round(status.y - button.y),
    }
  }

  await expect
    .poll(() => layout(preview))
    .toEqual(await layout(demoOutput))
})

test('switches the Slider preview to a usable vertical track', async ({
  page,
}) => {
  await page.goto('/web/components/slider/#preview')
  await waitForApp(page)

  const properties = page.getByRole('group', { name: 'Properties' })
  const vertical = properties.getByRole('checkbox', { name: 'Vertical' })
  const preview = page.getByRole('group', { name: 'Live preview' })
  const slider = preview.getByRole('slider')

  await slider.press('End')
  await vertical.check()

  await expect(slider).toHaveAttribute('aria-orientation', 'vertical')
  await expect(slider).toHaveAttribute('aria-valuenow', '100')
  const track = await preview.locator('.dnb-slider__track').boundingBox()
  expect(track.height).toBeGreaterThan(track.width)

  await vertical.uncheck()
  await expect(slider).toHaveAttribute('aria-orientation', 'horizontal')
  await expect(slider).toHaveAttribute('aria-valuenow', '100')
})

test('toggles alternating row backgrounds in the Table preview', async ({
  page,
}) => {
  await page.goto('/web/components/table/#preview')
  await waitForApp(page)

  const properties = page.getByRole('group', { name: 'Properties' })
  const striped = properties.getByRole('checkbox', { name: 'Striped' })
  const preview = page.getByRole('group', { name: 'Live preview' })
  const cells = preview.getByRole('cell', {
    name: /^(Groceries|Transport)$/,
  })
  const hasAlternatingBackgrounds = () =>
    cells.evaluateAll((elements) => {
      const colors = elements.map(
        (element) => getComputedStyle(element).backgroundColor
      )
      return new Set(colors).size === 2
    })

  await expect.poll(hasAlternatingBackgrounds).toBe(true)
  await striped.uncheck()
  await expect.poll(hasAlternatingBackgrounds).toBe(false)
  await striped.check()
  await expect.poll(hasAlternatingBackgrounds).toBe(true)
})

test('loads another page in the InfinityScroller preview', async ({
  page,
}) => {
  await page.goto('/web/components/pagination/infinity-scroller/#preview')
  await waitForApp(page)

  const preview = page.getByRole('group', { name: 'Live preview' })
  await preview.getByRole('button').click()
  await expect(preview.getByText('Page 2', { exact: true })).toBeVisible()
})

for (const [component, overview, firstDemo] of [
  ['button', '/web/components/button/', 'Choose a variant'],
  [
    'checkbox',
    '/web/components/checkbox/',
    'Unchecked Checkbox (default state)',
  ],
]) {
  test(
    'jumps from the ' +
      component +
      ' preview to the demos on the same page',
    async ({ page }) => {
      await page.goto(overview + '#preview')
      await waitForApp(page)

      const main = page.getByRole('main')
      await main
        .getByRole('tabpanel', { name: 'Overview', exact: true })
        .getByRole('link', { name: 'Demos', exact: true })
        .click()

      await expect(page).toHaveURL(overview + '#demos')
      await expect(
        main.getByRole('heading', { name: 'Demos', exact: true })
      ).toBeInViewport()
      await expect(
        main.getByRole('heading', { name: firstDemo, exact: true })
      ).toBeInViewport()
    }
  )
}
