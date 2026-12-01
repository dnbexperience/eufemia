import { test, expect } from '@playwright/test'

test('keeps the avatar shape visible in forced colors mode', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit',
    'WebKit does not support forced colors emulation.'
  )
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/web/components/avatar/demos/')
  await page.waitForFunction(() =>
    document.documentElement.hasAttribute('data-portal-ready')
  )

  // The color the browser uses for the CanvasText system color
  const canvasText = await page.evaluate(() => {
    const probe = document.createElement('span')
    probe.style.color = 'CanvasText'
    document.body.appendChild(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  })

  // Forced colors mode removes the background color, which is the only
  // thing that paints the circle, so an edge keeps its shape. The edge is
  // drawn above the content, so an image does not cover it.
  const avatars = page.locator(
    [
      '[data-visual-test="avatar-size-x-large"] .dnb-avatar',
      '[data-visual-test="avatar-image-local-png"] .dnb-avatar',
    ].join(', ')
  )
  expect(await avatars.count()).toBeGreaterThan(1)
  for (const avatar of await avatars.all()) {
    const edge = await avatar.evaluate((element) => {
      const style = getComputedStyle(element, '::after')
      return {
        border: `${style.borderTopStyle} ${style.borderTopWidth} ${style.borderTopColor}`,
        zIndex: style.zIndex,
      }
    })
    expect(edge).toEqual({
      border: `solid 1px ${canvasText}`,
      zIndex: '3',
    })
  }
})
