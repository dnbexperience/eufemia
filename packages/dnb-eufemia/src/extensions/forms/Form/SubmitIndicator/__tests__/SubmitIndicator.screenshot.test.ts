import { it, describe } from 'vitest'
import {
  makeScreenshot,
  setupPageScreenshot,
} from '../../../../../core/vitest-screenshots/setupVitestScreenshots'

describe('Form.SubmitIndicator', () => {
  setupPageScreenshot({
    url: '/web/forms/Form/SubmitIndicator/',
  })

  it('have to match submit-indicator-with-label', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="submit-indicator-default"]',
    })
  })

  it('have to match border glow', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="submit-indicator-border-glow"]',
      style: { height: '62rem' },
    })
  })

  it('shows the pending submit button glow', async () => {
    await makeScreenshot({
      selector:
        '[data-visual-test="submit-indicator-submit-button"] button[type="submit"]',
      wrapperStyle: { width: '7rem', height: '4rem', padding: '0.5rem' },
      executeBeforeSimulate: () => {
        const style = document.createElement('style')
        style.textContent = `
          .dnb-indicator-border-glow--button .dnb-indicator-border-glow__ring::before {
            animation-play-state: paused;
          }
        `
        document.head.append(style)
      },
      simulate: 'click',
    })
  })
})
