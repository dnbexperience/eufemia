import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { compileString } from 'sass'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import DateFormat from '../DateFormat'

let css: string

test.beforeAll(() => {
  css = compileString("@use '../style/dnb-date-format.scss';", {
    loadPaths: [__dirname],
  }).css
})

test('keeps animated dates within the text flow and retains copying and search', async ({
  page,
}) => {
  const font = readFileSync(
    __dirname + '/../../../../assets/fonts/dnb/DNB-Regular.woff2'
  ).toString('base64')
  const fixture = (animate: boolean, wrapped: boolean) =>
    renderToStaticMarkup(
      createElement(DateFormat, {
        animate,
        locale: 'nb-NO',
        value: '2026-12-31T22:59:58Z',
        dateStyle: wrapped ? 'full' : 'short',
        timeStyle: wrapped ? 'medium' : undefined,
      })
    )

  await page.setContent(`
    <style>
      ${css}
      @font-face { font-family: DNB; src: url(data:font/woff2;base64,${font}); }
      section { width: 160px; overflow: auto; word-break: break-word; font: 24px/1.5 DNB; }
      p { margin: 0; }
      .no-wrap { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      [hidden] { display: none; }
    </style>
    <section id="plain-short"><p>${fixture(false, false)}</p></section>
    <section id="animated-short"><p>${fixture(true, false)}</p></section>
    <section id="plain-wrapped"><p>Neste oppdatering: ${fixture(false, true)}</p></section>
    <section id="animated-wrapped">
      <p>Neste oppdatering: ${fixture(true, true)}</p>
      <a href="#details">Open details</a>
    </section>
  `)
  expect(
    await page.evaluate(
      async () => (await document.fonts.load('24px DNB')).length
    )
  ).toBe(1)

  await test.step('preserve wrapping without adding scroll overflow', async () => {
    for (const alignment of ['left', 'center', 'right']) {
      for (const size of ['short', 'wrapped']) {
        const plain = page.locator(`#plain-${size}`)
        const animated = page.locator(`#animated-${size}`)
        for (const section of [plain, animated]) {
          await section.evaluate((element, align) => {
            element.style.textAlign = align
          }, alignment)
        }
        const plainHeight = (await plain.locator('p').boundingBox()).height
        expect(plainHeight > 36).toBe(size === 'wrapped')
        expect(
          (await animated.locator('p').boundingBox()).height
        ).toBeCloseTo(plainHeight, 1)
        expect(
          await animated.evaluate((element) => [
            element.scrollWidth - element.clientWidth,
            element.scrollHeight - element.clientHeight,
          ]),
          `${size} date aligned ${alignment}`
        ).toEqual([0, 0])
      }
    }
  })

  await test.step('keep dates on one line in a truncated container', async () => {
    for (const id of ['plain-wrapped', 'animated-wrapped']) {
      const paragraph = page.locator(`#${id} p`)
      await paragraph.evaluate((element) =>
        element.classList.add('no-wrap')
      )
      expect((await paragraph.boundingBox()).height, id).toBeCloseTo(36, 1)
      expect(
        await paragraph.evaluate((element) => element.scrollWidth)
      ).toBeGreaterThan(160)
      await paragraph.evaluate((element) =>
        element.classList.remove('no-wrap')
      )
    }
  })

  await page.getByRole('link', { name: 'Open details' }).click()
  await expect(page).toHaveURL(/#details$/u)

  const date = page.locator('#animated-wrapped time')
  const value = await page.locator('#plain-wrapped time').textContent()
  await expect(date).toMatchAriaSnapshot(`- time: "${value}"`)
  expect(
    await date.evaluate((element) => {
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.selectAllChildren(element)
      return selection.toString()
    })
  ).toBe(value)

  await page
    .locator('#plain-wrapped')
    .evaluate((element) => element.setAttribute('hidden', ''))
  for (const keyword of ['desember 2026', '22:59:58']) {
    expect(
      await page.evaluate((text) => {
        window.getSelection().removeAllRanges()
        return (
          window as unknown as {
            find: (
              text: string,
              matchCase: boolean,
              backwards: boolean,
              wrap: boolean
            ) => boolean
          }
        ).find(text, false, false, true)
      }, keyword),
      keyword
    ).toBe(true)
  }
})
