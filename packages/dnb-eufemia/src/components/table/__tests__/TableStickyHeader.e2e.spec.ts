import path from 'node:path'
import { compile } from 'sass'
import postcss from 'postcss'
import { PNG } from 'pngjs'
import { test, expect, type Page } from '@playwright/test'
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

  // In Firefox, a logo next to baseline aligned cells adds empty space below the rows
  test('follows page scrolling when the scroll view only overflows with empty space', async ({
    page,
  }) => {
    const header = page.locator('thead tr')

    await addLogoToLastRow(page, { size: '2rem' })
    await expect(header).toHaveAttribute('data-page-scroll')

    await expectWheelToScrollThePage(page)
  })

  // Classic scrollbars take up space, like on Windows. A horizontal scrollbar must not hide the empty space.
  test('follows page scrolling with classic scrollbars when the scroll view only overflows with empty space', async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName !== 'webkit',
      'Firefox and Chromium hide scrollbars in headless mode'
    )

    const header = page.locator('thead tr')
    const scrollView = page.locator('.dnb-table__scroll-view')

    await page.evaluate(() => {
      window.addEventListener('error', (event) => {
        document.body.dataset.error = event.message
      })
    })
    await page.addStyleTag({
      content: `
        ::-webkit-scrollbar { width: 15px; height: 15px; }
        ::-webkit-scrollbar-thumb { background: gray; }
      `,
    })
    await scrollView.evaluate((element: HTMLElement) => {
      // "scrollbar-color" would replace the styled scrollbars
      element.style.scrollbarColor = 'auto'

      // The scrollbars are only styled when they are rendered again
      element.style.display = 'none'
      element.getBoundingClientRect()
      element.style.removeProperty('display')
    })

    await addEmptySpaceBelowLastRow(page)
    await addLogoToLastRow(page, { size: '2rem' })

    // The empty space is smaller than the horizontal scrollbar
    const { scrollbar, overflow } = await scrollView.evaluate(
      (element: HTMLElement) => ({
        scrollbar: element.offsetHeight - element.clientHeight,
        overflow: element.scrollHeight - element.clientHeight,
      })
    )
    expect(overflow).toBeGreaterThan(1)
    expect(overflow).toBeLessThan(scrollbar)

    await expect(header).toHaveAttribute('data-page-scroll')
    await expect
      .poll(() =>
        scrollView.evaluate(
          (element: HTMLElement) =>
            element.offsetWidth - element.clientWidth
        )
      )
      .toBe(0)

    await expectWheelToScrollThePage(page)
    await expect(page.locator('body')).not.toHaveAttribute('data-error')
  })

  // A menu that is not rendered in a portal can open in the last row, without resizing the table
  test('keeps an inline menu in the last row reachable when the scroll view overflows with empty space', async ({
    page,
  }) => {
    const header = page.locator('thead tr')
    const scrollView = page.locator('.dnb-table__scroll-view')

    await addEmptySpaceBelowLastRow(page)
    await addLogoToLastRow(page, { size: '2rem' })
    await expect(header).toHaveAttribute('data-page-scroll')

    await page
      .locator('tbody tr')
      .last()
      .evaluate((tr: HTMLTableRowElement) => {
        tr.cells[1].insertAdjacentHTML(
          'beforeend',
          '<span style="position: relative"><span id="inline-menu" style="position: absolute; top: 1.5rem; left: 0; width: 10rem; height: 8rem">Menu</span></span>'
        )
      })
    await expect(header).not.toHaveAttribute('data-page-scroll')

    // The mouse wheel scrolls to the end of the menu. WebKit leaves part of an absolutely positioned box out of the overflow, also without a sticky header.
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
    await expect
      .poll(async () => {
        await page.mouse.wheel(0, 100)
        return scrollView.evaluate(
          (element) =>
            element.scrollHeight - element.clientHeight - element.scrollTop
        )
      })
      .toBeLessThanOrEqual(1)
    expect(
      await scrollView.evaluate((element) => element.scrollTop)
    ).toBeGreaterThan(20)

    // When the menu closes, the page scrolls again
    await page.locator('#inline-menu').evaluate((menu) => menu.remove())
    await expect(header).toHaveAttribute('data-page-scroll')
  })

  // In Firefox, the text next to a logo can extend below the table, e.g. in cells without spacing
  test('keeps the text of the last row readable when it extends below the table', async ({
    page,
  }) => {
    const scrollView = page.locator('.dnb-table__scroll-view')

    await addLogoToLastRow(page, { size: '3rem', noSpacing: true })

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

async function addLogoToLastRow(
  page: Page,
  { size, noSpacing = false }: { size: string; noSpacing?: boolean }
) {
  await page
    .locator('tbody tr')
    .last()
    .evaluate(
      (tr: HTMLTableRowElement, { size, noSpacing }) => {
        const logo = document.createElement('span')
        logo.style.cssText = `width: ${size}; height: ${size}; flex-shrink: 0`
        const name = document.createElement('span')
        name.style.cssText =
          'display: flex; align-items: center; white-space: nowrap'
        name.append(logo, 'DNB Bank ASA')
        tr.cells[0].replaceChildren(name)
        tr.cells[1].innerHTML = '326,10<br><span id="last-line">NOK</span>'
        if (noSpacing) {
          tr.cells[0].classList.add('dnb-table__td--no-spacing')
          tr.cells[1].classList.add('dnb-table__td--no-spacing')
        }
      },
      { size, noSpacing }
    )

  // The table resizes, and the scroll view is measured in the frame after
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        )
      )
  )
}

// No element covers the empty space, like the space Firefox adds next to a logo
async function addEmptySpaceBelowLastRow(page: Page) {
  await page.addStyleTag({
    content: `
      .empty-space-cell { position: relative; }
      .empty-space::after {
        content: '';
        position: absolute;
        bottom: -1rem;
        width: 1px;
        height: 1px;
      }
    `,
  })
  await page
    .locator('tbody tr')
    .last()
    .evaluate((tr: HTMLTableRowElement) => {
      const space = document.createElement('span')
      space.className = 'empty-space'
      tr.cells[2].classList.add('empty-space-cell')
      tr.cells[2].append(space)
    })
}

async function expectWheelToScrollThePage(page: Page) {
  // hover() would scroll the scroll view itself, so the mouse is moved directly
  const box = await page.locator('tbody tr').nth(2).boundingBox()
  await page.mouse.move(box.x + 20, box.y + 10)
  await page.mouse.wheel(0, 400)

  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(200)
  await expect(page.locator('.dnb-table__scroll-view')).toHaveJSProperty(
    'scrollTop',
    0
  )
  await expect
    .poll(() =>
      page
        .locator('thead tr')
        .evaluate((element) => element.getBoundingClientRect().top)
    )
    .toBeCloseTo(56, 0)
}
