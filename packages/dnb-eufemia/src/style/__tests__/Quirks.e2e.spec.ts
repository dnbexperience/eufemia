import { test, expect, type Page } from '@playwright/test'
import { compileString } from 'sass'
import path from 'node:path'

const compile = (source: string) =>
  compileString(source, {
    loadPaths: [path.resolve(__dirname, '../..')],
    quietDeps: true,
    logger: { warn() {}, debug() {} },
  }).css

let baseCss: string
let quirksCss: string

test.beforeAll(() => {
  baseCss = compile(`
    @use 'style/dnb-ui-core.scss';
    @use 'style/dnb-ui-components.scss';
    @use 'style/themes/ui/ui-theme-basis.scss';
    @use 'style/themes/ui/ui-theme-components.scss';
  `)
  quirksCss = compile(`@use 'style/dnb-ui-quirks.scss';`)
})

const doctypes = {
  standards: '<!DOCTYPE html>',

  // Legacy doctypes like this one make browsers render in Limited Quirks mode
  limitedQuirks:
    '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">',
}

const svg = (size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 16 16"><path d="M2 2h12v12H2z"/></svg>`

const icon = (size: string) =>
  `<span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--${size}">${svg(16)}</span>`

const alignment =
  '<span class="dnb-alignment-helper--pseudo-element-only dnb-button__alignment" aria-hidden="true"></span>'

const textCounter = (width = 'auto') => `
  <div style="width: ${width}">
    <p class="dnb-p dnb-t__size--small dnb-t__line-height--small dnb-text-counter dnb-text-counter--exceeded">
      ${icon('default')}<span class="dnb-text-counter__message">22 characters over the limit of 10.</span>
    </p>
  </div>`

const fixtures = `
  ${['small', 'default', 'medium', 'large', 'x-large', 'xx-large']
    .map(
      (size) =>
        `<p class="dnb-p" data-case="icon-${size}">${icon(size)}<span>Text</span></p>`
    )
    .join('')}

  <div data-case="text-counter">${textCounter()}</div>
  <div data-case="text-counter-wrapped">${textCounter('10rem')}</div>

  <p class="dnb-p" data-case="button-in-text">
    Text
    <button class="dnb-button dnb-button--primary dnb-button--has-text">
      ${alignment}<span class="dnb-button__text">Button</span>
    </button>
    text
  </p>

  <div data-case="icon-button">
    <button class="dnb-button dnb-button--secondary dnb-button--icon-only dnb-button--size-medium" aria-label="Icon button">
      ${alignment}<span class="dnb-icon dnb-icon--medium">${svg(24)}</span>
    </button>
  </div>


  <div data-case="table-sort-button">
    <table class="dnb-table">
      <thead>
        <tr>
          <th class="dnb-table__th dnb-table--sortable">
            <button class="dnb-button dnb-button--tertiary dnb-button--icon-position-right dnb-button--has-text dnb-table__sort-button">
              ${alignment}<span class="dnb-button__text">Sortable</span><span class="dnb-icon dnb-icon--default dnb-button__icon">${svg(16)}</span>
            </button>
          </th>
          <th class="dnb-table__th">Plain</th>
        </tr>
      </thead>
    </table>
  </div>

  <!-- The arrow inside the links stays up to 1.5px higher -->
  <div data-case="pagination" data-measure=":scope > div > a">
    <div class="dnb-pagination__bar__inner">
      <a class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--prev" href="#prev" aria-label="Previous">${icon('default')}</a>
      <a class="dnb-a dnb-anchor dnb-pagination__button" href="#1">1</a>
      <a class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--next" href="#next" aria-label="Next">${icon('default')}</a>
    </div>
  </div>

  <form data-case="form"><p class="dnb-p">Form</p></form>
`

async function render(page: Page, doctype: string, css: string) {
  await page.setContent(`${doctype}
    <html lang="en">
      <head><style>${css}</style></head>
      <body>
        <div id="mode-probe"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" style="height: 10px" alt="" /></div>
        <div class="dnb-core-style" style="width: 40rem">${fixtures}</div>
      </body>
    </html>`)
}

async function geometry(page: Page) {
  return page.evaluate(() => {
    const round = (value: number) => Math.round(value * 100) / 100

    return Object.fromEntries(
      Array.from(document.querySelectorAll('[data-case]')).map((root) => {
        const rootBox = root.getBoundingClientRect()

        return [
          root.getAttribute('data-case'),
          {
            height: round(rootBox.height),
            children: Array.from(
              root.querySelectorAll(
                root.getAttribute('data-measure') || '*'
              )
            ).map((element) => {
              const box = element.getBoundingClientRect()
              return [
                round(box.top - rootBox.top),
                round(box.left - rootBox.left),
                round(box.height),
              ]
            }),
          },
        ]
      })
    )
  })
}

async function probeHeight(page: Page) {
  return page
    .locator('#mode-probe')
    .evaluate((element) => element.getBoundingClientRect().height)
}

test('aligns components in Limited Quirks mode the same way as in standards mode', async ({
  page,
}) => {
  const standards =
    await test.step('render in standards mode', async () => {
      await render(page, doctypes.standards, baseCss + quirksCss)
      expect(await probeHeight(page)).toBeGreaterThan(10)
      return geometry(page)
    })

  const limitedQuirks =
    await test.step('render in Limited Quirks mode', async () => {
      await render(page, doctypes.limitedQuirks, baseCss + quirksCss)

      // An image alone in a line box only lacks the descender gap in Limited Quirks mode
      expect(await probeHeight(page)).toBe(10)
      return geometry(page)
    })

  expect(limitedQuirks).toEqual(standards)
})

test('has no effect in standards mode', async ({ page }) => {
  await render(page, doctypes.standards, baseCss)
  const withoutQuirks = await geometry(page)

  await render(page, doctypes.standards, baseCss + quirksCss)
  const withQuirks = await geometry(page)

  expect(withQuirks).toEqual(withoutQuirks)
})

test('removes the bottom margin of forms in Quirks mode', async ({
  page,
}) => {
  // Without a doctype, browsers render in Quirks mode
  await render(page, '', baseCss + quirksCss)

  expect(await page.evaluate(() => document.compatMode)).toBe('BackCompat')
  await expect(page.locator('[data-case="form"]')).toHaveCSS(
    'margin-bottom',
    '0px'
  )
})
