import { test, expect } from '@playwright/test'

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
  await trigger.evaluate((element) => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' })
  })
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

  await test.step('aligns the add action with the search field without resizing the popover', async () => {
    const list = popover.locator('.dnb-forms-field-multi-selection__list')
    await search.fill('1234567890')
    await expect(list.getByText('Ingen alternativer')).toBeVisible()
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
    const emptySize = await getSize()

    await search.fill('12345678901')
    await expect(addAccount).toBeVisible()
    await expect.poll(getSize).toEqual(emptySize)

    const [iconBox, searchBox] = await Promise.all([
      addAccount.locator('.dnb-button__icon').boundingBox(),
      popover
        .locator('.dnb-forms-field-multi-selection__search')
        .boundingBox(),
    ])
    expect(iconBox.x).toBe(searchBox.x)
  })

  await addAccount.click()
  await expect(search).toHaveValue('')
  await expect(search).toBeFocused()
  await expect(first).toBeChecked()
  await expect(
    popover.getByText('1234 56 78901', { exact: true })
  ).toBeInViewport()

  await search.fill('0123 45 67890')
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
