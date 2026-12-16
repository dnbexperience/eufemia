import { it, describe } from 'vitest'
import {
  makeScreenshot,
  setupPageScreenshot,
} from '../../../core/vitest-screenshots/setupVitestScreenshots'

describe.each(['ui', 'sbanken', 'coconut'])(
  `Breadcrumb for %s`,
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/breadcrumb/',
    })

    it('have to match Breadcrumb single', async () => {
      await makeScreenshot({
        selector: '[data-visual-test="breadcrumb-single"] .dnb-breadcrumb',
      })
    })

    it('have to match Breadcrumb single hover state', async () => {
      await makeScreenshot({
        selector: '[data-visual-test="breadcrumb-single"] .dnb-breadcrumb',
        simulateSelector:
          '[data-visual-test="breadcrumb-single"] .dnb-button',
        simulate: 'hover',
      })
    })

    it('have to match Breadcrumb default', async () => {
      await makeScreenshot({
        selector:
          '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb',
      })
    })

    it('have to match Breadcrumb with custom children', async () => {
      await makeScreenshot({
        selector:
          '[data-visual-test="breadcrumb-children"] .dnb-breadcrumb',
      })
    })

    it('have to match Breadcrumb collapse', async () => {
      await makeScreenshot({
        selector:
          '[data-visual-test="breadcrumb-collapse"] .dnb-breadcrumb',
      })
    })

    it('have to match Breadcrumb collapse opened', async () => {
      await makeScreenshot({
        selector:
          '[data-visual-test="breadcrumb-collapse"] .dnb-breadcrumb',
        simulateSelector:
          '[data-visual-test="breadcrumb-collapse"] .dnb-accordion__tertiary-button',
        recalculateHeightAfterSimulate: true,
        simulate: 'click',
      })
    })

    it('have to match Breadcrumb hover state', async () => {
      await makeScreenshot({
        selector:
          '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb',
        screenshotSelector:
          '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb .dnb-breadcrumb__bar',
        simulateSelector:
          '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb__list .dnb-breadcrumb__item:nth-of-type(2) a',
        simulate: 'hover',
      })
    })

    it('have to match Breadcrumb active state', async () => {
      await makeScreenshot({
        selector:
          '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb',
        screenshotSelector:
          '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb .dnb-breadcrumb__bar',
        simulateSelector:
          '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb__list .dnb-breadcrumb__item:nth-of-type(2) a',
        simulate: 'active',
      })
    })

    it('have to match Breadcrumb focus state', async () => {
      await makeScreenshot({
        selector:
          '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb',
        screenshotSelector:
          '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb .dnb-breadcrumb__bar',
        simulateSelector:
          '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb__list .dnb-breadcrumb__item:nth-of-type(2) a',
        simulate: 'focus',
      })
    })

    it('have to match Breadcrumb multiple', async () => {
      await makeScreenshot({
        selector:
          '[data-visual-test="breadcrumb-multiple"] .dnb-breadcrumb',
      })
    })

    describe('on small screen', () => {
      setupPageScreenshot({
        url: '/web/components/breadcrumb/',
        themeName,
        pageViewport: {
          width: 700,
        },
      })

      it('have to match Breadcrumb default', async () => {
        await makeScreenshot({
          selector:
            '[data-visual-test="breadcrumb-default"] .dnb-breadcrumb',
        })
      })

      it('have to match Breadcrumb multiple', async () => {
        await makeScreenshot({
          selector:
            '[data-visual-test="breadcrumb-multiple"] .dnb-breadcrumb',
        })
      })
    })
  }
)

describe.each(['ui', 'eiendom'])(
  'Animated Breadcrumb for %s',
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/breadcrumb/visual-tests/animation/?page=accounts',
    })

    it.each(['rest', 'hover', 'focus'] as const)(
      'matches the home link %s state',
      async (state) => {
        await makeScreenshot({
          selector: '.dnb-breadcrumb',
          simulateSelector: '.dnb-breadcrumb a',
          simulate: state === 'rest' ? undefined : state,
        })
      }
    )
  }
)

describe('Animated Breadcrumb', () => {
  setupPageScreenshot({
    themeName: 'ui',
    url: '/web/components/breadcrumb/visual-tests/animation/?page=accounts',
  })

  it('wraps a long current label at 320px', async () => {
    await makeScreenshot({
      selector: '.dnb-breadcrumb',
      pageViewport: { width: 320, height: 800 },
      withWrapper: false,
      executeBeforeSimulate: () => {
        document.querySelector(
          '.dnb-breadcrumb [aria-current="page"] p'
        ).textContent =
          'A long page name that should stay readable on narrow screens'
      },
    })
  })

  it('matches the pressed home link', async () => {
    await makeScreenshot({
      selector: '.dnb-breadcrumb',
      simulateSelector: '.dnb-breadcrumb a',
      simulate: 'active',
    })
  })

  it('matches the Eiendom home link in forced colors', async () => {
    await makeScreenshot({
      selector: '.dnb-breadcrumb',
      themeName: 'eiendom',
      forcedColors: 'active',
    })
  })
})
