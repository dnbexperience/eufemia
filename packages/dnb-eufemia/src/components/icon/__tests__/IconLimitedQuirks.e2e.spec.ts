import { test, expect, type Page } from '@playwright/test'
import { compileString } from 'sass'
import path from 'node:path'

const css = compileString(
  `@use 'style/dnb-ui-core.scss';
   @use 'style/themes/ui/ui-theme-basis.scss';
   @use 'components/icon/style/dnb-icon.scss';
   @use 'fragments/text-counter/style/dnb-text-counter.scss';`,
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
