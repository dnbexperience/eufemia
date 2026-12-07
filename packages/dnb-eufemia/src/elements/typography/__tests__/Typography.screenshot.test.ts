import { it, describe } from 'vitest'
import {
  makeScreenshot,
  setupPageScreenshot,
} from '../../../core/vitest-screenshots/setupVitestScreenshots'

describe('Typography for coconut heading Rebels', () => {
  setupPageScreenshot({
    themeName: 'coconut',
    url: '/web/styling-and-themes/brands-and-dark-mode/coconut/',
  })

  it('matches default and limited Rebels', async () => {
    await makeScreenshot({
      selector: '[data-visual-test="coconut-rebels"]',
    })
  })
})

describe.each(['ui', 'sbanken', 'coconut', 'eiendom', 'carnegie'])(
  `Typography for %s`,
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/layout-and-typography/typography/',
    })

    it('matches font families and italic faces', async () => {
      await makeScreenshot({
        selector: '[data-visual-test="font-families"]',
      })
    })

    it('matches the default headline before opting into Display', async () => {
      await makeScreenshot({
        selector: '[data-visual-test="font-display"]',
        executeBeforeSimulate: () => {
          document
            .querySelector(
              '[data-visual-test="font-display"] .dnb-t__family--display'
            )
            .classList.remove('dnb-t__family--display')
        },
      })
    })

    it('matches opt-in Display headlines', async () => {
      await makeScreenshot({
        selector: '[data-visual-test="font-display"]',
        executeBeforeSimulate: () => {
          document
            .querySelector(
              '[data-visual-test="font-display"] .dnb-h--xx-large'
            )
            .classList.add('dnb-t__family--display')
        },
      })
    })

    it('have to match all the typography variants', async () => {
      await makeScreenshot({
        selector: '[data-visual-test="typography-variants"]',
      })
    })

    it('matches responsive typography on desktop', async () => {
      await makeScreenshot({
        pageViewport: { width: 1200 },
        selector: '[data-visual-test="typography-responsive"]',
      })
    })

    it('matches responsive typography on tablet', async () => {
      await makeScreenshot({
        pageViewport: { width: 750 },
        selector: '[data-visual-test="typography-responsive"]',
      })
    })

    it('matches responsive typography on mobile', async () => {
      await makeScreenshot({
        pageViewport: { width: 400 },
        selector: '[data-visual-test="typography-responsive"]',
      })
    })
  }
)

describe.each(['light', 'dark'] as const)(
  'Typography for birdhouse %s mode',
  (colorScheme) => {
    setupPageScreenshot({
      themeName: 'birdhouse',
      colorScheme,
      url: '/web/layout-and-typography/typography/',
    })

    it('matches opt-in Eiendom Light headlines', async () => {
      await makeScreenshot({
        selector: '[data-visual-test="font-display"]',
        wrapperStyle: {
          background: 'var(--token-color-background-neutral)',
        },
      })
    })
  }
)
