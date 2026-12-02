import path from 'node:path'
import { compile } from 'sass'
import postcss from 'postcss'
import { PNG } from 'pngjs'
import { test, expect } from '@playwright/test'
import isolateStyles from '../../../plugins/postcss-isolated-style-scope'
import { transformCssnano } from '../../../../scripts/prebuild/tasks/transformUtils'

test.describe('Table sticky header with minified CSS', () => {
  let stickyCss: string

  test.beforeAll(async () => {
    const file = {
      path: path.resolve(__dirname, '../style/table-sticky.scss'),
    }
    const minified = await transformCssnano({ reduceIdents: false })(
      compile(file.path).css,
      file
    )
    stickyCss = (
      await postcss([
        isolateStyles({ scopeHash: 'eufemia-scope--portal' }),
      ]).process(minified, { from: file.path })
    ).css
  })

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 720 })
    await page.goto('/web/components/table/visual-tests/sticky-header/')
    await expect(page.locator('thead tr')).toHaveAttribute(
      'data-page-scroll'
    )
    await page.addStyleTag({ content: stickyCss })
  })

  test('follows page scrolling within the table bounds and preserves horizontal scrolling', async ({
    page,
  }) => {
    const table = page.locator('.dnb-table')
    const header = table.locator('thead tr')
    const scrollView = page.locator('.dnb-table__scroll-view')
    const headerTop = () =>
      header.evaluate((element) => element.getBoundingClientRect().top)

    const supportsTimeline = await page.evaluate(
      () =>
        CSS.supports('animation-timeline: scroll(root block)') &&
        CSS.supports('animation-range: 0 1px')
    )
    // Browsers without scroll timelines must continue receiving scroll events.
    // eslint-disable-next-line playwright/no-conditional-in-test
    if (supportsTimeline) {
      // Simulate scroll events arriving late, while the browser keeps scrolling.
      await page.evaluate(() => {
        document.addEventListener(
          'scroll',
          (event) => event.stopImmediatePropagation(),
          { capture: true }
        )
      })
    }

    await test.step('pins below the page header in both scroll directions', async () => {
      for (const scrollY of [700, 1000, 500]) {
        await page.evaluate((top) => window.scrollTo(0, top), scrollY)
        await expect.poll(headerTop).toBeCloseTo(56, 0)
      }
    })

    await test.step('keeps columns aligned during horizontal scrolling', async () => {
      const firstHeader = header.locator('th').first()
      const before = await firstHeader.boundingBox()
      await scrollView.evaluate((element) => {
        element.scrollLeft = 200
      })
      await expect(scrollView).toHaveJSProperty('scrollLeft', 200)
      await expect
        .poll(async () => (await firstHeader.boundingBox()).x)
        .toBeCloseTo(before.x - 200, 0)
      await expect.poll(headerTop).toBeCloseTo(56, 0)
    })

    await test.step('returns to its original position above the table', async () => {
      await page.evaluate(() => window.scrollTo(0, 0))
      await expect
        .poll(
          async () => (await headerTop()) - (await table.boundingBox()).y
        )
        .toBeCloseTo(0, 0)
    })

    await test.step('keeps the header pinned with reduced motion enabled', async () => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.evaluate(() => window.scrollTo(0, 700))
      await expect.poll(headerTop).toBeCloseTo(56, 0)

      for (const reset of [
        'animation: none !important;',
        'animation-delay: -1ms !important; animation-duration: 1ms !important;',
      ]) {
        const style = await page.addStyleTag({
          content: `@media (prefers-reduced-motion: reduce) {
            *, *::before, *::after { ${reset} }
          }`,
        })
        for (const scrollY of [700, 3000, 700]) {
          await page.evaluate((top) => window.scrollTo(0, top), scrollY)
          await expect.poll(headerTop).toBeCloseTo(56, 0)
        }
        await style.evaluate((element) => {
          element.parentNode?.removeChild(element)
        })
      }
    })

    await test.step('stops at the last table row', async () => {
      await table.evaluate((element) => {
        window.scrollTo(
          0,
          element.getBoundingClientRect().bottom + window.scrollY + 100
        )
      })
      await expect
        .poll(() =>
          table.evaluate(
            (element) =>
              element.querySelector('thead tr').getBoundingClientRect()
                .bottom - element.getBoundingClientRect().bottom
          )
        )
        .toBeCloseTo(0, 0)
    })
  })

  // At the last row, the header covers the bottom of the outline
  test('keeps the outline around a header that stops at the last row', async ({
    page,
  }) => {
    const table = page.locator('.dnb-table')
    const header = table.locator('thead tr')
    const firstCell = header.locator('th').first()
    await table.evaluate((element) => {
      element.classList.add('dnb-table--outline')
      const headerHeight = element.querySelector('thead tr').clientHeight
      const { bottom } = element.getBoundingClientRect()
      window.scrollTo(0, window.scrollY + bottom - 56 - headerHeight + 10)
    })

    await expect(header).toHaveAttribute('data-is-at-end')
    await expect(header).not.toHaveAttribute('data-is-sticky')
    await expect(firstCell).toHaveCSS('border-top-left-radius', '0px')
    await expect(firstCell).not.toHaveCSS(
      'border-bottom-left-radius',
      '0px'
    )
    await expect
      .poll(() =>
        firstCell.evaluate(
          (element) =>
            getComputedStyle(element, '::after').borderBottomStyle
        )
      )
      .toBe('solid')
  })

  // Browsers scroll focused elements only to the edge of the scroll container, underneath the sticky header
  test('keeps elements that get keyboard focus clear of the sticky header', async ({
    page,
    browserName,
  }) => {
    const header = page.locator('thead tr')
    const rows = page.locator('tbody tr')
    const addButtons = () =>
      rows.evaluateAll((trs: Array<HTMLTableRowElement>) => {
        trs.slice(0, 40).forEach((tr, index) => {
          const button = document.createElement('button')
          button.type = 'button'
          button.textContent = `Row ${index}`
          tr.cells[1].replaceChildren(button)
        })
      })
    // Moves focus up from the first button below the header to the one underneath it
    const focusButtonUnderneathHeader = async () => {
      const index = await rows.evaluateAll((trs: Array<HTMLElement>) => {
        const bottom = document
          .querySelector('thead tr')
          .getBoundingClientRect().bottom
        return trs.findIndex(
          (tr) =>
            tr.querySelector('button').getBoundingClientRect().top > bottom
        )
      })
      await rows.nth(index).getByRole('button').focus()
      await page.keyboard.press(
        browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab'
      )
      await expect(rows.nth(index - 1).getByRole('button')).toBeFocused()
    }
    // How much of the focused element the sticky header covers
    const coveredHeight = () =>
      page.evaluate(() => {
        const header = document.querySelector('thead tr')
        return (
          header.getBoundingClientRect().bottom -
          document.activeElement.getBoundingClientRect().top
        )
      })

    await test.step('when the header follows page scrolling', async () => {
      await addButtons()
      await page.evaluate(() =>
        window.scrollTo({ top: 1000, behavior: 'instant' })
      )
      await expect(header).toHaveAttribute('data-is-sticky')

      await focusButtonUnderneathHeader()
      await expect.poll(coveredHeight).toBeLessThanOrEqual(0)
    })

    // A focused row starts right at the bottom of the header, like a row in an accordion table
    await test.step('without scrolling when the header is not stuck', async () => {
      await rows.first().evaluate((tr: HTMLTableRowElement) => {
        tr.tabIndex = 0

        // Any scrolling finishes right away
        document.documentElement.style.scrollBehavior = 'auto'
        // Leaves room to scroll up, while the table stays below the page header
        window.scrollTo({
          top:
            window.scrollY +
            tr.closest('table').getBoundingClientRect().top -
            120,
          behavior: 'instant',
        })
      })
      await expect(header).not.toHaveAttribute('data-is-sticky')
      const scrollY = await page.evaluate(() => window.scrollY)

      await rows.first().getByRole('button').focus()
      await page.keyboard.press(
        browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab'
      )
      await expect(rows.first()).toBeFocused()

      // The correction waits until nothing has scrolled for a few frames
      const scrollYAfterFrames = await page.evaluate(
        () =>
          new Promise((resolve) => {
            let frames = 0
            const next = () =>
              ++frames < 20
                ? requestAnimationFrame(next)
                : resolve(window.scrollY)
            requestAnimationFrame(next)
          })
      )
      expect(scrollYAfterFrames).toBe(scrollY)
      await rows.first().evaluate((tr: HTMLTableRowElement) => {
        tr.removeAttribute('tabindex')
        document.documentElement.style.removeProperty('scroll-behavior')
      })
    })

    await test.step('when the header follows a scroll view with a scrollbar', async () => {
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: 'instant' })
      )
      await page
        .getByRole('button', { name: 'Toggle internal scroll' })
        .click()
      await page.setViewportSize({ width: 601, height: 720 })
      await expect(header).not.toHaveAttribute('data-page-scroll')
      await page
        .locator('.dnb-table__scroll-view')
        .evaluate((element) =>
          element.scrollTo({ top: 600, behavior: 'instant' })
        )
      await expect(header).toHaveAttribute('data-is-sticky')

      await focusButtonUnderneathHeader()
      await expect.poll(coveredHeight).toBeLessThanOrEqual(0)
    })

    // Browsers do not scroll an element that is inside the scroll container, even when the header covers it
    await test.step('when a script moves focus to an element underneath the header', async () => {
      // Scrolls a button 40px underneath the bottom of the stuck header
      await rows.nth(20).evaluate((tr: HTMLTableRowElement) => {
        const scrollView = tr.closest('.dnb-table__scroll-view')
        const button = tr.querySelector('button')
        const bottom = document
          .querySelector('thead tr')
          .getBoundingClientRect().bottom
        scrollView.scrollTo({
          top:
            scrollView.scrollTop +
            button.getBoundingClientRect().top -
            (bottom - 40),
          behavior: 'instant',
        })
      })
      await expect.poll(coveredHeight).toBeGreaterThan(0)
      await rows
        .nth(20)
        .getByRole('button')
        .evaluate((button) => {
          button.focus()
        })
      await expect.poll(coveredHeight).toBeLessThanOrEqual(0)
    })

    await test.step('without scrolling a scroll area inside a cell', async () => {
      await rows.nth(30).evaluate((tr: HTMLTableRowElement) => {
        const area = document.createElement('div')
        area.id = 'inner-area'
        area.style.cssText = 'height: 6rem; overflow: auto'
        for (let index = 0; index < 8; index++) {
          const button = document.createElement('button')
          button.type = 'button'
          button.textContent = `Option ${index}`
          // Three options fit exactly, so none is partly hidden from the start
          button.style.cssText = 'display: block; height: 2rem; margin: 0'
          area.append(button)
        }
        tr.cells[2].replaceChildren(area)
        tr.scrollIntoView({ block: 'center', behavior: 'instant' })
      })
      await page.locator('#inner-area button').first().focus()

      // The focused option stays inside the scroll area
      const isInsideArea = () =>
        page.evaluate(() => {
          const area = document
            .getElementById('inner-area')
            .getBoundingClientRect()
          const rect = document.activeElement.getBoundingClientRect()
          return rect.top >= area.top - 1 && rect.bottom <= area.bottom + 1
        })
      for (let index = 1; index < 8; index++) {
        await page.keyboard.press(
          browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
        )
        await expect(
          page.getByRole('button', { name: `Option ${index}` })
        ).toBeFocused()
        await expect.poll(isInsideArea).toBe(true)
      }
    })
  })

  // A scroll by the header correction would stop the browser scrolling the element into view sideways, or the sticky column moving it clear of the column
  test('lets other scrolling finish before it keeps focus clear of the sticky header', async ({
    page,
    browserName,
  }) => {
    const rows = page.locator('tbody tr')
    const scrollView = page.locator('.dnb-table__scroll-view')
    const shiftTab =
      browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab'
    const addButtons = (column: number) =>
      rows.evaluateAll((trs: Array<HTMLTableRowElement>, column) => {
        trs.slice(0, 40).forEach((tr, index) => {
          // Only one button per row is called "Row", also after an earlier step
          tr.querySelectorAll('button').forEach((button) =>
            button.remove()
          )
          const day = document.createElement('button')
          day.type = 'button'
          day.textContent = `Day ${index}`
          tr.cells[0].replaceChildren(day)
          const button = document.createElement('button')
          button.type = 'button'
          button.textContent = `Row ${index}`
          tr.cells[column].replaceChildren(button)
        })
      }, column)
    // Puts row 19 inside the scroll view, underneath the stuck header, and moves focus from row 20 to the end of row 19.
    // The browser does not scroll it into view vertically, since it is inside the scroll view.
    const focusRowUnderneathHeader = async (left: number) => {
      await scrollView.evaluate((element: HTMLElement, left) => {
        element.scrollTo({ top: 1000, left, behavior: 'instant' })
        const button = element
          .querySelectorAll('tbody tr')[19]
          .querySelector('button')
        element.scrollTo({
          top:
            element.scrollTop +
            button.getBoundingClientRect().top -
            element.getBoundingClientRect().top -
            10,
          left,
          behavior: 'instant',
        })
      }, left)
      await expect(page.locator('thead tr')).toHaveAttribute(
        'data-is-sticky'
      )

      await page
        .getByRole('button', { name: 'Day 20', exact: true })
        .focus()
      await page.keyboard.press(shiftTab)
      await expect(
        page.getByRole('button', { name: 'Row 19', exact: true })
      ).toBeFocused()
    }
    // Waits until nothing has scrolled for 20 frames, then measures the focused element
    const measureWhenSettled = () =>
      page.evaluate(
        () =>
          new Promise<Record<string, number>>((resolve) => {
            const view = document.querySelector<HTMLElement>(
              '.dnb-table__scroll-view'
            )
            let last = ''
            let quiet = 0
            const next = () => {
              const position = `${view.scrollTop},${view.scrollLeft}`
              quiet = position === last ? quiet + 1 : 0
              last = position
              if (quiet < 20) {
                requestAnimationFrame(next)
                return // stop here
              }
              const rect = document.activeElement.getBoundingClientRect()
              const box = view.getBoundingClientRect()
              const sticky = document.activeElement
                .closest('tr')
                .cells[0].getBoundingClientRect()
              resolve({
                underHeader:
                  document
                    .querySelector('thead tr')
                    .getBoundingClientRect().bottom - rect.top,
                pastRightEdge: rect.right - (box.left + view.clientWidth),
                underColumn: sticky.right - rect.left,
              })
            }
            requestAnimationFrame(next)
          })
      )

    await page
      .getByRole('button', { name: 'Toggle internal scroll' })
      .click()
    await page.setViewportSize({ width: 601, height: 720 })
    await expect(page.locator('thead tr')).not.toHaveAttribute(
      'data-page-scroll'
    )

    await test.step('when the browser scrolls the element into view sideways', async () => {
      await addButtons(10)
      await focusRowUnderneathHeader(0)
      const result = await measureWhenSettled()
      expect(result.pastRightEdge).toBeLessThanOrEqual(0)
      expect(result.underHeader).toBeLessThanOrEqual(0)
    })

    await test.step('when the sticky column moves the element clear of it', async () => {
      await page.getByRole('button', { name: /Sticky column/ }).click()
      await expect(scrollView).toHaveAttribute(
        'data-table-sticky-column',
        'first'
      )
      await addButtons(1)
      // The element next to the sticky column is partly underneath it
      await focusRowUnderneathHeader(30)
      const result = await measureWhenSettled()
      expect(result.underColumn).toBeLessThanOrEqual(0)
      expect(result.underHeader).toBeLessThanOrEqual(0)
    })
  })

  test('updates the scroll range after layout changes and clears it when switching modes', async ({
    page,
  }) => {
    const header = page.locator('thead tr')
    await page.getByRole('button', { name: 'Toggle banner' }).click()
    await page.evaluate(() => window.scrollTo(0, 700))
    await expect
      .poll(() =>
        header.evaluate((element) => element.getBoundingClientRect().top)
      )
      .toBeCloseTo(56, 0)

    await page.evaluate(() => window.scrollTo(0, 0))
    await page
      .getByRole('button', { name: 'Toggle internal scroll' })
      .click()
    await page.setViewportSize({ width: 601, height: 720 })
    await expect(header).not.toHaveAttribute('data-page-scroll')
    await expect(header).not.toHaveAttribute('style', /--table-scroll-/)

    await page
      .getByRole('button', { name: 'Toggle internal scroll' })
      .click()
    await page.setViewportSize({ width: 600, height: 720 })
    await expect(header).toHaveAttribute('data-page-scroll')

    await page.getByRole('button', { name: 'Use CSS position' }).click()
    await expect(header).toHaveAttribute('data-sticky', 'css-position')
    await expect(header).not.toHaveAttribute('data-page-scroll')
    await expect(header).not.toHaveAttribute('style', /--table-scroll-/)

    await page.getByRole('button', { name: 'Toggle sticky' }).click()
    await expect(header).not.toHaveAttribute('data-sticky')
    await expect(header).not.toHaveAttribute('style', /--table-/)
  })

  // The outline of the header row must not add a column in the fixed table layout
  test('keeps the columns across the whole width of a fixed table with an outline', async ({
    page,
  }) => {
    const table = page.locator('.dnb-table')
    await table.evaluate((element) => {
      element.classList.add('dnb-table--outline', 'dnb-table--fixed')
      element.style.width = '70rem'
    })
    await expect(page.locator('thead tr')).toHaveAttribute('data-sticky')

    const lastHeaderCell = table.locator('thead th').last()
    await expect
      .poll(async () => {
        const tableBox = await table.boundingBox()
        const cellBox = await lastHeaderCell.boundingBox()
        return tableBox.x + tableBox.width - (cellBox.x + cellBox.width)
      })
      .toBeCloseTo(0, 0)
  })

  test.describe('on a high-density display', () => {
    test.use({ deviceScaleFactor: 2 })

    // Inset shadows on the cells drew lines between them in Firefox
    test('draws the outline of the header without lines between the cells', async ({
      page,
    }) => {
      const table = page.locator('.dnb-table')
      await table.evaluate((element) => {
        element.classList.add('dnb-table--outline')
      })

      // A pixel row below the top line and above the text, inside the rounded corners
      const headerBox = await table.locator('thead tr').boundingBox()
      const viewBox = await page
        .locator('.dnb-table__scroll-view')
        .boundingBox()
      const left = headerBox.x + 24
      const right =
        Math.min(
          headerBox.x + headerBox.width,
          viewBox.x + viewBox.width
        ) - 24
      const { data } = PNG.sync.read(
        await page.screenshot({
          clip: {
            x: left,
            y: headerBox.y + 8,
            width: right - left,
            height: 1,
          },
        })
      )

      const colors = new Set<string>()
      for (let i = 0; i < data.length; i += 4) {
        colors.add(data.subarray(i, i + 4).join())
      }
      expect([...colors]).toHaveLength(1)
    })
  })

  test('prints a scrolled header above the body rows', async ({
    page,
  }) => {
    const thead = page.locator('thead')
    const header = thead.locator('tr')

    // The transform moves the row, but not the thead box around it.
    const headerOffset = () =>
      thead.evaluate(
        (element) =>
          element.querySelector('tr').getBoundingClientRect().top -
          element.getBoundingClientRect().top
      )
    await page.emulateMedia({ media: 'print' })
    const printedOffset = await headerOffset()
    await page.emulateMedia({ media: 'screen' })

    await page.evaluate(() => window.scrollTo(0, 700))
    await expect(header).toHaveAttribute('data-is-sticky')
    await expect.poll(headerOffset).toBeGreaterThan(0)

    await page.emulateMedia({ media: 'print' })
    await expect(header).toHaveCSS('transform', 'none')
    expect(await headerOffset()).toBeCloseTo(printedOffset, 0)
  })
})
