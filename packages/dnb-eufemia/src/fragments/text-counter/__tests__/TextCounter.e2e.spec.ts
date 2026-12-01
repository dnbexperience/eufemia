import path from 'node:path'
import * as sass from 'sass'
import { expect, test, type Locator } from '@playwright/test'

// The theme basis comes last, like in an app, because it resets the
// padding of paragraphs
const css = [
  '../style/dnb-text-counter.scss',
  '../../../components/icon/style/dnb-icon.scss',
  '../../../style/themes/ui/ui-theme-basis.scss',
]
  .map((file) => sass.compile(path.resolve(__dirname, file)).css)
  .join('\n')

const counter = (style: string, exceeded = true) => `
  <div style="${style}">
    <p class="dnb-p dnb-text-counter${
      exceeded ? ' dnb-text-counter--exceeded' : ''
    } dnb-t__size--small dnb-t__line-height--small">
      <span role="presentation" aria-hidden="true" class="dnb-icon dnb-icon--inherit-color dnb-icon--default"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 1 L15 15 L1 15 Z" fill="currentColor"/></svg></span><span class="dnb-text-counter__message">${
        exceeded
          ? 'A message that is far over the limit of characters'
          : '3 of 100 characters left'
      }</span>
    </p>
  </div>
`

// The left and right edges of each line of the message, relative to the
// counter
const getLines = (paragraph: Locator) =>
  paragraph.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(
      element.querySelector('.dnb-text-counter__message')
    )

    const lines: Array<{ top: number; left: number; right: number }> = []
    for (const rect of range.getClientRects()) {
      const line = lines.find((item) => Math.abs(item.top - rect.top) < 3)
      if (line) {
        line.left = Math.min(line.left, rect.left)
        line.right = Math.max(line.right, rect.right)
      } else {
        lines.push({ top: rect.top, left: rect.left, right: rect.right })
      }
    }

    return lines.map((line) => ({
      left: Math.round(line.left - box.left),
      right: Math.round(box.right - line.right),
    }))
  })

test.beforeEach(async ({ page }) => {
  await page.setContent(`
    <style>${css}</style>
    ${counter('width: 10rem')}
    ${counter('width: 10rem; text-align: right')}
    ${counter('width: 30rem; text-align: right')}
    ${counter('width: 30rem; text-align: right', false)}
  `)
})

test('starts each wrapped line of an exceeded message under the text', async ({
  page,
}) => {
  const lines = await getLines(page.locator('.dnb-text-counter').nth(0))

  expect(lines.length).toBeGreaterThan(1)
  expect(lines[0].left).toBeGreaterThan(0)
  for (const line of lines) {
    expect(line.left).toBe(lines[0].left)
  }
})

test('keeps the text alignment of the paragraph', async ({ page }) => {
  for (const index of [1, 2, 3]) {
    const lines = await getLines(
      page.locator('.dnb-text-counter').nth(index)
    )

    for (const line of lines) {
      // A sub-pixel gap can round to -0, so compare the distance
      expect(Math.abs(line.right)).toBeLessThan(1)
    }
  }
})
