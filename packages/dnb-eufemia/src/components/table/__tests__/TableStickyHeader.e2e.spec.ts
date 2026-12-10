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

    await test.step('without scrolling when a text input underneath the header is clicked', async () => {
      // The scroll padding of the portal lets the browser scroll by itself
      await page.evaluate(() => {
        document.documentElement.style.scrollPaddingTop = '0px'
      })

      const input = await rows.evaluateAll(
        (trs: Array<HTMLTableRowElement>) => {
          const bottom = document
            .querySelector('thead tr')
            .getBoundingClientRect().bottom
          const row = trs.find(
            (tr) => tr.getBoundingClientRect().bottom > bottom
          )
          const input = document.createElement('input')
          input.setAttribute('aria-label', 'Partly covered')
          row.cells[2].replaceChildren(input)

          // Only the lower half of the input is visible
          const { top, height } = input.getBoundingClientRect()
          window.scrollBy({
            top: top - (bottom - height / 2),
            behavior: 'instant',
          })
          const rect = input.getBoundingClientRect()
          return { x: rect.left + 10, y: rect.bottom - height / 4 }
        }
      )
      await page.mouse.click(input.x, input.y)
      await expect(page.getByLabel('Partly covered')).toBeFocused()
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            let frames = 40
            const next = () =>
              --frames > 0 ? requestAnimationFrame(next) : resolve(null)
            requestAnimationFrame(next)
          })
      )
      expect(await coveredHeight()).toBeGreaterThan(0)
    })

    await test.step('when a click elsewhere lets code move focus underneath the header', async () => {
      await rows.evaluateAll((trs: Array<HTMLTableRowElement>) => {
        const bottom = document
          .querySelector('thead tr')
          .getBoundingClientRect().bottom
        const index = trs.findIndex(
          (tr) => tr.getBoundingClientRect().bottom > bottom
        )
        const input = document.createElement('input')
        input.setAttribute('aria-label', 'Focused by code')
        trs[index].cells[3].replaceChildren(input)

        const button = document.createElement('button')
        button.type = 'button'
        button.textContent = 'Focus the input'
        button.addEventListener('click', () => input.focus())
        trs[index + 3].cells[3].replaceChildren(button)

        // Only the lower half of the input is visible
        ;(document.activeElement as HTMLElement).blur()
        const { top, height } = input.getBoundingClientRect()
        window.scrollBy({
          top: top - (bottom - height / 2),
          behavior: 'instant',
        })
      })

      await page.getByRole('button', { name: 'Focus the input' }).click()
      await expect(page.getByLabel('Focused by code')).toBeFocused()
      await expect.poll(coveredHeight).toBeLessThanOrEqual(0)
    })

    await test.step('when the header rests on the last row', async () => {
      await page.evaluate(() => {
        const table = document.querySelector('table')
        const cell =
          table.tBodies[0].rows[table.tBodies[0].rows.length - 1].cells[1]
        cell.tabIndex = 0
        cell.setAttribute('aria-label', 'Last row')

        const after = document.createElement('button')
        after.type = 'button'
        after.textContent = 'After the table'
        table.closest('.dnb-scroll-view').after(after)

        // The header can not move any further, and rests partly under the page header
        const headerHeight = document
          .querySelector('thead tr')
          .getBoundingClientRect().height
        window.scrollBy({
          top:
            table.getBoundingClientRect().bottom - (56 + headerHeight / 2),
          behavior: 'instant',
        })
      })
      await expect(header).toHaveAttribute('data-is-at-end')

      await page.getByRole('button', { name: 'After the table' }).focus()
      await page.keyboard.press(
        browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab'
      )
      await expect(page.getByLabel('Last row')).toBeFocused()
      await expect.poll(coveredHeight).toBeLessThanOrEqual(0)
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
