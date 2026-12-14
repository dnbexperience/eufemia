import { test, expect, type Page } from '@playwright/test'
import { compileString } from 'sass'
import path from 'node:path'

const css = compileString(
  `@use 'style/dnb-ui-core.scss';
   @use 'style/themes/ui/ui-theme-basis.scss';
   @use 'components/icon/style/dnb-icon.scss';
   @use 'components/anchor/style/dnb-anchor.scss';
   @use 'fragments/text-counter/style/dnb-text-counter.scss';
   @use 'components/country-flag/style/dnb-country-flag.scss';`,
  { loadPaths: [path.resolve(__dirname, '../../..')], quietDeps: true }
).css

const standardsDoctype = '<!DOCTYPE html>'

// Legacy doctypes like this one make browsers render in Limited Quirks mode
const limitedQuirksDoctype =
  '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">'

const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path d="M2 2h12v12H2z"/></svg>'

function icon(size: string, className = '') {
  return `<span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--${size}${className}">${svg}</span>`
}

function textCounter({ exceeded = false, width = 'auto' } = {}) {
  return `<div style="width: ${width}">
    <p class="dnb-p dnb-t__size--small dnb-t__line-height--small dnb-text-counter${exceeded ? ' dnb-text-counter--exceeded' : ''}">
      ${icon('default')}<span class="dnb-text-counter__message">22 characters over the limit of 10.</span>
    </p>
  </div>`
}

const fixtures = `
  ${['small', 'default', 'medium', 'large', 'x-large', 'xx-large']
    .map(
      (size) =>
        `<p class="dnb-p" data-case="icon-${size}">${icon(size)}<span>Text</span></p>`
    )
    .join('')}
  <p class="dnb-p" data-case="icon-skeleton">${icon('default', ' dnb-skeleton')}<span>Text</span></p>
  <p class="dnb-p" data-case="icon-custom-size"><span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--custom-size"><svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 16 16"><path d="M2 2h12v12H2z"/></svg></span><span>Text</span></p>
  <p class="dnb-p" data-case="icon-text-indent" style="text-indent: 2rem">${icon('default')}<span>Text</span></p>
  <div data-case="text-counter">${textCounter()}</div>
  <div data-case="text-counter-exceeded">${textCounter({ exceeded: true })}</div>
  <div data-case="text-counter-exceeded-wrapped">${textCounter({ exceeded: true, width: '10rem' })}</div>
`

async function render(page: Page, doctype: string) {
  await page.setContent(`${doctype}
    <html lang="en">
      <head><style>${css}</style></head>
      <body>
        <div id="quirks-probe"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" style="height: 10px" /></div>
        <div class="dnb-core-style" style="width: 40rem">${fixtures}</div>
      </body>
    </html>`)
}

async function geometry(page: Page) {
  return page.evaluate(() => {
    return Object.fromEntries(
      Array.from(document.querySelectorAll('[data-case]')).map(
        (element) => {
          const paragraph = element.matches('p')
            ? element
            : element.querySelector('p')
          const box = paragraph.getBoundingClientRect()
          const icon = paragraph
            .querySelector('.dnb-icon')
            .getBoundingClientRect()

          return [
            element.getAttribute('data-case'),
            {
              paragraphHeight: box.height,
              iconTop: icon.top - box.top,
            },
          ]
        }
      )
    )
  })
}

async function probeHeight(page: Page) {
  return page
    .locator('#quirks-probe')
    .evaluate((element) => element.getBoundingClientRect().height)
}

test('aligns icons in paragraphs the same way in Limited Quirks mode as in standards mode', async ({
  page,
}) => {
  const standards =
    await test.step('render in standards mode', async () => {
      await render(page, standardsDoctype)
      expect(await probeHeight(page)).toBeGreaterThan(10)
      return geometry(page)
    })

  const limitedQuirks =
    await test.step('render in Limited Quirks mode', async () => {
      await render(page, limitedQuirksDoctype)

      // An image alone in a line box only lacks the descender gap in Limited Quirks mode
      expect(await probeHeight(page)).toBe(10)
      return geometry(page)
    })

  expect(limitedQuirks).toEqual(standards)
})

test('keeps icons in paragraphs the same in Quirks mode as in standards mode', async ({
  page,
}) => {
  await render(page, standardsDoctype)
  const standards = await geometry(page)

  // Without a doctype, browsers render in Quirks mode
  await render(page, '')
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

test('keeps an icon on the first line of a paragraph with text-indent', async ({
  page,
}) => {
  await render(page, standardsDoctype)
  const { 'icon-default': plain, 'icon-text-indent': indented } =
    await geometry(page)

  expect(indented).toEqual(plain)
})

test('leaves icons in skeleton text without the alignment character', async ({
  page,
}) => {
  await page.setContent(`<!DOCTYPE html>
    <style>${css}</style>
    <p class="dnb-p">${icon('default', ' dnb-skeleton')}Text</p>
    <p class="dnb-p dnb-skeleton dnb-skeleton--font">${icon('default')}Text</p>
    <div class="dnb-skeleton dnb-skeleton--font"><p class="dnb-p">${icon('default')}Text</p></div>`)

  // Chromium paints the character as a block with the skeleton font
  const contents = await page
    .locator('.dnb-icon')
    .evaluateAll((icons) =>
      icons.map((element) => getComputedStyle(element, '::before').content)
    )

  expect(contents).toEqual(['"\u2060" / ""', 'none', 'none'])
})

test('keeps the SVG or image inside icons in paragraphs when an app reset makes them blocks', async ({
  page,
}) => {
  // Like Tailwind preflight and other popular CSS resets
  const appReset = 'svg, img { display: block; vertical-align: middle; }'
  const image =
    'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')

  const paragraphs = `
    <p class="dnb-p">${icon('default')}Text</p>
    <p class="dnb-p">${icon('medium')}Text</p>
    <p class="dnb-p"><span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--default"><img src="${image}" alt="" /></span>Text</p>`

  const offsets = async (styles: string) => {
    await page.setContent(`<!DOCTYPE html>${styles}${paragraphs}`)

    return page
      .locator('p > .dnb-icon')
      .evaluateAll((icons) =>
        icons.map(
          (element) =>
            element.firstElementChild.getBoundingClientRect().top -
            element.getBoundingClientRect().top
        )
      )
  }

  expect(
    await offsets(`<style>${appReset}</style><style>${css}</style>`)
  ).toEqual([0, 0, 0])

  // When Eufemia is in a cascade layer, the vertical-align of the
  // unlayered reset applies, but the SVG stays within the icon
  for (const offset of await offsets(
    `<style>@layer eufemia { ${css} }</style><style>${appReset}</style>`
  )) {
    expect(Math.abs(offset)).toBeLessThan(2)
  }
})

test('keeps icons in links in paragraphs as they are', async ({
  page,
}) => {
  const linkIconOffsets = async (doctype: string, extraCss = '') => {
    await page.setContent(`${doctype}
      <html><head><style>${css}${extraCss}</style></head>
      <body><a class="dnb-a dnb-anchor" href="#"><p class="dnb-p">${icon('default')}Read more</p></a></body></html>`)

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
  for (const doctype of [standardsDoctype, '']) {
    expect(await linkIconOffsets(doctype)).toEqual(
      await linkIconOffsets(
        doctype,
        'p > .dnb-icon::before { content: none !important }'
      )
    )
  }
})

test('keeps the icon separator of skeleton links hidden', async ({
  page,
}) => {
  await page.setContent(`<!DOCTYPE html>
    <style>${css}</style>
    <a class="dnb-a dnb-anchor dnb-anchor--icon-right" href="#">Link ${icon('default', ' dnb-skeleton')}</a>
    <p class="dnb-p">${icon('default', ' dnb-skeleton')}Text</p>`)

  // Chromium would paint the separator character with the skeleton font
  const contents = await page
    .locator('.dnb-icon')
    .evaluateAll((icons) =>
      icons.map((element) => getComputedStyle(element, '::before').content)
    )

  expect(contents).toEqual(['none', '"\u2060" / ""'])
})

test('keeps country flag icons in paragraphs as they are', async ({
  page,
}) => {
  const flag = (size: string) =>
    `<span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--inherit-color dnb-icon--${size}"><span class="dnb-space dnb-country-flag dnb-country-flag__size--auto"><span class="dnb-sr-only">Norge</span><span class="dnb-country-flag__flag fis fi-no"></span></span></span>`

  const flagOffsets = async (extraCss = '') => {
    await page.setContent(`${standardsDoctype}
      <style>${css}${extraCss}</style>
      <p class="dnb-p">${flag('default')} Norway</p>
      <p class="dnb-p dnb-t__size--large dnb-t__line-height--large">${flag('medium')} Norway</p>`)

    return page.locator('p').evaluateAll((paragraphs) =>
      paragraphs.map((paragraph) => {
        const box = paragraph.getBoundingClientRect()
        return [
          paragraph
            .querySelector('.dnb-country-flag')
            .getBoundingClientRect().top - box.top,
          box.height,
        ]
      })
    )
  }

  // The flag icon is a flex container, where the alignment helper would become a flex item
  expect(await flagOffsets()).toEqual(
    await flagOffsets('p > .dnb-icon::before { content: none !important }')
  )
})

test('keeps the accessible name of links with an icon in a paragraph', async ({
  page,
}) => {
  await page.setContent(`${standardsDoctype}
    <style>${css}</style>
    <a href="#"><p class="dnb-p"><span class="dnb-icon dnb-icon--default">${svg}</span>Link</p></a>`)

  await expect(
    page.getByRole('link', { name: 'Link', exact: true })
  ).toHaveCount(1)
})
