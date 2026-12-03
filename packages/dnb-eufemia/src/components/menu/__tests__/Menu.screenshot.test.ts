import { it, describe } from 'vitest'
import {
  makeScreenshot,
  setupPageScreenshot,
} from '../../../core/vitest-screenshots/setupVitestScreenshots'

describe.each(['ui', 'sbanken', 'coconut'])(`Menu for %s`, (themeName) => {
  setupPageScreenshot({
    themeName,
    url: '/web/components/menu/',
  })

  it('have to match menu with accordion item', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="menu-accordion"]',
      style: {
        'padding-bottom': '16.5rem',
        width: '12rem',
      },
      // Leave room below the trigger, so the menu opens below it
      executeBeforeSimulate: () => {
        document
          .querySelector('[data-visual-test="menu-accordion"]')
          .scrollIntoView({ block: 'start', behavior: 'instant' })
      },
      simulate: 'click',
      simulateSelector: '[data-visual-test="menu-accordion"] .dnb-button',
      simulateAfter: { keypress: 'Escape' },
    })
  })
})
