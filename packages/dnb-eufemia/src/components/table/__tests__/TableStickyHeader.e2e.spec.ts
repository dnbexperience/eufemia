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

  // Firefox reports overflow below the rows when baseline aligned cells sit next to a logo in a flex container
  test('follows page scrolling when the scroll view reports overflow beyond its content', async ({
    page,
  }) => {
    const header = page.locator('thead tr')

    await page
      .locator('tbody tr')
      .last()
      .evaluate((tr: HTMLTableRowElement) => {
        const logo = document.createElement('span')
        logo.style.cssText = 'width: 2rem; height: 2rem; flex-shrink: 0'
        const name = document.createElement('span')
        name.style.cssText =
          'display: flex; align-items: center; white-space: nowrap'
        name.append(logo, 'DNB Bank ASA')
        tr.cells[0].replaceChildren(name)
        tr.cells[1].innerHTML = '326,10<br>NOK'
      })

    // The table resizes, so the scroll view is measured again
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        )
    )
    await expect(header).toHaveAttribute('data-page-scroll')

    // The mouse wheel scrolls the page, not the overflow
    await page.locator('tbody tr').nth(2).hover()
    await page.mouse.wheel(0, 200)
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0)
    await expect(page.locator('.dnb-table__scroll-view')).toHaveJSProperty(
      'scrollTop',
      0
    )

    await page.evaluate(() => window.scrollTo(0, 700))
    await expect
      .poll(() =>
        header.evaluate((element) => element.getBoundingClientRect().top)
      )
      .toBeCloseTo(56, 0)

    // A max-height makes the rows scroll inside the scroll view, without resizing the table
    await page.evaluate(() => window.scrollTo(0, 0))
    await page
      .getByRole('button', { name: 'Toggle internal scroll' })
      .click()
    await expect(header).not.toHaveAttribute('data-page-scroll')

    await page.locator('tbody tr').nth(2).hover()
    await page.mouse.wheel(0, 200)
    await expect
      .poll(() =>
        page
          .locator('.dnb-table__scroll-view')
          .evaluate((element) => element.scrollTop)
      )
      .toBeGreaterThan(0)
  })

  // In Firefox, the text next to a logo can extend below the table, e.g. in cells without spacing
  test('keeps the text of the last row readable when it extends below the table', async ({
    page,
  }) => {
    const scrollView = page.locator('.dnb-table__scroll-view')

    await page
      .locator('tbody tr')
      .last()
      .evaluate((tr: HTMLTableRowElement) => {
        const logo = document.createElement('span')
        logo.style.cssText = 'width: 3rem; height: 3rem; flex-shrink: 0'
        const name = document.createElement('span')
        name.style.cssText =
          'display: flex; align-items: center; white-space: nowrap'
        name.append(logo, 'DNB Bank ASA')
        tr.cells[0].replaceChildren(name)
        tr.cells[1].innerHTML = '326,10<br><span id="last-line">NOK</span>'
        tr.cells[0].classList.add('dnb-table__td--no-spacing')
        tr.cells[1].classList.add('dnb-table__td--no-spacing')
      })
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        )
    )

    // The mouse wheel scrolls the line into view, when it extends below the scroll view
    await page
      .locator('tbody tr')
      .last()
      .evaluate((tr) => {
        window.scrollTo({
          top: window.scrollY + tr.getBoundingClientRect().top - 300,
          behavior: 'instant',
        })
      })
    const box = await page.locator('tbody tr').last().boundingBox()
    await page.mouse.move(box.x + 20, box.y + 10)
    await page.mouse.wheel(0, 100)
    await expect
      .poll(() =>
        scrollView.evaluate((element) => {
          const line = document
            .getElementById('last-line')
            .getBoundingClientRect()
          const bottom =
            element.getBoundingClientRect().top +
            element.clientTop +
            element.clientHeight
          return line.bottom - bottom
        })
      )
      .toBeLessThanOrEqual(0.5)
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
