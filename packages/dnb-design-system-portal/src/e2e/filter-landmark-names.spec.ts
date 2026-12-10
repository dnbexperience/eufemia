import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test('Filter examples have distinguishable landmarks', async ({
  page,
}) => {
  await page.goto('/web/components/filter/')
  await expect(page.locator('.dnb-live-preview').first()).toBeVisible()

  const result = await new AxeBuilder({ page })
    .withRules(['landmark-unique'])
    .analyze()

  expect(result.violations).toEqual([])
})
