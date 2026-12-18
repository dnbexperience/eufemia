import { test, expect, type Locator } from '@playwright/test'

// The checkbox input fills the clipped row, so click within its visible label.
const clickCheckbox = async (label: Locator) => {
  await expect(label).toBeInViewport({ ratio: 1 })
  const { x, y, width, height } = await label.boundingBox()
  await label.page().mouse.click(x + width / 2, y + height / 2)
}

const scrollTriggerTo = (trigger: Locator, viewportPosition: number) =>
  trigger.evaluate((element, viewportPosition) => {
    window.scrollBy({
      top:
        element.getBoundingClientRect().top -
        window.innerHeight * viewportPosition,
      behavior: 'instant',
    })
  }, viewportPosition)

test('keeps focus in the field after removing the last unavailable choice', async ({
  page,
}) => {
  await page.goto(
    '/web/forms/base-fields/MultiSelection/visual-tests/unavailable-choices/'
  )
  await expect(page.locator('html')).toHaveAttribute(
    'data-portal-ready',
    'true'
  )

  const submit = page.getByRole('button', { name: 'Validate choices' })
  const field = page.getByRole('group', { name: 'Choices' })
  await submit.click()

  const remove = page.getByRole('button', {
    name: 'Remove unavailable choices',
  })
  await remove.focus()
  await page.keyboard.press('Enter')

  await expect(remove).toHaveCount(0)
  await expect(field).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(submit).toBeFocused()
  await expect(field).not.toHaveAttribute('tabindex')
})

test('adds multiple unmatched account numbers from the search field', async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 520 })
  await page.goto(
    '/web/forms/base-fields/MultiSelection/#with-custom-items'
  )
  await expect(page.locator('html')).toHaveAttribute(
    'data-portal-ready',
    'true'
  )

  const trigger = page.getByRole('button', {
    name: 'Accounts',
    exact: true,
  })
  await scrollTriggerTo(trigger, 0.25)
  await trigger.click()
  const popover = page.locator(
    '.dnb-forms-field-multi-selection__popover-content'
  )
  const search = popover.getByRole('searchbox')
  const list = popover.getByRole('list')
  const first = popover.getByRole('checkbox', { name: '1234 14 54321' })
  const second = popover.getByRole('checkbox', { name: '0123 45 67890' })

  await expect
    .poll(async () => {
      const [{ y, height }, popoverBox] = await Promise.all([
        trigger.boundingBox(),
        popover.boundingBox(),
      ])
      return popoverBox?.y >= y + height
    })
    .toBe(true)

  await test.step('finds an existing account by its number', async () => {
    await search.fill('00000000001')
    await expect(
      popover.getByRole('checkbox', { name: 'Savings account' })
    ).toBeInViewport()
  })

  await test.step('keeps the popover size during the hint, lookup and suggestion states', async () => {
    const hint = list.getByText('Skriv inn 11 sifre', { exact: true })
    const checking = list.getByText('Sjekker', { exact: true })
    await search.fill('1234145432')
    await expect(hint).toBeVisible()
    await expect(checking).toHaveCount(0)
    await expect(
      popover.locator('.dnb-forms-field-multi-selection__items')
    ).not.toHaveClass(/dnb-height-animation--animating/)

    const getSize = async () => {
      const [popoverBox, listBox] = await Promise.all([
        popover.boundingBox(),
        list.boundingBox(),
      ])
      return {
        width: popoverBox.width,
        height: popoverBox.height,
        listHeight: listBox.height,
      }
    }
    const hintSize = await getSize()

    await page.keyboard.type('1')
    await expect(checking).toBeVisible()
    await expect(list.locator('.dnb-progress-indicator')).toHaveCSS(
      'animation-duration',
      '0s'
    )
    await expect(first).toHaveCount(0)
    await expect(search).toBeFocused()
    expect(await getSize()).toEqual(hintSize)

    await expect(first).toBeVisible()
    await expect(first).not.toBeChecked()
    await expect(first).toHaveAccessibleDescription(
      'Ikke lagret i mottakerlisten'
    )
    await expect(checking).toHaveCount(0)
    await expect(hint).toHaveCount(0)
    expect(await getSize()).toEqual(hintSize)
  })

  await clickCheckbox(list.getByText('1234 14 54321', { exact: true }))
  await expect(search).toHaveValue('')
  await expect(search).toBeFocused()
  await expect(first).toBeChecked()
  await expect(
    list.getByText('1234 14 54321', { exact: true })
  ).toBeInViewport()

  await search.fill('0123 45 67890')
  await expect(second).toBeVisible()
  await expect(second).not.toBeChecked()
  await search.press('Enter')
  await expect(search).toHaveValue('')
  await expect(search).toBeFocused()
  await expect(first).toBeChecked()
  await expect(second).toBeChecked()
  await expect(
    list.getByText('0123 45 67890', { exact: true })
  ).toBeInViewport()
  await expect(
    popover.getByRole('checkbox', { name: 'Current account' })
  ).toBeVisible()

  await first.press('Space')
  await expect(first).toHaveCount(0)
  await expect(search).toBeFocused()
  await expect(second).toBeChecked()
})

test('keeps the rendered list small throughout a virtualized custom item add', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(
    '/web/forms/base-fields/MultiSelection/visual-tests/virtualized-custom-items/'
  )
  await expect(page.locator('html')).toHaveAttribute(
    'data-portal-ready',
    'true'
  )

  await page.getByRole('button', { name: 'Select items' }).click()
  const popover = page.locator(
    '.dnb-forms-field-multi-selection__popover-content'
  )
  const search = popover.getByRole('searchbox')
  const firstItem = popover.getByRole('checkbox', {
    name: 'Item 1',
    exact: true,
  })
  await expect(firstItem).toBeVisible()
  await popover.evaluate(async (element) => {
    await Promise.all(
      element
        .closest('.dnb-popover')
        .getAnimations()
        .map((animation) => animation.finished)
    )
  })
  await search.fill('Custom choice')

  const suggestion = popover.getByRole('checkbox', {
    name: 'Custom choice',
  })
  await expect(suggestion).toBeVisible()
  await expect(suggestion).not.toBeChecked()

  const rows = await popover.evaluateHandle((element) => {
    const sample = { peak: 0 }
    const record = () => {
      sample.peak = Math.max(
        sample.peak,
        element.querySelectorAll('ul input[type="checkbox"]').length
      )
    }
    const observer = new MutationObserver(record)
    observer.observe(element, { childList: true, subtree: true })
    record()

    return { sample, observer }
  })

  await search.press('Enter')
  await expect(suggestion).toBeChecked()
  await expect(search).toHaveValue('')
  await expect(firstItem).toBeVisible()

  await popover.evaluate(async (element) => {
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    await Promise.allSettled(
      element
        .getAnimations({ subtree: true })
        .map(({ finished }) => finished)
    )
  })

  const peak = await rows.evaluate(({ sample, observer }) => {
    observer.disconnect()
    return sample.peak
  })
  await rows.dispose()
  expect(peak).toBeGreaterThan(1)
  expect(peak).toBeLessThan(50)
})

test('keeps the suggested checkbox clickable when there is little room below the trigger', async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 520 })
  await page.goto(
    '/web/forms/base-fields/MultiSelection/#with-custom-items'
  )
  await expect(page.locator('html')).toHaveAttribute(
    'data-portal-ready',
    'true'
  )

  const trigger = page.getByRole('button', {
    name: 'Accounts',
    exact: true,
  })
  await scrollTriggerTo(trigger, 0.6)
  await trigger.click()

  const popover = page.locator(
    '.dnb-forms-field-multi-selection__popover-content'
  )
  await popover.getByRole('searchbox').fill('12341454321')

  const account = popover.getByRole('checkbox', { name: '1234 14 54321' })
  const accountLabel = popover.getByText('1234 14 54321', { exact: true })
  await clickCheckbox(accountLabel)
  await expect(account).toBeChecked()
})

test('smoothly resizes between the account list and typing hint', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(
    '/web/forms/base-fields/MultiSelection/#with-custom-items'
  )
  await expect(page.locator('html')).toHaveAttribute(
    'data-portal-ready',
    'true'
  )

  const trigger = page.getByRole('button', {
    name: 'Accounts',
    exact: true,
  })
  await scrollTriggerTo(trigger, 0.45)
  await trigger.click()

  const popover = page.locator(
    '.dnb-forms-field-multi-selection__popover-content'
  )
  const search = popover.getByRole('searchbox')
  const hint = popover.getByText('Skriv inn 11 sifre', { exact: true })
  const getHeight = () =>
    popover.evaluate((element) => element.clientHeight)

  await expect(search).toBeVisible()
  await popover.evaluate(async (element) => {
    await Promise.all(
      element
        .closest('.dnb-popover')
        .getAnimations()
        .map((animation) => animation.finished)
    )
  })
  const listHeight = await getHeight()
  const resize = await popover.evaluateHandle((element) => {
    const heights: number[] = []
    const observer = new ResizeObserver(() =>
      heights.push(element.clientHeight)
    )
    observer.observe(element)
    return { heights, observer }
  })

  await search.fill('1234145432')
  await expect(hint).toBeInViewport()
  await expect
    .poll(() =>
      popover.evaluate((element) => {
        const items = element.querySelector(
          '.dnb-forms-field-multi-selection__items'
        )
        const list = element.querySelector(
          '.dnb-forms-field-multi-selection__list'
        )
        return items.clientHeight - list.clientHeight
      })
    )
    .toBe(0)

  const hintHeight = await getHeight()
  const hasIntermediateHeight = (heights: number[]) =>
    heights.some((height) => height > hintHeight && height < listHeight)
  expect(
    hasIntermediateHeight(
      await resize.evaluate(({ heights }) => heights.splice(0))
    )
  ).toBe(true)

  await search.clear()
  await expect.poll(getHeight).toBe(listHeight)
  expect(
    hasIntermediateHeight(await resize.evaluate(({ heights }) => heights))
  ).toBe(true)
  await expect(search).toBeFocused()
  await resize.evaluate(({ observer }) => observer.disconnect())
  await resize.dispose()

  await test.step('restores the list when the search is cleared before the transition starts', async () => {
    await search.evaluate(async (element: HTMLInputElement) => {
      const setValue = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      ).set
      const updateSearch = (value: string) => {
        setValue.call(element, value)
        element.dispatchEvent(new Event('input', { bubbles: true }))
      }

      updateSearch('1234145432')
      await new Promise(requestAnimationFrame)
      updateSearch('')
      await new Promise(requestAnimationFrame)
    })

    await expect(search).toHaveValue('')
    await expect(hint).toHaveCount(0)
    await expect(
      popover.locator('.dnb-forms-field-multi-selection__items')
    ).not.toHaveClass(/dnb-height-animation--animating/)
    await expect.poll(getHeight).toBe(listHeight)
  })
})

test('shows the clear search tooltip above the popover on keyboard focus', async ({
  page,
}) => {
  await page.goto(
    '/web/forms/base-fields/MultiSelection/#with-confirm-and-cancel'
  )
  await expect(page.locator('html')).toHaveAttribute(
    'data-portal-ready',
    'true'
  )

  await page
    .locator('[data-visual-test="multi-selection-confirm-cancel"]')
    .getByRole('button', { name: 'Select cities' })
    .click()
  const popover = page.locator('.dnb-forms-field-multi-selection__popover')
  const search = popover.getByRole('searchbox', { name: 'Søk' })
  await search.fill('test')
  await expect(popover.getByText('Ingen alternativer')).toBeVisible()
  await search.press('Tab')
  await expect(
    popover.getByRole('button', { name: 'Nullstill' })
  ).toBeFocused()

  const tooltip = page
    .getByRole('tooltip')
    .filter({ hasText: 'Nullstill' })
  await expect(tooltip).toBeVisible()
  await expect
    .poll(() =>
      tooltip.evaluate((element) => {
        const { x, width, bottom } = element.getBoundingClientRect()
        return element.contains(
          document.elementFromPoint(x + width / 2, bottom - 4)
        )
      })
    )
    .toBe(true)
})

test('keeps long trigger text inside a narrow container', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 })
  await page.goto('/web/forms/base-fields/MultiSelection/')
  await expect(page.locator('html')).toHaveAttribute(
    'data-portal-ready',
    'true'
  )
  const example = page.locator(
    '[data-visual-test="multi-selection-basic"]'
  )
  const trigger = example.locator('.dnb-dropdown__trigger')
  await example.evaluate((element) => {
    element.style.width = '343px'
    element.querySelector('.dnb-dropdown__text__inner').textContent =
      'A very long text that should be truncated with an ellipsis and stay within the available space'
  })
  await page.evaluate(() => document.fonts.ready)

  for (const layout of ['vertical', 'horizontal']) {
    await test.step(`${layout} layout`, async () => {
      if (layout === 'horizontal') {
        await example.evaluate((element) => {
          element
            .querySelector('.dnb-forms-field-block__grid')
            .classList.replace(
              'dnb-forms-field-block--layout-vertical',
              'dnb-forms-field-block--layout-horizontal'
            )
        })
      }
      const width = await trigger.evaluate((button) => {
        const text = button.querySelector(
          '.dnb-dropdown__text__inner'
        ) as HTMLElement
        return {
          button: button.getBoundingClientRect().right,
          container: button
            .closest('[data-visual-test]')
            .getBoundingClientRect().right,
          text: text.clientWidth,
          fullText: text.scrollWidth,
          overflow: getComputedStyle(text).textOverflow,
        }
      })
      expect(width.button).toBeLessThanOrEqual(width.container + 1)
      expect(width.text).toBeLessThan(width.fullText)
      expect(width.overflow).toBe('ellipsis')
    })
  }
})

test('keeps the predefined width in the horizontal layout when the label wraps', async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 })
  await page.goto('/web/forms/base-fields/MultiSelection/')
  await expect(page.locator('html')).toHaveAttribute(
    'data-portal-ready',
    'true'
  )
  const example = page.locator(
    '[data-visual-test="multi-selection-basic"]'
  )
  await example.evaluate((element) => {
    element
      .querySelector('.dnb-forms-field-block__grid')
      .classList.replace(
        'dnb-forms-field-block--layout-vertical',
        'dnb-forms-field-block--layout-horizontal'
      )
    element.querySelector(
      '.dnb-forms-field-block__label__content'
    ).textContent =
      'A long field label that needs to wrap beside the multi selection field'
    element.querySelector('.dnb-dropdown__text__inner').textContent =
      'A very long text that should be truncated with an ellipsis'
  })
  await page.evaluate(() => document.fonts.ready)

  // The large width, the same as in the vertical layout
  await expect(async () => {
    const width = await example
      .locator('.dnb-dropdown__trigger')
      .evaluate((button) => button.getBoundingClientRect().width)
    expect(width).toBe(336)
  }).toPass()
})

test('keeps short trigger text visible in a table cell', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 })
  await page.goto('/web/forms/base-fields/MultiSelection/')
  await expect(page.locator('html')).toHaveAttribute(
    'data-portal-ready',
    'true'
  )
  const example = page.locator(
    '[data-visual-test="multi-selection-basic"]'
  )

  // A table sizes its cells to their content, so the field must keep the
  // width of its text there.
  await example.evaluate((element) => {
    const table = document.createElement('table')
    table.className = 'dnb-table'
    table.innerHTML =
      '<tbody><tr><td>Account</td><td></td><td>1 234,00</td><td>18.12.2026</td></tr></tbody>'
    table
      .querySelectorAll('td')[1]
      .appendChild(
        element.querySelector('.dnb-forms-field-multi-selection')
      )
    element.appendChild(table)
  })
  await page.evaluate(() => document.fonts.ready)

  const text = await example
    .locator('.dnb-dropdown__text__inner')
    .evaluate((element) => ({
      text: element.textContent,
      width: element.clientWidth,
      fullWidth: element.scrollWidth,
    }))
  expect(text.text).toBe('0 av 5 valgt')
  expect(text.width).toBeGreaterThan(0)
  expect(text.width).toBe(text.fullWidth)
})
