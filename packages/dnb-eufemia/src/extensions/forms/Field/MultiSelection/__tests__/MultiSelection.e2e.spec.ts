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
