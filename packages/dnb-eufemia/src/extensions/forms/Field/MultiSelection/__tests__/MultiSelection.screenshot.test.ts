import { it, describe } from 'vitest'
import {
  makeScreenshot,
  setupPageScreenshot,
} from '../../../../../core/vitest-screenshots/setupVitestScreenshots'

describe('MultiSelection', () => {
  setupPageScreenshot({
    url: '/web/forms/base-fields/MultiSelection/',
  })

  it('should match trigger button', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="multi-selection-basic"]',
    })
  })

  it('should match variant inline', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="multi-selection-variant-inline"]',
    })
  })

  it('should match a scrollable inline item list', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="multi-selection-scrollable-inline"]',
    })
  })

  it('should match the first scrollable inline item on hover', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="multi-selection-scrollable-inline"]',
      screenshotSelector:
        '[data-visual-test="multi-selection-scrollable-inline"] ul li:first-child',
      simulate: 'hover',
      simulateSelector:
        '[data-visual-test="multi-selection-scrollable-inline"] ul li:first-child',
    })
  })

  it('should match the scrollable inline item list on focus', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="multi-selection-scrollable-inline"]',
      simulate: 'focus',
      simulateSelector:
        '[data-visual-test="multi-selection-scrollable-inline"] .dnb-forms-field-multi-selection__items',
    })
  })

  it('should match selected items before search', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="multi-selection-many-selected-items"]',
      pageViewport: { height: 1100 },
      executeBeforeSimulate: () => {
        document
          .querySelector(
            '[data-visual-test="multi-selection-many-selected-items"] .dnb-dropdown__trigger'
          )
          .scrollIntoView({ block: 'center', behavior: 'instant' })
      },
      simulate: 'click',
      simulateSelector:
        '[data-visual-test="multi-selection-many-selected-items"] .dnb-dropdown__trigger',
      screenshotSelector:
        '.dnb-forms-field-multi-selection__popover .dnb-popover__content',
    })
  })

  it('should match the confirm and cancel buttons below the option list', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="multi-selection-confirm-cancel"]',
      simulate: 'click',
      simulateSelector:
        '[data-visual-test="multi-selection-confirm-cancel"] .dnb-dropdown__trigger',
      screenshotSelector:
        '.dnb-forms-field-multi-selection__popover .dnb-popover__content',
    })
  })

  it('should match hover state of item', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="multi-selection-variant-inline"]',
      screenshotSelector:
        '[data-visual-test="multi-selection-variant-inline"] ul li:nth-of-type(2)',
      simulate: 'hover',
      simulateSelector:
        '[data-visual-test="multi-selection-variant-inline"] ul li:nth-of-type(2)',
    })
  })

  it('should match active state of item', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="multi-selection-variant-inline"]',
      screenshotSelector:
        '[data-visual-test="multi-selection-variant-inline"] ul li:nth-of-type(2)',
      simulate: 'active',
      simulateSelector:
        '[data-visual-test="multi-selection-variant-inline"] ul li:nth-of-type(2)',
    })
  })

  it('should match focus state of item', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="multi-selection-variant-inline"]',
      screenshotSelector:
        '[data-visual-test="multi-selection-variant-inline"] ul li:nth-of-type(2)',
      simulate: 'focus',
      simulateSelector:
        '[data-visual-test="multi-selection-variant-inline"] ul li:nth-of-type(2) input',
    })
  })
})
