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

const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path d="M2 2h12v12H2z"/></svg>'

const icon = (size: string) =>
  `<span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--${size}">${svg}</span>`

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

  <p class="dnb-p" data-case="icon-custom-size"><span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--custom-size"><svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 16 16"><path d="M2 2h12v12H2z"/></svg></span><span>Text</span></p>
  <p class="dnb-p" data-case="icon-country-flag"><span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--inherit-color dnb-icon--default"><span class="dnb-space dnb-country-flag dnb-country-flag__size--auto"><span class="dnb-sr-only">Norge</span><span class="dnb-country-flag__flag fis fi-no"></span></span></span> Norway</p>
  <p class="dnb-p" data-case="icon-image"><span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--default"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" alt="" /></span><span>Text</span></p>
  <p class="dnb-p" data-case="icon-text-indent" style="text-indent: 2rem">${icon('default')}<span>Text</span></p>

  <div data-case="text-counter">${textCounter()}</div>
  <div data-case="text-counter-wrapped">${textCounter('10rem')}</div>

  <!-- The arrow inside the links stays up to 1.5px higher -->
  <div data-case="pagination" data-measure=":scope > div > a">
    <div class="dnb-pagination__bar__inner">
      <a class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--prev" href="#prev" aria-label="Previous">${icon('default')}</a>
      <a class="dnb-a dnb-anchor dnb-pagination__button" href="#1">1</a>
      <a class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--next" href="#next" aria-label="Next">${icon('default')}</a>
    </div>
  </div>

  <div class="dnb-pagination__bar__inner" data-case="pagination-text" data-measure="a">
    <a class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--prev" href="#prev"> Previous page</a>
    <a class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--next" href="#next"> Continue ${icon('default')} </a>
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

test('keeps icons in paragraphs the same in Quirks mode as in standards mode', async ({
  page,
}) => {
  await render(page, doctypes.standards, baseCss + quirksCss)
  const standards = await geometry(page)

  // Without a doctype, browsers render in Quirks mode
  await render(page, '', baseCss + quirksCss)
  expect(await page.evaluate(() => document.compatMode)).toBe('BackCompat')
  const quirks = await geometry(page)

  for (const name of [
    'icon-default',
    'icon-custom-size',
    'icon-text-indent',
  ]) {
    expect(quirks[name]).toEqual(standards[name])
  }
})

test('keeps the form margins of the app', async ({ page }) => {
  const appCss = 'form { margin-bottom: 2rem }'

  for (const doctype of [doctypes.standards, '']) {
    // The app styles load before Eufemia
    await render(page, doctype, appCss + baseCss + quirksCss)
    await expect(page.locator('[data-case="form"]')).toHaveCSS(
      'margin-bottom',
      '32px'
    )
  }
})

test('leaves skeleton text without the alignment character', async ({
  page,
}) => {
  await page.setContent(`${doctypes.standards}
    <style>${baseCss + quirksCss}</style>
    <p class="dnb-p">${icon('default')}Text</p>
    <p class="dnb-p dnb-skeleton dnb-skeleton--font">${icon('default')}Text</p>
    <div class="dnb-pagination__bar__inner">
      <a class="dnb-a dnb-anchor dnb-pagination__button dnb-pagination__button--prev dnb-skeleton dnb-skeleton--font" href="#prev" aria-label="Previous">${icon('default')}</a>
    </div>`)

  // Chromium paints the character as a block with the skeleton font
  const contents = await page
    .locator('p > .dnb-icon, .dnb-pagination__button--prev .dnb-icon')
    .evaluateAll((elements) =>
      elements.map(
        (element) => getComputedStyle(element, '::before').content
      )
    )

  expect(contents).toEqual(['"\u2060" / ""', 'none', 'none'])
})

test('keeps icons the same when an app reset makes SVGs and images blocks', async ({
  page,
}) => {
  // Like Tailwind preflight and other popular CSS resets
  const appReset = 'svg, img { display: block; vertical-align: middle; }'

  for (const doctype of [doctypes.standards, doctypes.limitedQuirks]) {
    await render(page, doctype, baseCss + quirksCss)
    const withoutReset = await geometry(page)

    await render(page, doctype, appReset + baseCss + quirksCss)
    expect(await geometry(page)).toEqual(withoutReset)
  }
})

test('keeps icons on the text line when Eufemia is in a cascade layer and an app reset makes SVGs blocks', async ({
  page,
}) => {
  const layered = `@layer eufemia { ${baseCss + quirksCss} }`

  await render(page, doctypes.limitedQuirks, layered)
  const { pagination } = await geometry(page)

  // Unlayered app styles win over layered ones
  await render(
    page,
    doctypes.limitedQuirks,
    `${layered} svg, img { display: block; vertical-align: middle; }`
  )

  const paragraphs = await page.evaluate(() => {
    const center = (element: Element) => {
      const box = element.getBoundingClientRect()
      return box.top + box.height / 2
    }

    return Array.from(
      document.querySelectorAll('p:has(> .dnb-icon > :is(svg, img))')
    ).map(
      (paragraph) =>
        center(paragraph.querySelector('.dnb-icon > *')) -
        center(paragraph.querySelector(':scope > span:not(.dnb-icon)'))
    )
  })

  // The vertical-align of the reset applies, but the SVGs don't drop below the line
  for (const offset of paragraphs) {
    expect(Math.abs(offset)).toBeLessThan(10)
  }
  expect((await geometry(page)).pagination).toEqual(pagination)
})

test('keeps icons in links in paragraphs as they are', async ({
  page,
}) => {
  const linkIconOffsets = async (doctype: string, css: string) => {
    await page.setContent(`${doctype}
      <html><head><style>${css}</style></head>
      <body><div class="dnb-core-style"><a class="dnb-a dnb-anchor" href="#"><p class="dnb-p">${icon('default')}Read more</p></a></div></body></html>`)

    return page.locator('p').evaluate((paragraph) => {
      const box = paragraph.getBoundingClientRect()
      return [
        paragraph.querySelector('svg').getBoundingClientRect().top -
          box.top,
        box.height,
      ]
    })
  }

  // Icons in links are inline, where the full height of the alignment
  // helper would resolve against the viewport in Quirks mode
  for (const doctype of [doctypes.standards, '']) {
    expect(await linkIconOffsets(doctype, baseCss + quirksCss)).toEqual(
      await linkIconOffsets(doctype, baseCss)
    )
  }
})

test('keeps the accessible name of links with an icon in a paragraph', async ({
  page,
}) => {
  await page.setContent(`${doctypes.limitedQuirks}
    <style>${baseCss + quirksCss}</style>
    <a href="#"><p class="dnb-p"><span class="dnb-icon dnb-icon--default">${svg}</span>Link</p></a>`)

  await expect(
    page.getByRole('link', { name: 'Link', exact: true })
  ).toHaveCount(1)
})

test('keeps the size of Pagination step links when the page uses ISO-8859-1', async ({
  page,
}) => {
  // Bundlers like Vite write the escaped alignment character as is
  const bundledQuirksCss = quirksCss.replaceAll('\\2060', '\u2060')

  const measure = async (charset: string, css: string) => {
    await page.route(`http://eufemia.test/${charset}`, (route) =>
      route.fulfill({
        contentType: `text/html; charset=${charset}`,
        body: Buffer.from(`${doctypes.limitedQuirks}
          <meta charset="${charset}" />
          <style>${baseCss + css}</style>
          <div class="dnb-core-style">${fixtures}</div>`),
      })
    )
    await page.goto(`http://eufemia.test/${charset}`)

    const stepLinks = page.getByRole('link', { name: /^(Previous|Next)$/ })
    await expect(stepLinks).toHaveCount(2)

    const sizes = await stepLinks.evaluateAll((elements) =>
      elements.map((element) => {
        const { width, height } = element.getBoundingClientRect()
        return { width, height }
      })
    )

    // A click on the left edge of the page link next to the arrow reaches that link
    const clickedLink = await page
      .locator('[data-case="pagination"] a[href="#1"]')
      .evaluate((element) => {
        const { left, top, height } = element.getBoundingClientRect()
        return document
          .elementFromPoint(left + 1, top + height / 2)
          ?.closest('a')
          ?.getAttribute('href')
      })

    // The bar has the same scrollable overflow as on a UTF-8 page
    const overflow = await page
      .locator('[data-case="pagination"]')
      .evaluate((element: HTMLElement) => {
        element.style.width = 'max-content'
        element.style.overflowX = 'auto'
        return element.scrollWidth - element.clientWidth
      })

    return { sizes, clickedLink, overflow }
  }

  // The alignment character is decoded as several characters
  for (const css of [quirksCss, bundledQuirksCss]) {
    const utf8 = await measure('UTF-8', css)
    expect(utf8.clickedLink).toBe('#1')
    expect(await measure('ISO-8859-1', css)).toEqual(utf8)
  }
})
