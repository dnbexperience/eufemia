import { test, expect, type Locator } from '@playwright/test'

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
  await scrollTriggerTo(trigger, 0.45)
  await trigger.click()
  const popover = page.locator(
    '.dnb-forms-field-multi-selection__popover-content'
  )
  const search = popover.getByRole('searchbox')
  const first = popover.getByRole('checkbox', { name: '1234 56 78901' })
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

  const addAccount = popover.getByRole('button', {
    name: 'Legg til 1234 56 78901',
  })

  await test.step('finds an existing account by its number', async () => {
    await search.fill('00000000001')
    await expect(
      popover.getByRole('checkbox', { name: 'Savings account' })
    ).toBeInViewport()
  })

  await test.step('keeps the popover size during the hint, lookup and add states', async () => {
    const list = popover.locator('.dnb-forms-field-multi-selection__list')
    const hint = list.getByText('Skriv inn 11 sifre', { exact: true })
    const checking = list.getByText('Sjekker', { exact: true })
    await search.fill('1234567890')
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
    await expect(addAccount).toHaveCount(0)
    await expect(search).toBeFocused()
    expect(await getSize()).toEqual(hintSize)

    await expect(addAccount).toBeVisible()
    await expect(checking).toHaveCount(0)
    await expect(hint).toHaveCount(0)
    await expect.poll(getSize).toEqual(hintSize)

    const [iconBox, searchBox] = await Promise.all([
      addAccount.locator('.dnb-button__icon').boundingBox(),
      popover
        .locator('.dnb-forms-field-multi-selection__search')
        .boundingBox(),
    ])
    expect(iconBox.x).toBe(searchBox.x)
  })

  const accountNumber = popover.getByText('1234 56 78901', { exact: true })
  await accountNumber.click({ position: { x: 1, y: 8 } })
  await expect(search).toHaveValue('12345678901')
  await expect(first).toHaveCount(0)

  await addAccount.click()
  await expect(search).toHaveValue('')
  await expect(search).toBeFocused()
  await expect(first).toBeChecked()
  await expect(
    popover.getByText('1234 56 78901', { exact: true })
  ).toBeInViewport()

  await search.fill('0123 45 67890')
  await expect(
    popover.getByRole('button', { name: 'Legg til 0123 45 67890' })
  ).toBeVisible()
  await search.press('Enter')
  await expect(search).toHaveValue('')
  await expect(search).toBeFocused()
  await expect(first).toBeChecked()
  await expect(second).toBeChecked()
  await expect(
    popover.getByText('0123 45 67890', { exact: true })
  ).toBeInViewport()
  await expect(
    popover.getByRole('checkbox', { name: 'Current account' })
  ).toBeVisible()

  await first.press('Space')
  await expect(first).toHaveCount(0)
  await expect(search).toBeFocused()
  await expect(second).toBeChecked()
})

test('keeps the add action clickable when there is little room below the trigger', async ({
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
  await popover.getByRole('searchbox').fill('12345678901')

  const addAccount = popover.getByRole('button', {
    name: 'Legg til 1234 56 78901',
  })
  await expect(addAccount).toBeInViewport({ ratio: 1 })
  await addAccount.click()
  await expect(
    popover.getByRole('checkbox', { name: '1234 56 78901' })
  ).toBeChecked()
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

  await search.fill('1234567890')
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

      updateSearch('1234567890')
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
