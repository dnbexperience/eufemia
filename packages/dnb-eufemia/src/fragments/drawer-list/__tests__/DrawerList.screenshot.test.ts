import { it, describe } from 'vitest'
import {
  makeScreenshot,
  setupPageScreenshot,
} from '../../../core/vitest-screenshots/setupVitestScreenshots'

describe.each(['ui', 'sbanken', 'coconut'])(
  `DrawerList for %s`,
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/fragments/drawer-list/',
    })

    it('have to match the default drawer-list', async () => {
      await makeScreenshot({
        style: {
          width: '14rem',
        },
        selector:
          '[data-visual-test="drawer-list"] .dnb-drawer-list__list',
      })
    })

    it('have to match the disabled option', async () => {
      await makeScreenshot({
        style: {
          width: '14rem',
          'padding-top': '3rem',
        },
        selector: '[data-visual-test="drawer-list-disabled"]',
      })
    })

    it('have to separate right-aligned content from the checkmark', async () => {
      await makeScreenshot({
        style: {
          width: '14rem',
          'padding-top': '3rem',
        },
        selector: '[data-visual-test="drawer-list-right-aligned-content"]',
      })
    })

    it('have to match the inline style example', async () => {
      await makeScreenshot({
        style: {
          width: '14rem',
          'padding-top': '3rem',
        },
        selector: '[data-visual-test="drawer-list-inline-style"]',
      })
    })

    it('have to match the groups example', async () => {
      await makeScreenshot({
        style: {
          width: '14rem',
          'padding-top': '3rem',
        },
        selector: '[data-visual-test="drawer-list-groups"]',
      })
    })

    it('have to match the no divider example', async () => {
      await makeScreenshot({
        style: {
          width: '14rem',
          'padding-top': '3rem',
        },
        selector: '[data-visual-test="drawer-list-no-divider"]',
      })
    })

    it('have to separate the suffix value from the option content', async () => {
      await makeScreenshot({
        style: {
          width: '24rem',
          'padding-top': '3rem',
        },
        selector: '[data-visual-test="drawer-list-suffix-value"]',
      })
    })
  }
)
