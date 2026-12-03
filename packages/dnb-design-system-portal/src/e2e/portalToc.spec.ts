import { test, expect, type Page } from '@playwright/test'

test.describe('Portal table of contents', () => {
  for (const width of [390, 1440]) {
    for (const { name, goto, trigger } of [
      {
        name: 'Portal Tools',
        goto: (page: Page) => page.goto('/uilib/components/button/'),
        trigger: '#portal-tools',
      },
      {
        name: 'a drawer',
        goto: (page: Page) => page.goto('/uilib/components/drawer/demos/'),
        trigger: '[data-visual-test="simple-drawer"] button',
      },
      {
        name: 'a dialog',
        goto: (page: Page) => page.goto('/uilib/components/dialog/demos/'),
        trigger: '[data-visual-test="dialog-default"] button',
      },
    ]) {
      test(`keeps the outline when opening ${name} at ${width}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 1000 })
        await goto(page)
        const toc = page.locator('#portal-page-toc')
        await expect(toc).toBeVisible()
        if (width === 390) {
          await toc
            .getByRole('button', { name: 'On this page', exact: true })
            .click()
        }
        const links = toc.locator('a')
        const labels = await links.allTextContents()
        expect(labels.length).toBeGreaterThan(1)

        await page.locator(trigger).first().click()
        const modal = page.getByRole('dialog')
        await expect(modal).toBeVisible()
        await expect(page.locator('main h1')).toHaveAttribute(
          'aria-hidden',
          'true'
        )
        await page.evaluate(() =>
          window.dispatchEvent(new Event('resize'))
        )
        await expect(toc).toBeVisible()
        await expect(links).toHaveText(labels)
        await expect(toc).toHaveAttribute('aria-hidden', 'true')

        await page.keyboard.press('Escape')
        await expect(modal).toBeHidden()
        await expect(toc).toBeVisible()
        await expect(links).toHaveText(labels)
        await expect(toc).not.toHaveAttribute('aria-hidden', 'true')
        if (width === 390) {
          await expect(
            toc.getByRole('button', { name: 'On this page', exact: true })
          ).toHaveAttribute('aria-expanded', 'true')
        }
      })
    }
  }

  test('contains wheel scrolling only while the outline overflows', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/web/components/card/')
    const scroll = page.locator(
      '#portal-page-toc .dnb-table-of-content__scroll'
    )
    await expect(scroll).toBeVisible()
    await expect(scroll).toHaveCSS('overscroll-behavior-y', 'contain')
    await page.setViewportSize({ width: 1440, height: 3000 })
    await expect(scroll).toHaveCSS('overscroll-behavior-y', 'auto')
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(scroll).toHaveCSS('overscroll-behavior-y', 'contain')
    await scroll.evaluate((element) =>
      element.scrollTo({ top: element.scrollHeight, behavior: 'instant' })
    )
    const bottom = await scroll.evaluate((element) => element.scrollTop)
    expect(bottom).toBeGreaterThan(0)
    await scroll.hover()
    for (let step = 0; step < 3; step++) {
      await page.mouse.wheel(0, 400)
    }
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    expect(await scroll.evaluate((element) => element.scrollTop)).toBe(
      bottom
    )

    await page.goto('/web/components/tag/demos/')
    await expect(scroll).toBeVisible()
    await expect(scroll).toHaveCSS('overscroll-behavior-y', 'auto')
    await scroll.hover()
    await page.mouse.wheel(0, 400)
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0)
  })

  for (const path of [
    '/web/forms/Form/Outlet/',
    '/web/forms/Form/Outlet/demos/',
  ]) {
    test(
      'hydrates the outlet-first example with its server outline at ' +
        path,
      async ({ page }) => {
        const errors: string[] = []
        page.on('pageerror', (error) => errors.push(error.message))
        page.on('console', (message) => {
          if (message.type() === 'error') {
            errors.push(message.text())
          }
        })
        await page.goto(path)
        await expect(
          page.locator('#OutletBeforeHandler .dnb-live-preview input')
        ).toHaveCount(2)
        await expect(page.locator('html')).toHaveAttribute(
          'data-portal-ready',
          'true'
        )
        expect(
          errors.filter((message) =>
            /hydration|hydrating|#418|did not match/i.test(message)
          )
        ).toEqual([])
      }
    )
  }

  test('keeps a tall outline below the header at the end of the page', async ({
    page,
  }) => {
    await page.goto('/web/forms/changelog/')
    const toc = page.locator('#portal-page-toc')
    for (const width of [1153, 1440, 1920]) {
      for (const height of [700, 900, 1300]) {
        await page.setViewportSize({ width, height })
        await expect(toc).toBeVisible()
        await page.evaluate(() =>
          window.scrollTo({
            top: document.documentElement.scrollHeight,
            behavior: 'instant',
          })
        )
        await expect
          .poll(async () => (await toc.boundingBox()).y)
          .toBeGreaterThanOrEqual(103)
      }
    }
    await expect(toc.locator('.dnb-table-of-content__scroll')).toHaveCSS(
      '--scrollbar-track-width',
      /^0?\.5rem$/
    )
  })

  test('keeps the last outline link fully visible when focused or selected', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 650 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/web/components/date-format/demos/')
    const toc = page.locator('#portal-page-toc')
    const scroll = toc.locator('.dnb-table-of-content__scroll')
    const links = toc.getByRole('link')
    const lastLink = links.last()
    const footer = page.getByRole('contentinfo')

    await expect(lastLink).toHaveText('Duration with different styles')
    const initialToc = await toc.boundingBox()
    const initialScroll = await scroll.boundingBox()

    const expectLastLinkAtEnd = async () => {
      await expect(async () => {
        const remaining = await scroll.evaluate(
          (element) =>
            element.scrollHeight - element.clientHeight - element.scrollTop
        )
        const scrollBox = await scroll.boundingBox()
        const linkBox = await lastLink.boundingBox()
        expect(remaining).toBeLessThanOrEqual(1)
        expect(linkBox.y).toBeGreaterThanOrEqual(scrollBox.y)
        expect(
          scrollBox.y + scrollBox.height - linkBox.y - linkBox.height
        ).toBeGreaterThanOrEqual(4)
      }).toPass({ timeout: 5000 })
    }

    await links.nth(-2).focus()
    await page.keyboard.press('Tab')
    await expect(lastLink).toBeFocused()
    await expectLastLinkAtEnd()

    await page.keyboard.press('Enter')
    await expect(lastLink).toHaveAttribute('aria-current', 'location')
    await expect(page).toHaveURL(/#duration-with-different-styles$/)
    await expect(async () => {
      await footer.scrollIntoViewIfNeeded({ timeout: 1000 })
      const finalScroll = await scroll.boundingBox()
      expect(
        Math.abs(
          (await footer.boundingBox()).y -
            finalScroll.y -
            finalScroll.height
        )
      ).toBeLessThanOrEqual(1)
    }).toPass({ timeout: 5000 })
    await expectLastLinkAtEnd()

    const finalToc = await toc.boundingBox()
    expect(finalToc.y).toBeCloseTo(initialToc.y)
    expect(finalToc.x).toBeCloseTo(initialToc.x)
    expect(
      Math.abs(650 - initialScroll.y - initialScroll.height)
    ).toBeLessThanOrEqual(1)
  })

  test('omits title-only outlines on desktop and mobile', async ({
    page,
  }) => {
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/about/our-story/')
      await expect(page.locator('#dnb-app-content h1')).toBeVisible()
      await expect(page.locator('#portal-page-toc')).toHaveCount(0)
      await expect(page.locator('#content-grid-sidebar')).toBeHidden()
    }
  })

  test('keeps schema validation errors within the demo at the narrowest desktop width', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1153, height: 900 })
    await page.goto(
      '/web/forms/Form/schema-validation/demos/#dependent-schema-across-sections'
    )
    const example = page.locator(
      '#DependentSchemaValidation .dnb-live-preview'
    )
    await example
      .getByRole('button', { name: 'Show errors', exact: true })
      .click()
    await expect(example.locator('output pre').last()).toContainText(
      'Dette feltet må fylles ut.'
    )
    const overflow = await example.evaluate((element) =>
      Math.max(
        ...Array.from(element.querySelectorAll('output, .dnb-card')).map(
          (child) =>
            child.getBoundingClientRect().right -
            element.getBoundingClientRect().right
        )
      )
    )
    expect(overflow).toBeLessThanOrEqual(1)
  })

  test('hides an opened outline when printing and restores it on screen', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await page.goto('/web/components/button/demos/')
    const toc = page.locator('#portal-page-toc')
    await toc
      .getByRole('button', { name: 'On this page', exact: true })
      .click()
    await expect(toc.getByRole('link').first()).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('#content-grid-sidebar')).toBeHidden()
    await page.emulateMedia({ media: 'screen' })
    await expect(toc.getByRole('link').first()).toBeVisible()
  })

  test('removes and restores links as page headings change dynamically', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(
      '/web/patterns-and-extensions/table-of-content/properties/'
    )
    const toc = page.locator('#portal-page-toc')
    const link = toc.getByRole('link', {
      name: 'TableOfContent.Item',
      exact: true,
    })
    const heading = page
      .locator('#tableofcontentitem')
      .locator('xpath=ancestor::h3')
    await link.click()
    await expect(link).toHaveAttribute('aria-current', 'location')
    await heading.evaluate((element) => {
      element.setAttribute('hidden', '')
    })
    await expect(link).toHaveCount(0)
    await expect(toc.locator('a[aria-current]')).toHaveCount(1)
    await heading.evaluate((element) => {
      element.removeAttribute('hidden')
    })
    await expect(link).toBeVisible()
    await heading.evaluate((element) => element.remove())
    await expect(link).toHaveCount(0)
    await expect(toc.locator('a[aria-current]')).toHaveCount(1)
  })

  test('limits an open mobile changelog to ten links and reveals every heading', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 1000 })
    await page.goto('/web/forms/changelog/')
    const toc = page.locator('#portal-page-toc')
    await toc
      .getByRole('button', { name: 'On this page', exact: true })
      .click()
    await expect(toc.getByRole('link')).toHaveCount(10)
    const total = await toc.locator('a').count()
    expect(total).toBeGreaterThan(10)
    await toc
      .getByRole('button', { name: 'Show all', exact: true })
      .click()
    await expect(toc.getByRole('link')).toHaveCount(total)
    await expect(toc.getByRole('link').nth(10)).toBeFocused()
    await expect(
      toc.getByRole('button', { name: 'Show all', exact: true })
    ).toHaveCount(0)
    await page.reload()
    await expect(
      toc.getByRole('button', { name: 'On this page', exact: true })
    ).toHaveAttribute('aria-expanded', 'true')
    await expect(toc.getByRole('link')).toHaveCount(10)
    await page.setViewportSize({ width: 1440, height: 1000 })
    await expect(toc.getByRole('link')).toHaveCount(total)
    await expect(
      toc.getByRole('button', { name: 'Show all', exact: true })
    ).not.toBeVisible()
  })

  test('marks Requirements before the exact last scroll pixel, including zoomed text', async ({
    page,
  }) => {
    for (const [width, height, fontSize] of [
      [1440, 900, 16],
      [1440, 1000, 17],
      [390, 844, 16],
    ]) {
      await page.setViewportSize({ width, height })
      await page.goto('/web/forms/')
      const toc = page.locator('#portal-page-toc')
      await expect(toc).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute(
        'data-portal-ready',
        'true'
      )
      await expect(toc.locator('style')).toHaveCount(0)
      if (width === 390) {
        await toc
          .getByRole('button', { name: 'On this page', exact: true })
          .click()
      }
      await expect(
        toc.locator('.dnb-height-animation--animating')
      ).toHaveCount(0)
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate((fontSize) => {
        document.documentElement.style.fontSize = fontSize + 'px'
        window.dispatchEvent(new WheelEvent('wheel'))
      }, fontSize)
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve())
            )
          )
      )
      // Narrow layouts can leave less than 20px for the final section.
      for (const gap of [1, 0.5, 0]) {
        await page.evaluate(
          (gap) =>
            window.scrollTo({
              top:
                document.documentElement.scrollHeight - innerHeight - gap,
              behavior: 'instant',
            }),
          gap
        )
        await expect(
          toc.getByRole('link', { name: 'Requirements', exact: true })
        ).toHaveAttribute('aria-current', 'location')
      }
    }
  })
  test('visits every Forms heading when slowly scrolling down and up', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/web/forms/#quick-start')
    const toc = page.locator('#portal-page-toc')
    await expect(
      toc.getByRole('link', { name: 'Quick start', exact: true })
    ).toHaveAttribute('aria-current', 'location')
    const expected = await toc.locator('a').allTextContents()
    await page.evaluate(() => {
      window.dispatchEvent(new WheelEvent('wheel'))
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
    await expect(
      toc.getByRole('link', { name: expected[0], exact: true })
    ).toHaveAttribute('aria-current', 'location')
    const observed = await page.evaluate(async () => {
      const maximum = document.documentElement.scrollHeight - innerHeight
      const read = () =>
        document.querySelector('#portal-page-toc a[aria-current]')
          ?.textContent
      const down: string[] = []
      const up: string[] = []
      const sample = async (top: number, list: string[]) => {
        window.scrollTo({ top, behavior: 'instant' })
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve())
          )
        )
        const current = read()
        if (list.at(-1) !== current) {
          list.push(current)
        }
      }
      for (let top = 0; top < maximum; top += 40) {
        await sample(top, down)
      }
      await sample(maximum, down)
      for (let top = maximum; top > 0; top -= 40) {
        await sample(top, up)
      }
      await sample(0, up)
      return { down, up }
    })
    expect(observed.down).toEqual(expected)
    expect(observed.up).toEqual([...expected].reverse())
    await expect(page).toHaveURL(/#quick-start$/)
  })
  test('uses a visible arrival hash only until manual scrolling starts', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/web/forms/#create-your-own-component')
    const toc = page.locator('#portal-page-toc')
    const link = toc.getByRole('link', {
      name: 'Create your own component',
      exact: true,
    })
    await expect(link).toHaveAttribute('aria-current', 'location')
    await expect(
      toc.getByRole('link', { name: 'Requirements', exact: true })
    ).not.toHaveAttribute('aria-current')
    await page.mouse.wheel(0, -1500)
    await expect(link).not.toHaveAttribute('aria-current', 'location')
    await expect(page).toHaveURL(/#create-your-own-component$/)
    await page.evaluate(() =>
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: 'instant',
      })
    )
    await expect(
      toc.getByRole('link', { name: 'Requirements', exact: true })
    ).toHaveAttribute('aria-current', 'location')
  })
  test('keeps the selection outline aligned after page changes', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/web/patterns-and-extensions/table-of-content/')
    await page
      .getByRole('tab', { name: 'Properties', exact: true })
      .click()
    await expect(
      page.locator('#portal-page-toc a[href="#tableofcontentroot"]')
    ).toBeVisible()
    await expect(page.locator('[data-toc-entering]')).toHaveCount(0)
    await expect
      .poll(async () =>
        page.locator('#portal-page-toc').evaluate((element) => {
          const link = element
            .querySelector('a[aria-current]')
            .getBoundingClientRect()
          const marker = element
            .querySelector('.dnb-table-of-content__marker')
            .getBoundingClientRect()
          return Math.max(
            Math.abs(link.top - marker.top),
            Math.abs(link.left - marker.left),
            Math.abs(link.width - marker.width),
            Math.abs(link.height - marker.height)
          )
        })
      )
      .toBeLessThan(1)
  })

  test('keeps the saved open chevron still during page navigation and animates user toggles', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 1000 })
    await page.goto('/web/patterns-and-extensions/table-of-content/')
    const toc = page.locator('#portal-page-toc')
    const toggle = toc.getByRole('button', {
      name: 'On this page',
      exact: true,
    })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect
      .poll(() =>
        toggle.evaluate(
          (element) => element.getAnimations({ subtree: true }).length
        )
      )
      .toBe(0)
    await page.evaluate(() => {
      window['tocChevronTransitions'] = []
      document.addEventListener(
        'transitionrun',
        (event: TransitionEvent) => {
          const target = event.target as Element
          if (
            target.closest(
              '#portal-page-toc .dnb-table-of-content__toggle .dnb-icon'
            )
          ) {
            window['tocChevronTransitions'].push(event.propertyName)
          }
        }
      )
    })
    for (const tab of ['Properties', 'Demos']) {
      await page.getByRole('tab', { name: tab, exact: true }).click()
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      await expect(toc.locator('style')).toHaveCount(0)
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve())
            )
          )
      )
      expect(
        await page.evaluate(() => window['tocChevronTransitions'])
      ).toEqual([])
    }
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect
      .poll(() =>
        page.evaluate(() => window['tocChevronTransitions'].length)
      )
      .toBeGreaterThan(0)
  })

  test('remembers the mobile disclosure choice across pages, reloads and breakpoint changes', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 1000 })
    await page.goto('/web/patterns-and-extensions/table-of-content/')
    const toc = page.locator('#portal-page-toc')
    await expect(
      toc.getByRole('button', { name: 'On this page', exact: true })
    ).toHaveAttribute('aria-expanded', 'false')
    await toc
      .getByRole('button', { name: 'On this page', exact: true })
      .click()
    await page.reload()
    await expect(
      toc.getByRole('button', { name: 'On this page', exact: true })
    ).toHaveAttribute('aria-expanded', 'true')
    await page
      .getByRole('tab', { name: 'Properties', exact: true })
      .click()
    await expect(
      toc.getByRole('button', { name: 'On this page', exact: true })
    ).toHaveAttribute('aria-expanded', 'true')
    await expect(
      toc.getByRole('link', { name: 'TableOfContent.Root', exact: true })
    ).toBeVisible()
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.getByRole('tab', { name: 'Demos', exact: true }).click()
    await page.setViewportSize({ width: 390, height: 1000 })
    await expect(
      toc.getByRole('button', { name: 'On this page', exact: true })
    ).toHaveAttribute('aria-expanded', 'true')
    await toc
      .getByRole('button', { name: 'On this page', exact: true })
      .click()
    await page.getByRole('tab', { name: 'Overview', exact: true }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(
      /\/web\/patterns-and-extensions\/table-of-content\/?$/
    )
    await expect(
      page
        .locator('main')
        .getByRole('heading', { name: 'Overview', exact: true })
    ).toBeVisible()
    await expect(
      toc.getByRole('button', { name: 'On this page', exact: true })
    ).toHaveAttribute('aria-expanded', 'false')
    await expect(toc.getByRole('link')).toHaveCount(0)
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.reload()
    await page.setViewportSize({ width: 390, height: 1000 })
    await expect(
      toc.getByRole('button', { name: 'On this page', exact: true })
    ).toHaveAttribute('aria-expanded', 'false')
    expect(
      await page.evaluate(() =>
        sessionStorage.getItem('portal-toc-expanded')
      )
    ).toBe('false')
  })
  for (const width of [390, 1440]) {
    test(
      'includes the page title and returns focus to H1 at width ' + width,
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.setViewportSize({ width, height: 1000 })
        await page.goto('/web/patterns-and-extensions/table-of-content/')
        const toc = page.locator('#portal-page-toc')
        if (width === 390) {
          await toc
            .getByRole('button', { name: 'On this page', exact: true })
            .click()
        }
        const title = toc.getByRole('link', {
          name: 'TableOfContent',
          exact: true,
        })
        await expect(
          toc.locator('.dnb-table-of-content__list > li > a').first()
        ).toHaveText('TableOfContent')
        await expect(title).toHaveAttribute('aria-current', 'location')
        await toc
          .getByRole('link', {
            name: 'Navigation and current section',
            exact: true,
          })
          .click()
        await expect(title).not.toHaveAttribute('aria-current', 'location')
        await title.click()
        await expect(title).toHaveAttribute('aria-current', 'location')
        await expect(
          page.getByRole('heading', {
            name: 'TableOfContent',
            exact: true,
          })
        ).toBeFocused()
        await expect(page).toHaveURL(/#tableofcontent$/)
      }
    )
  }
  test('keeps the latest page after rapid tab changes and skips a collapsed mobile list', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/web/patterns-and-extensions/table-of-content/')
    await page.getByRole('tab', { name: 'Demos', exact: true }).click()
    await page
      .getByRole('tab', { name: 'Properties', exact: true })
      .click()
    const toc = page.locator('#content-grid-sidebar nav')
    await expect(
      toc.getByRole('link', {
        name: 'TableOfContent.Item events',
        exact: true,
      })
    ).toBeVisible()
    await expect(toc.locator('a')).toHaveCount(10)
    await expect(page.locator('[data-toc-outgoing]')).toHaveCount(0)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('tab', { name: 'Demos', exact: true }).click()
    await expect(
      toc.getByRole('button', { name: 'On this page', exact: true })
    ).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('[data-toc-outgoing]')).toHaveCount(0)
    await toc
      .getByRole('button', { name: 'On this page', exact: true })
      .click()
    await expect(
      toc.getByRole('link', { name: 'Compose section links', exact: true })
    ).toBeVisible()
  })
  test('does not animate heading replacements in the Portal', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/web/patterns-and-extensions/table-of-content/')
    await page.evaluate(() => {
      window['portalHeadingAnimations'] = 0
      const original = Element.prototype.animate
      Element.prototype.animate = function (frames, options) {
        if (
          this.closest('#portal-page-toc') &&
          this.matches(
            '.dnb-table-of-content__scroll, .dnb-table-of-content__link'
          )
        ) {
          window['portalHeadingAnimations']++
        }
        return original.call(this, frames, options)
      }
    })
    await page
      .getByRole('tab', { name: 'Properties', exact: true })
      .click()
    await expect(
      page
        .locator('#content-grid-sidebar')
        .getByRole('link', { name: 'TableOfContent.Root', exact: true })
    ).toBeVisible()
    await expect(page.locator('[data-toc-outgoing]')).toHaveCount(0)
    expect(
      await page.evaluate(() => window['portalHeadingAnimations'])
    ).toBe(0)
    expect(
      await page
        .locator('#content-grid-sidebar')
        .evaluate(
          (element) =>
            element
              .getAnimations({ subtree: true })
              .filter(
                (animation) =>
                  !('transitionProperty' in animation) &&
                  !('animationName' in animation) &&
                  animation.effect instanceof KeyframeEffect &&
                  animation.effect.target instanceof Element &&
                  animation.effect.target.matches(
                    '.dnb-table-of-content__scroll, .dnb-table-of-content__link'
                  )
              ).length
        )
    ).toBe(0)
  })
  test('uses the same desktop TOC position with and without breadcrumbs', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    for (const path of [
      '/web/forms/changelog/',
      '/web/patterns-and-extensions/using-patterns-and-extensions/',
      '/web/patterns-and-extensions/table-of-content/',
    ]) {
      await page.goto(path)
      const toc = page.locator('#content-grid-sidebar nav')
      await expect(toc).toBeVisible()
      expect((await toc.boundingBox()).y).toBeCloseTo(104, 0)
      const initialTop = (await toc.boundingBox()).y
      for (const top of [16, 48, 160, 500]) {
        await page.evaluate(
          (top) => window.scrollTo({ top, behavior: 'instant' }),
          top
        )
        expect((await toc.boundingBox()).y).toBeCloseTo(initialTop, 0)
      }
    }
  })
  test('keeps the title spacing above the first content heading on desktop', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    for (const { path, above, gap } of [
      {
        path: '/design-foundations/design-principles/',
        above: 'h1',
        gap: 40,
      },
      {
        path: '/web/components/button/',
        above: '[data-portal-page-tabs]',
        gap: 48,
      },
    ]) {
      await page.goto(path)
      await expect(page.locator('html')).toHaveAttribute(
        'data-portal-ready',
        'true'
      )
      await expect(page.locator('#content-grid-sidebar nav')).toBeVisible()
      const title = await page
        .locator('#content-grid-header')
        .locator(above)
        .boundingBox()
      const firstContent = await page
        .locator('#tab-bar-content > :first-child')
        .boundingBox()
      expect(firstContent.y - title.y - title.height).toBe(gap)
    }
  })
  test('renders the TOC in the first frame containing page headings', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.addInitScript(() => {
      const sample = () => {
        if (document.querySelector('#tab-bar-content h2 .anchor-hash')) {
          document.documentElement.dataset.tocAtFirstContentPaint = String(
            Boolean(document.querySelector('#content-grid-sidebar nav'))
          )
        } else {
          requestAnimationFrame(sample)
        }
      }
      requestAnimationFrame(sample)
    })
    await page.goto('/web/patterns-and-extensions/table-of-content/demos/')
    await expect(page.locator('html')).toHaveAttribute(
      'data-toc-at-first-content-paint',
      'true'
    )
  })
  for (const expanded of [true, false]) {
    test(
      'restores stored disclosure ' +
        expanded +
        ' before hydration without moving content',
      async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 1000 })
        await page.addInitScript((expanded) => {
          sessionStorage.setItem(
            'portal-toc-expanded',
            JSON.stringify(expanded)
          )
        }, expanded)
        const errors: string[] = []
        page.on('console', (message) => {
          if (/hydration|did not match/i.test(message.text())) {
            errors.push(message.text())
          }
        })
        page.on('pageerror', (error) => errors.push(error.message))
        let resume: () => void
        const hydration = new Promise<void>((resolve) => {
          resume = resolve
        })
        await page.route(/\.m?js(?:\?|$)/, async (route) => {
          await hydration
          await route.continue()
        })
        try {
          await page.goto('/web/forms/changelog/', {
            waitUntil: 'commit',
          })
          const content = page.locator('#tab-bar-content')
          await expect(content).toHaveCSS('line-height', '24px')
          await page.evaluate(() =>
            document.fonts.load(
              '16px ' + getComputedStyle(document.body).fontFamily
            )
          )
          const toc = page.locator('#portal-page-toc')
          await expect(
            page.locator('[data-table-of-content-pre-hydration]')
          ).toHaveCount(1)
          if (expanded) {
            await expect(toc.getByRole('link')).toHaveCount(10)
            await expect(
              toc.getByRole('button', { name: 'Show all', exact: true })
            ).toBeVisible()
          } else {
            await expect(toc.getByRole('link')).toHaveCount(0)
          }
          const before = await content.boundingBox()
          const navBefore = await toc.boundingBox()
          await toc.evaluate((element) => {
            const heights: number[] = []
            window['tocHydrationHeights'] = heights
            const sample = () => {
              heights.push(element.getBoundingClientRect().height)
              if (window['tocHydrationHeights'] === heights) {
                requestAnimationFrame(sample)
              }
            }
            requestAnimationFrame(sample)
          })
          resume()
          await expect(page.locator('html')).toHaveAttribute(
            'data-portal-ready',
            'true'
          )
          await expect(
            toc.getByRole('button', { name: 'On this page', exact: true })
          ).toHaveAttribute('aria-expanded', String(expanded))
          await expect(
            page.locator('[data-table-of-content-pre-hydration]')
          ).toHaveCount(0)
          await expect(
            toc.locator('.dnb-height-animation--animating')
          ).toHaveCount(0)
          expect((await content.boundingBox()).y).toBeCloseTo(before.y, 0)
          expect((await toc.boundingBox()).height).toBeCloseTo(
            navBefore.height,
            0
          )
          const heights = await page.evaluate(() => {
            const heights: number[] = window['tocHydrationHeights']
            delete window['tocHydrationHeights']
            return heights
          })
          expect(heights.length).toBeGreaterThan(0)
          expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(
            1
          )
          expect(errors).toEqual([])
        } finally {
          resume()
          await page.unrouteAll({ behavior: 'wait' })
        }
      }
    )
  }
  test('keeps content in place while the TOC hydrates', async ({
    page,
  }) => {
    const hydrationErrors: string[] = []
    page.on('console', (message) => {
      if (/hydration|did not match/i.test(message.text())) {
        hydrationErrors.push(message.text())
      }
    })
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      let resume: () => void
      const hydration = new Promise<void>((resolve) => {
        resume = resolve
      })
      await page.route(/\.m?js(?:\?|$)/, async (route) => {
        await hydration
        await route.continue()
      })
      await page.goto(
        '/web/patterns-and-extensions/table-of-content/demos/',
        {
          waitUntil: 'commit',
        }
      )
      const content = page.locator('#tab-bar-content')
      await content.waitFor()
      await expect(content).toHaveCSS('line-height', '24px')
      await page.evaluate(() =>
        document.fonts.load(
          '16px ' + getComputedStyle(document.body).fontFamily
        )
      )
      const before = await content.boundingBox()
      const navigation = page.locator('#content-grid-sidebar nav')
      expect(await navigation.count()).toBe(1)
      await expect(navigation).toBeVisible()
      if (width < 1152) {
        await expect(navigation.getByRole('button')).toBeVisible()
        await expect(navigation.getByRole('link')).toHaveCount(0)
      } else {
        await expect(navigation.getByRole('link').first()).toBeVisible()
      }
      const linksBefore = await navigation.locator('a').allTextContents()
      expect(linksBefore[0]).toBe('TableOfContent')
      resume()
      await expect(page.locator('html')).toHaveAttribute(
        'data-portal-ready',
        'true'
      )
      await expect(navigation.locator('style')).toHaveCount(0)
      await expect(page.locator('#content-grid-sidebar nav')).toBeVisible()
      await expect(navigation.locator('a')).toHaveText(linksBefore)
      const after = await content.boundingBox()
      expect(after.y).toBeCloseTo(before.y, 0)
      expect(after.x).toBeCloseTo(before.x, 0)
      expect(after.width).toBeCloseTo(before.width, 0)
      await page.unrouteAll({ behavior: 'wait' })
    }
    expect(hydrationErrors).toEqual([])
  })
  for (const path of [
    '/web/patterns-and-extensions/table-of-content/demos/',
    '/web/releases-and-upgrades/',
    '/web/forms/',
  ]) {
    test('balances mobile TOC spacing at ' + path, async ({ page }) => {
      for (const width of [390, 768]) {
        await page.setViewportSize({ width, height: 1000 })
        await page.goto(path)
        await expect(page.locator('html')).toHaveAttribute(
          'data-portal-ready',
          'true'
        )
        const toc = page.locator('#content-grid-sidebar')
        await expect(toc.locator('nav')).toBeVisible()
        const toggle = toc.getByRole('button', {
          name: 'On this page',
          exact: true,
        })
        const hasTabs = await page
          .locator('[data-portal-page-tabs]')
          .count()
        for (const expanded of [false, true]) {
          if (
            (await toggle.getAttribute('aria-expanded')) !==
            String(expanded)
          ) {
            await toggle.click()
          }
          await expect(
            toc.locator('.dnb-height-animation--animating')
          ).toHaveCount(0)
          const header = await page
            .locator('#content-grid-header')
            .boundingBox()
          const navigation = await toc.boundingBox()
          const firstContent = await page
            .locator('#tab-bar-content > :first-child')
            .boundingBox()
          expect(navigation.y - header.y - header.height).toBe(
            hasTabs ? 24 : 0
          )
          expect(firstContent.y - navigation.y - navigation.height).toBe(
            24
          )
        }
      }
    })
  }
  test('avoids destination tooltip flashes and preserves direct anchor focus', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(
      '/web/patterns-and-extensions/table-of-content/properties'
    )
    const link = page.locator('#content-grid-sidebar').getByRole('link', {
      name: 'TableOfContent.Item',
      exact: true,
    })
    await link.waitFor()
    const observedTooltips = page.evaluate(
      () =>
        new Promise<string[]>((resolve) => {
          const shown = new Set<string>()
          const observer = new MutationObserver(() => {
            document
              .querySelectorAll('.dnb-tooltip--active')
              .forEach((tooltip) => shown.add(tooltip.textContent))
          })
          observer.observe(document.body, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ['class'],
          })
          setTimeout(() => {
            observer.disconnect()
            resolve([...shown])
          }, 1500)
        })
    )
    await link.click()
    await expect(
      page.getByRole('heading', {
        name: 'TableOfContent.Item',
        exact: true,
      })
    ).toBeFocused()
    // A repeated fragment uses native navigation without a route change.
    await link.click()
    expect(await observedTooltips).toEqual([])
    await expect(page.locator('#tableofcontentitem')).toBeFocused()
    await page.locator('#tableofcontentitem').blur()
    await page.locator('#tableofcontentitem').focus()
    await expect(
      page.locator('.dnb-tooltip--active', {
        hasText: 'Click to set an Anchor URL',
      })
    ).toBeVisible()
  })
  for (const height of [1000, 1600]) {
    test(
      'keeps the clicked destination selected on a short page at height ' +
        height,
      async ({ page }) => {
        await page.setViewportSize({ width: 1440, height })
        await page.goto('/web/components/icon-primary/demos/')
        const toc = page.locator('#content-grid-sidebar nav')
        const link = toc.getByRole('link', {
          name: 'Default Icon with custom, but fixed size (64)',
          exact: true,
        })
        if (height === 1600) {
          await link.focus()
          await page.keyboard.press('Enter')
        } else {
          await link.click()
        }
        await expect(link).toHaveAttribute('aria-current', 'location')
        const selected = await toc.evaluate(async (element) => {
          const result = new Set<string>()
          const start = performance.now()
          await new Promise<void>((resolve) => {
            const sample = () => {
              result.add(
                element.querySelector('a[aria-current]')?.textContent
              )
              if (performance.now() - start < 1500) {
                requestAnimationFrame(sample)
              } else {
                resolve()
              }
            }
            requestAnimationFrame(sample)
          })
          return [...result]
        })
        expect(selected).toEqual([
          'Default Icon with custom, but fixed size (64)',
        ])
        expect(
          await page.evaluate(
            () =>
              Math.abs(
                window.scrollY +
                  innerHeight -
                  document.documentElement.scrollHeight
              ) < 2
          )
        ).toBe(true)
        await expect(
          page.getByRole('heading', {
            name: 'Default Icon with custom, but fixed size (64)',
            exact: true,
          })
        ).toBeFocused()
        if (height === 1600) {
          expect(await page.evaluate(() => window.scrollY)).toBe(0)
        }
        await page.mouse.wheel(0, -500)
        await expect(link).not.toHaveAttribute('aria-current', 'location')
      }
    )
  }
  test('keeps a clicked section selected throughout smooth scrolling and below the header', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/web/patterns-and-extensions/table-of-content/')
    const toc = page.locator('#content-grid-sidebar nav')
    const link = toc.getByRole('link', {
      name: 'Navigation and current section',
      exact: true,
    })
    await link.click()
    await expect(link).toHaveAttribute('aria-current', 'location')
    const selected = await toc.evaluate(async (element) => {
      const result = new Set<string>()
      const start = performance.now()
      await new Promise<void>((resolve) => {
        const sample = () => {
          result.add(element.querySelector('a[aria-current]')?.textContent)
          if (performance.now() - start < 1000) {
            requestAnimationFrame(sample)
          } else {
            resolve()
          }
        }
        requestAnimationFrame(sample)
      })
      return [...result]
    })
    expect(selected).toEqual(['Navigation and current section'])
    const heading = page.getByRole('heading', {
      name: 'Navigation and current section',
      exact: true,
    })
    expect((await heading.boundingBox()).y).toBeGreaterThanOrEqual(56)
    await page.mouse.wheel(0, -100)
    await page.evaluate(() =>
      window.scrollTo({ top: 0, behavior: 'instant' })
    )
    await expect
      .poll(async () => (await heading.boundingBox()).y)
      .toBeGreaterThan(1000)
    await expect(link).not.toHaveAttribute('aria-current', 'location')
  })
  test('keeps the desktop TOC position and matches the left sidebar gap', async ({
    page,
  }) => {
    for (const width of [1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 })
      await page.goto('/web/patterns-and-extensions/table-of-content/')
      const toc = page.locator('#content-grid-sidebar nav')
      await expect(toc.locator('a').first()).toBeVisible()
      const title = await toc
        .locator('.dnb-table-of-content__title')
        .boundingBox()
      const navigation = await toc.boundingBox()
      const content = await page.locator('#tab-bar-content').boundingBox()
      const contentArea = await page
        .locator('.dnb-app-content')
        .boundingBox()
      expect(title.y).toBeCloseTo(104, 0)
      const gap = navigation.x - (content.x + content.width)
      expect(gap).toBeCloseTo(content.x - contentArea.x, 0)
    }
  })
  test('shows breakout dividers at both page edges around centered content', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1000 })
    await page.goto('/web/components/tabs/demos/')
    const tabs = page.locator('.dnb-live-preview .dnb-tabs__tabs').first()
    await expect(tabs).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const content = await page.locator('#tab-bar-content').boundingBox()
    const contentArea = await page
      .locator('.dnb-app-content')
      .boundingBox()
    const toc = await page.locator('#content-grid-sidebar').boundingBox()
    const tabList = await tabs.boundingBox()
    const left = {
      x: Math.ceil(contentArea.x) + 8,
      y: Math.floor(tabList.y + tabList.height) - 2,
      width: 8,
      height: 4,
    }
    const right = {
      ...left,
      x: Math.floor(contentArea.x + contentArea.width) - 16,
    }
    const outline = { ...left, x: Math.ceil(toc.x) + 8 }
    expect(left.x + left.width).toBeLessThan(content.x - 32)
    expect(right.x).toBeGreaterThan(content.x + content.width + 32)
    const visibleLeft = await page.screenshot({ clip: left })
    const visibleRight = await page.screenshot({ clip: right })
    const visibleOutline = await page.screenshot({ clip: outline })
    await page.addStyleTag({
      content:
        '.dnb-live-preview .dnb-tabs__tabs::before { visibility: hidden !important; }',
    })
    expect(visibleLeft.equals(await page.screenshot({ clip: left }))).toBe(
      false
    )
    expect(
      visibleRight.equals(await page.screenshot({ clip: right }))
    ).toBe(false)
    expect(
      visibleOutline.equals(await page.screenshot({ clip: outline }))
    ).toBe(true)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
  })
  test('keeps the desktop TOC at its starting position from the first scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/web/components/button/')
    const toc = page.locator('#content-grid-sidebar nav')
    await expect(toc.locator('a').first()).toBeVisible()
    // Clipped ancestors make the sticky TOC flicker while scrolling in Safari.
    expect(
      await toc.evaluate((element) => {
        const clippedAncestors = []
        for (
          let ancestor = element.parentElement;
          ancestor;
          ancestor = ancestor.parentElement
        ) {
          const { overflowX, overflowY } = getComputedStyle(ancestor)
          if (overflowX !== 'visible' || overflowY !== 'visible') {
            clippedAncestors.push({
              className: ancestor.className,
              overflowX,
              overflowY,
            })
          }
        }
        return clippedAncestors
      })
    ).toEqual([])
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
    const initialTop = (await toc.boundingBox()).y
    for (const top of [16, 48, 160, 500]) {
      await page.evaluate(
        (top) => window.scrollTo({ top, behavior: 'instant' }),
        top
      )
      await expect
        .poll(async () => (await toc.boundingBox()).y)
        .toBeCloseTo(initialTop, 0)
    }
  })
  test('follows headings with non-ASCII ids', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/web/components/number-format/demos/')
    const link = page.locator('#content-grid-sidebar').getByRole('link', {
      name: 'National Identification number (Fødselsnummer)',
      exact: true,
    })
    await link.click()
    await expect(page).toHaveURL(
      /national-identification-number-f%C3%B8dselsnummer$/
    )
    await expect(link).toHaveAttribute('aria-current', 'location')
    await expect(
      page.getByRole('heading', {
        name: 'National Identification number (Fødselsnummer)',
        exact: true,
      })
    ).toBeFocused()
  })
  test('navigates to headings and updates after a tab route change', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/web/components/button/')
    const toc = page.locator('#content-grid-sidebar nav')
    const link = toc.getByRole('link', {
      name: 'Typography',
      exact: true,
    })
    await link.click()
    await expect(page).toHaveURL(/#typography$/)
    await expect(link).toHaveAttribute('aria-current', 'location')
    await expect(
      page.getByRole('heading', { name: 'Typography', exact: true })
    ).toBeFocused()
    await page
      .getByRole('tab', { name: 'Properties', exact: true })
      .click()
    await expect(
      toc.getByRole('link', { name: 'Properties', exact: true })
    ).toBeVisible()
    await expect(
      toc.getByRole('link', { name: 'Typography', exact: true })
    ).toHaveCount(0)
  })

  test('includes rendered documentation headings and inline code without headings from demos', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(
      '/web/patterns-and-extensions/table-of-content/properties/'
    )
    await expect(
      page.locator('#content-grid-sidebar a').first()
    ).toBeVisible()
    await page.goto('/web/forms/Form/Section/')
    const toc = page.locator('#content-grid-sidebar nav')
    await expect(toc.locator('a').first()).toBeVisible()
    expect(
      await toc.locator('a').evaluateAll((links) =>
        links.every((link) => {
          const id = decodeURIComponent(link.getAttribute('href').slice(1))
          return Boolean(
            document.getElementById(id)?.closest('h1, h2, h3, h4, h5, h6')
          )
        })
      )
    ).toBe(true)
  })

  test('uses a mobile disclosure and keeps focus mode free from the page TOC', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/web/components/button/demos/')
    const toc = page.locator('#content-grid-sidebar nav')
    const toggle = toc.getByRole('button', {
      name: 'On this page',
      exact: true,
    })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(toc.getByRole('link').first()).toBeVisible()
    await page.goto(
      '/web/forms/base-fields/Boolean/?focusmode=CheckboxRequired#import'
    )
    await expect(
      page.locator('button[aria-label="Quit focus mode"]')
    ).toBeVisible()
    await expect(page.locator('#content-grid-sidebar')).toHaveCount(0)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
  })

  test('has one table of contents on getting started and no horizontal sidebar overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/web/contribute/local-development/')
    await expect(
      page.locator('#content-grid-sidebar nav a').first()
    ).toBeVisible()
    expect(
      await page
        .locator('#portal-sidebar-menu')
        .evaluate((element) => element.scrollWidth <= element.clientWidth)
    ).toBe(true)
    expect(
      await page
        .locator('#tab-bar-content > ul')
        .filter({ has: page.locator('a[href^="#"]') })
        .count()
    ).toBe(0)
  })
})
