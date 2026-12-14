import { expect, test } from './shared/homeTest'
import waitForApp from './shared/waitForApp'

test.use({ browserName: 'webkit' })

test('WebKit releases Home animation effects behind the reveal menu and resumes them', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await waitForApp(page)
  const scene = page.locator('[data-motion-ready]')
  await expect
    .poll(() =>
      scene.evaluate(
        (root) => root.getAnimations({ subtree: true }).length
      )
    )
    .toBe(18)
  const poses = () =>
    scene
      .locator('[data-home-specimen]')
      .evaluateAll((parts) =>
        parts.map((part) => getComputedStyle(part).transform)
      )

  for (let attempt = 0; attempt < 2; attempt++) {
    await page.locator('#toggle-sidebar-menu').click()
    await expect(page.locator('[data-portal-home]')).toHaveAttribute(
      'data-motion-hidden'
    )
    await expect
      .poll(() =>
        scene.evaluate(
          (root) => root.getAnimations({ subtree: true }).length
        )
      )
      .toBe(0)
    const frozen = await scene
      .locator('[data-home-specimen]')
      .evaluateAll((parts) =>
        parts.every(
          (part) => new DOMMatrix(getComputedStyle(part).transform).is2D
        )
      )
    expect(frozen).toBe(true)

    await page
      .locator('#portal-sidebar-menu-drawer .dnb-modal__close-button')
      .click()
    await expect(page.locator('[data-portal-home]')).not.toHaveAttribute(
      'data-motion-hidden'
    )
    await expect
      .poll(() =>
        scene.evaluate(
          (root) =>
            root
              .getAnimations({ subtree: true })
              .filter(
                (animation) =>
                  animation.effect !== null &&
                  animation.playState === 'running'
              ).length
        )
      )
      .toBe(18)
    const restored = await poses()
    await expect
      .poll(async () =>
        (await poses()).every((pose, index) => pose !== restored[index])
      )
      .toBe(true)
  }
})

test('preserves the saved color scheme when Christmas loads automatically', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-10T12:00:00Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    localStorage.setItem(
      'eufemia-theme',
      JSON.stringify({ brand: 'ui', colorScheme: 'light' })
    )
  })
  await page.goto('/')
  await waitForApp(page)

  const snow = page.locator('.dnb-home-snow')
  await expect(snow).toBeAttached()
  await expect(page.locator('body')).toHaveClass(/color-scheme--light/)
  const snowfall = () =>
    snow.evaluate((layer) =>
      layer.getAnimations({ subtree: true }).map((animation) => {
        const keyframes = (
          animation.effect as KeyframeEffect
        ).getKeyframes()
        return keyframes.some(({ transform }) => transform !== undefined)
      })
    )
  await expect.poll(snowfall).toEqual([true, true])

  const flakesRepeat = await snow.evaluate((layer) =>
    ['::before', '::after'].map(
      (pseudo) =>
        !getComputedStyle(layer, pseudo).backgroundRepeat.includes(
          'no-repeat'
        )
    )
  )
  expect(flakesRepeat).toEqual([true, true])

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(snow).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(snow).toBeAttached()
})

test('WebKit drags the hanging card without selecting page text', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1600, height: 1000 })
  await page.goto('/')
  await waitForApp(page)
  await page.evaluate(() => document.fonts.ready)
  const card = page.locator('[data-hanging-item=carnegie]')
  const box = await card.locator('[data-home-specimen]').boundingBox()
  const x = box.x + box.width * 0.3
  const y = box.y + box.height * 0.5
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width + 120, y + 60, { steps: 20 })
  await expect(card).toHaveAttribute('data-dragging', 'true')
  expect(await page.evaluate(() => getSelection().toString())).toBe('')
  await page.mouse.up()
  expect(await page.evaluate(() => getSelection().toString())).toBe('')
  await expect(page.locator('body')).toHaveClass(/eufemia-theme__ui/)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  const checkbox = page.getByRole('checkbox', {
    name: 'DNB Carnegie',
    exact: true,
  })
  await checkbox.check()
  await expect(page.locator('body')).toHaveClass(/eufemia-theme__carnegie/)
  await checkbox.focus()
  await page.keyboard.press('Space')
  await expect(page.locator('body')).toHaveClass(/eufemia-theme__ui/)

  const heading = await page.locator('#welcome-heading').boundingBox()
  await page.mouse.move(heading.x + 5, heading.y + 25)
  await page.mouse.down()
  await page.mouse.move(heading.x + 140, heading.y + 25, { steps: 10 })
  await page.mouse.up()
  expect(await page.evaluate(() => getSelection().toString())).not.toBe('')
})
