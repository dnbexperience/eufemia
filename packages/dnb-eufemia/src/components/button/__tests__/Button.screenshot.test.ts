import { it, describe } from 'vitest'
import {
  makeScreenshot,
  onMainUnlessUi,
  setupPageScreenshot,
} from '../../../core/vitest-screenshots/setupVitestScreenshots'

describe.each(['light', 'dark'] as const)(
  'Button for birdhouse %s',
  (colorScheme) => {
    const wrapperStyle = {
      background: 'var(--token-color-background-neutral)',
    }

    setupPageScreenshot({
      themeName: 'birdhouse',
      colorScheme,
      url: '/web/components/button/',
    })

    describe.each(['primary', 'secondary', 'tertiary'])(
      '%s',
      (variant) => {
        it('matches the default state', async () => {
          await makeScreenshot({
            selector: `[data-visual-test="button-${variant}"]`,
            wrapperStyle,
          })
        })

        it.each(['hover', 'active', 'focus'] as const)(
          'matches the %s state',
          async (simulate) => {
            await makeScreenshot({
              selector: `[data-visual-test="button-${variant}"]`,
              wrapperStyle,
              simulate,
            })
          }
        )
      }
    )
  }
)

describe.each(['ui', 'sbanken', 'coconut', 'eiendom', 'carnegie'])(
  `Button for %s`,
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/button/',
    })

    describe('primary', () => {
      it('have to match default state', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-primary"]',
        })
      })

      onMainUnlessUi(themeName, () => {
        it('have to match focus state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-primary"]',
            simulate: 'focus',
          })
        })

        it('have to match hover state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-primary"]',
            simulate: 'hover',
          })
        })

        it('have to match active state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-primary"]',
            simulate: 'active',
          })
        })
      })
    })

    describe('secondary', () => {
      it('have to match default styles', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-secondary"]',
        })
      })

      onMainUnlessUi(themeName, () => {
        it('have to match focus state', async () => {
          await makeScreenshot({
            style: {
              'padding-right': '2rem',
            },
            selector: '[data-visual-test="button-secondary"]',
            simulate: 'focus',
          })
        })

        it('have to match hover state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-secondary"]',
            simulate: 'hover',
          })
        })

        it('have to match active state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-secondary"]',
            simulate: 'active',
          })
        })
      })
    })

    describe('tertiary', () => {
      it('have to match all tertiary buttons', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-tertiary-all"]',
        })
      })

      it('have to match "dnb-button--tertiary"', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-tertiary"]',
        })
      })

      onMainUnlessUi(themeName, () => {
        it('have to match focus state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-tertiary"]',
            simulate: 'focus',
          })
        })

        it('have to match hover state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-tertiary"]',
            simulate: 'hover',
          })
        })

        it('have to match active state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-tertiary"]',
            simulate: 'active',
          })
        })
      })

      it('have to match tertiary with top icon', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-tertiary-top"]',
        })
      })

      it('have to match disabled buttons', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-disabled"]',
        })
      })

      it('have to match button with custom content', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-custom-content"]',
        })
      })

      it('have to match tertiary button with text wrap', async () => {
        await makeScreenshot({
          style: {
            width: '20rem',
            height: '6rem',
          },
          selector: '[data-visual-test="button-tertiary-wrap"]',
        })
      })
    })

    describe('error', () => {
      it('have to match', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-error"]',
        })
      })

      describe('primary', () => {
        onMainUnlessUi(themeName, () => {
          it('have to match focus state', async () => {
            await makeScreenshot({
              selector: '[data-visual-test="button-error-primary"]',
              simulate: 'focus',
            })
          })

          it('have to match hover state', async () => {
            await makeScreenshot({
              selector: '[data-visual-test="button-error-primary"]',
              simulate: 'hover',
            })
          })

          it('have to match active state', async () => {
            await makeScreenshot({
              selector: '[data-visual-test="button-error-primary"]',
              simulate: 'active',
            })
          })
        })
      })

      describe('secondary', () => {
        onMainUnlessUi(themeName, () => {
          it('have to match focus state', async () => {
            await makeScreenshot({
              selector: '[data-visual-test="button-error-secondary"]',
              simulate: 'focus',
            })
          })

          it('have to match hover state', async () => {
            await makeScreenshot({
              selector: '[data-visual-test="button-error-secondary"]',
              simulate: 'hover',
            })
          })

          it('have to match active state', async () => {
            await makeScreenshot({
              selector: '[data-visual-test="button-error-secondary"]',
              simulate: 'active',
            })
          })
        })
      })

      describe('tertiary', () => {
        onMainUnlessUi(themeName, () => {
          it('have to match focus state', async () => {
            await makeScreenshot({
              selector: '[data-visual-test="button-error-tertiary"]',
              simulate: 'focus',
            })
          })

          it('have to match hover state', async () => {
            await makeScreenshot({
              selector: '[data-visual-test="button-error-tertiary"]',
              simulate: 'hover',
            })
          })

          it('have to match active state', async () => {
            await makeScreenshot({
              selector: '[data-visual-test="button-error-tertiary"]',
              simulate: 'active',
            })
          })
        })
      })
    })

    describe('icon', () => {
      it('have to match icon buttons', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-icons"]',
        })
      })

      it('have to match icon button', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-icon"]',
        })
      })

      onMainUnlessUi(themeName, () => {
        it('have to match icon button with focus state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-icon"]',
            simulate: 'focus',
          })
        })

        it('have to match icon button with hover state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-icon"]',
            simulate: 'hover',
          })
        })

        it('have to match icon button with active state', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-icon"]',
            simulate: 'active',
          })
        })
      })

      it('tertiary have to match icon button', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-icon-tertiary"]',
        })
      })

      onMainUnlessUi(themeName, () => {
        it('tertiary have to match icon button hover', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-icon-tertiary"]',
            simulate: 'hover',
          })
        })

        it('tertiary have to match icon button focus', async () => {
          await makeScreenshot({
            selector: '[data-visual-test="button-icon-tertiary"]',
            simulate: 'focus',
          })
        })
      })
    })

    describe('with href', () => {
      it('have to match default styles', async () => {
        await makeScreenshot({
          selector: '[data-visual-test="button-anchor"]',
        })
      })

      onMainUnlessUi(themeName, () => {
        it('have to match hover state', async () => {
          await makeScreenshot({
            style: {
              'padding-top': '2rem',
            },
            selector: '[data-visual-test="button-anchor"]',
            simulateSelector:
              '[data-visual-test="button-anchor"] a[target="_blank"]',
            simulate: 'hover',
          })
        })
      })
    })
  }
)

describe.each(['dnb', 'sbanken', 'coconut'])(
  `Button for %s`,
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/button/',
    })

    describe.each(['primary', 'secondary', 'tertiary', 'tertiary-icon'])(
      `on dark background %s`,
      (variant) => {
        it('default', async () => {
          await makeScreenshot({
            selector: `[data-visual-test="button-${variant}-on-dark"]`,
          })
        })

        it('hover', async () => {
          await makeScreenshot({
            selector: `[data-visual-test="button-${variant}-on-dark"]`,
            simulate: 'hover',
          })
        })

        it('active', async () => {
          await makeScreenshot({
            selector: `[data-visual-test="button-${variant}-on-dark"]`,
            simulate: 'active',
          })
        })

        it('focus', async () => {
          await makeScreenshot({
            selector: `[data-visual-test="button-${variant}-on-dark"]`,
            simulate: 'focus',
          })
        })
      }
    )
  }
)

describe.each(['ui'])(`Button for %s`, (themeName) => {
  setupPageScreenshot({
    themeName,
    url: '/web/components/button/visual-tests/',
  })

  describe('primary', () => {
    it('have to match a stretched button', async () => {
      await makeScreenshot({
        style: {
          'min-width': '20rem',
        },
        selector: '[data-visual-test="button-stretch"]',
      })
    })
  })

  describe('tertiary', () => {
    it('have to match icon', async () => {
      await makeScreenshot({
        selector: '[data-visual-test="button-tertiary-no-icon"]',
      })
    })

    it('have to match tertiary icon alignment', async () => {
      await makeScreenshot({
        style: {
          width: '20rem',
        },
        selector: '[data-visual-test="button-tertiary-alignment"]',
      })
    })
  })

  describe('unstyled', () => {
    it('have to match with icon', async () => {
      await makeScreenshot({
        selector: '[data-visual-test="button-unstyled"]',
      })
    })
  })
})

describe.each(['ui', 'eiendom'])(
  'Button destructive colors for %s dark',
  (themeName) => {
    setupPageScreenshot({
      themeName,
      colorScheme: 'dark',
      url: '/uilib/components/button/',
    })

    it('matches the pressed destructive primary button', async () => {
      await makeScreenshot({
        selector: '[data-visual-test="button-error-primary"]',
        simulate: 'active',
      })
    })
  }
)
