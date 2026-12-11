import { expect, testWithClock as test } from './shared/homeTest'
import waitForApp from './shared/waitForApp'

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(
    'drops controls only on client navigation with motion ' +
      reducedMotion,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.setViewportSize({ width: 1440, height: 1000 })
      await page.goto('/')
      await waitForApp(page)
      const items = page.locator('[data-hanging-item]')
      const lifts = () =>
        items.evaluateAll((items) =>
          items.map(
            (item) =>
              parseFloat(
                (item as HTMLElement).style.getPropertyValue('--lift-y')
              ) || 0
          )
        )
      expect((await lifts()).every((lift) => Math.abs(lift) <= 3)).toBe(
        true
      )
      await page
        .getByRole('navigation', { name: 'Get started' })
        .getByRole('link', { name: /Develop/ })
        .click()
      await expect(page).toHaveURL('/web/get-started/quick-start/')
      await expect(items).toHaveCount(0)
      const now = await page.evaluate(() => Date.now())
      await page.clock.pauseAt(now + 1000)
      await page
        .locator('#portal-sidebar-menu')
        .getByRole('link', { name: 'Go to Eufemia home', exact: true })
        .click()
      await expect(items).toHaveCount(6)
      await expect(
        items.first().locator('[data-home-specimen]')
      ).toBeVisible()
      if (reducedMotion === 'reduce') {
        expect(await lifts()).toEqual([0, 0, 0, 0, 0, 0])
      } else {
        expect((await lifts()).every((lift) => lift < -24)).toBe(true)
        const before = await lifts()
        await page.clock.runFor(64)
        const after = await lifts()
        expect(after[0]).toBeGreaterThan(before[0])
        expect(after[4]).toBe(before[4])
        await page.clock.runFor(4000)
        expect((await lifts()).every((lift) => Math.abs(lift) <= 3)).toBe(
          true
        )
      }
      await page.clock.resume()
      await page.reload()
      await waitForApp(page)
      expect((await lifts()).every((lift) => Math.abs(lift) <= 3)).toBe(
        true
      )
    }
  )
}
