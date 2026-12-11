import { test as base } from '@playwright/test'

const homeDate = '2026-11-15T12:00:00Z'

export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.clock.setFixedTime(homeDate)
    await provide(page)
  },
})

export const testWithClock = base.extend({
  page: async ({ page }, provide) => {
    await page.clock.install({ time: homeDate })
    await provide(page)
  },
})

export { expect } from '@playwright/test'
