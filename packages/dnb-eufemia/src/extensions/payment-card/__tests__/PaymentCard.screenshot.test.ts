import { it, describe } from 'vitest'
import {
  makeScreenshot,
  setupPageScreenshot,
} from '../../../core/vitest-screenshots/setupVitestScreenshots'

describe('PaymentCard', () => {
  setupPageScreenshot({
    url: '/web/patterns-and-extensions/payment-card/',
  })

  it('have to match a basic card', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="payment-card-basic"]',
    })
  })

  it('have to match a card with status', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="payment-card-status"]',
    })
  })

  it('have to match a compact card variant', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="payment-card-compact"]',
    })
  })

  it('have to match a basic card on a small screen', async () => {
    await makeScreenshot({
      url: '/web/patterns-and-extensions/payment-card/',
      pageViewport: {
        width: 320,
      },
      withWrapper: false,
      selector: '[data-visual-test="payment-card-basic"]',
    })
  })

  it('have to match all cards', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="all-cards"]',
    })
  })
})
