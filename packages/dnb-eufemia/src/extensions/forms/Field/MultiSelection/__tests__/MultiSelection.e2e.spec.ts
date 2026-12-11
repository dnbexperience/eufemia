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
