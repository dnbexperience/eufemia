import { it, describe } from 'vitest'
import {
  isCI,
  makeScreenshot,
  setupPageScreenshot,
} from '../../../core/vitest-screenshots/setupVitestScreenshots'

const defaults = { wrapperStyle: { margin: '0 !important' } } // because of ScrollView overflow

describe.each(['light', 'dark'] as const)(
  'Table in Card in %s mode',
  (colorScheme) => {
    setupPageScreenshot({
      url: '/web/components/table/',
      colorScheme,
    })

    it.each(['hover', 'keyboard focus while hovered'] as const)(
      'shows the card menu on %s',
      async (state) => {
        await makeScreenshot({
          ...defaults,
          style: { width: '40rem' },
          selector: '[data-visual-test="table-in-card"]',
          simulateSelector:
            '[data-visual-test="table-in-card"] .dnb-popover__trigger',
          simulate: state === 'hover' ? 'hover' : ['hover', 'focus'],
        })
      }
    )
  }
)

describe.each(['light', 'dark'] as const)(
  'Table horizontal scroll in %s mode',
  (colorScheme) => {
    setupPageScreenshot({
      url: '/web/components/table/',
      themeName: 'ui',
      colorScheme,
    })

    it('shows whole-column indicators above the table', async () => {
      await makeScreenshot({
        ...defaults,
        selector:
          '[data-visual-test="table-horizontal-scroll"] .dnb-table__scroll-container',
      })
    })

    it('shows column indicators inside a rounded container', async () => {
      await makeScreenshot({
        wrapperStyle: { ...defaults.wrapperStyle, height: '47.5rem' },
        style: { width: '28rem' },
        selector: '[data-visual-test="table-container"]',
      })
    })

    it('shows keyboard focus around the column indicator', async () => {
      await makeScreenshot({
        ...defaults,
        selector:
          '[data-visual-test="table-horizontal-scroll"] .dnb-table__scroll-container',
        executeBeforeSimulate: () => {
          document
            .querySelector<HTMLButtonElement>(
              '[data-visual-test="table-horizontal-scroll"] .dnb-scroll-indicator__item'
            )
            .focus()
        },
      })
    })

    it('updates the active columns after scrolling', async () => {
      await makeScreenshot({
        ...defaults,
        selector:
          '[data-visual-test="table-horizontal-scroll"] .dnb-table__scroll-container',
        executeBeforeSimulate: () => {
          const element = document.querySelector(
            '[data-visual-test="table-horizontal-scroll"] .dnb-table__scroll-view'
          )
          element.scrollLeft = element.scrollWidth
        },
      })
    })
  }
)

describe.each(['ui', 'sbanken', 'coconut'])(
  `Table for %s`,
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/table/',
    })

    it('have to match the default choice of table styles', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '30rem',
        },
        selector: '[data-visual-test="table-default"] .dnb-table',
      })
    })

    it('have to match a complex table layout', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '50rem',
        },
        selector: '[data-visual-test="table-complex"] .dnb-table',
      })
    })

    it('have to match a row scope only table layout', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-row-scope-only"] .dnb-table',
      })
    })

    it('have to match table with striped disabled', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-no-striped"] .dnb-table',
      })
    })

    it('have to match a fixed table layout', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-fixed"]',
      })
    })

    it('have to match table container', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-container"]',
      })
    })

    it('have to match table empty container head and foot', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-container-empty"]',
      })
    })

    it('have to match table in medium size', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-size-medium"]',
      })
    })

    it('have to match table in small size', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-size-small"]',
      })
    })

    it('have to match table with multiple tbody sections', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-multiple-tbody"]',
      })
    })

    // The outline has to stay above the sticky header, so the frame is unbroken
    it('have to match a sticky header with an outline', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '30rem',
        },
        selector: '[data-visual-test="table-sticky-outline"]',
      })
    })

    // A stuck header has square corners, so the outline does not show through them
    it('have to match a stuck header with an outline', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '30rem',
        },
        selector: '[data-visual-test="table-sticky-outline"]',
        executeBeforeSimulate: () => {
          document
            .querySelector(
              '[data-visual-test="table-sticky-outline"] .dnb-table__scroll-view'
            )
            .scrollTo({ top: 60, behavior: 'instant' })
        },
      })
    })

    it('have to match a sticky first column while scrolled underneath the sticky header', async () => {
      await makeScreenshot({
        wrapperStyle: { ...defaults.wrapperStyle, height: '24rem' },
        style: {
          width: '30rem',
        },
        selector: '[data-visual-test="table-sticky-column"]',
        executeBeforeSimulate: () => {
          document
            .querySelector(
              '[data-visual-test="table-sticky-column"] .dnb-table__scroll-view'
            )
            .scrollTo({ left: 150, top: 120, behavior: 'instant' })
        },
      })
    })

    // The sticky cells draw the parts of the outline they cover
    it('have to match a sticky last column with an outline', async () => {
      await makeScreenshot({
        wrapperStyle: { ...defaults.wrapperStyle, height: '22.5rem' },
        style: {
          width: '30rem',
        },
        selector: '[data-visual-test="table-sticky-column-last"]',
      })
    })

    // While scrolled, the sticky cells have square corners and one divider, also with "border"
    it('have to match a sticky first column with an outline and a border while scrolled', async () => {
      await makeScreenshot({
        wrapperStyle: { ...defaults.wrapperStyle, height: '18rem' },
        style: {
          width: '30rem',
        },
        selector: '[data-visual-test="table-sticky-column-outline"]',
        executeBeforeSimulate: () => {
          document
            .querySelector(
              '[data-visual-test="table-sticky-column-outline"] .dnb-table__scroll-view'
            )
            .scrollTo({ left: 150, top: 80, behavior: 'instant' })
        },
      })
    })

    // The sticky cells draw the line under each tbody, which they would cover otherwise
    it('have to match sticky columns in a table with several tbody elements', async () => {
      await makeScreenshot({
        wrapperStyle: { ...defaults.wrapperStyle, height: '45rem' },
        style: {
          width: '30rem',
        },
        selector: '[data-visual-test="table-sticky-column-groups"]',
        executeBeforeSimulate: () => {
          document
            .querySelector(
              '[data-visual-test="table-sticky-column-groups"] .dnb-table__scroll-view'
            )
            .scrollTo({ left: 150, behavior: 'instant' })
        },
      })
    })

    it('have to match header with wrapped text', async () => {
      const selector = '[data-visual-test="table-header"] .dnb-table'
      await makeScreenshot({
        ...defaults,
        style: {
          width: '40rem',
        },
        selector,
      })
    })

    // should be tested first from the other "simulate" tests
    it('have to match a sortable table header on focus', async () => {
      const selector =
        '[data-visual-test="table-classes"] th.dnb-table--sortable.dnb-table--reversed'
      await makeScreenshot({
        selector,
        simulateSelector: `${selector} .dnb-button`,
        simulate: 'focus',
        ...defaults,
      })
    })

    it('have to match a sortable table header on active', async () => {
      const selector =
        '[data-visual-test="table-classes"] th.dnb-table--sortable.dnb-table--reversed'
      await makeScreenshot({
        selector,
        simulateSelector: `${selector} .dnb-button`,
        simulate: 'active',
        ...defaults,
      })
    })

    it('have to match a active sortable table header on active state', async () => {
      const selector =
        '[data-visual-test="table-classes"] th.dnb-table--sortable.dnb-table--active'
      await makeScreenshot({
        selector,
        simulateSelector: `${selector} .dnb-button`,
        simulate: 'active',
        ...defaults,
      })
    })

    it('have to match a sortable table header on hover', async () => {
      const selector =
        '[data-visual-test="table-classes"] th.dnb-table--sortable.dnb-table--reversed'
      await makeScreenshot({
        selector,
        simulateSelector: `${selector} .dnb-button`,
        simulate: 'hover',
        ...defaults,
      })
    })

    it('have to match all combinations default', async () => {
      const selector = '[data-visual-test="table-combinations-default"]'
      await makeScreenshot({
        ...defaults,
        selector,
      })
    })

    it('have to match all combinations with no header', async () => {
      const selector = '[data-visual-test="table-combinations-no-header"]'
      await makeScreenshot({
        ...defaults,
        selector,
      })
    })

    it('have to match all combinations with row header', async () => {
      const selector = '[data-visual-test="table-combinations-row-header"]'
      await makeScreenshot({
        ...defaults,
        selector,
      })
    })

    it('have to match all combinations with spanning', async () => {
      const selector = '[data-visual-test="table-combinations-spanning"]'
      await makeScreenshot({
        ...defaults,
        selector,
      })
    })

    it('have to match all combinations with spanning row headers', async () => {
      const selector =
        '[data-visual-test="table-combinations-row-header-spanning"]'
      await makeScreenshot({
        ...defaults,
        selector,
      })
    })

    // This test is fragile and should re-load the page to not be influenced by other simulations
    if (!isCI) {
      describe('have to match', () => {
        setupPageScreenshot({
          themeName,
          url: '/web/components/table/',
        })

        it('sticky header', async () => {
          const selector = '[data-visual-test="table-sticky"]'
          await makeScreenshot({
            ...defaults,
            style: {
              width: '30rem',
            },
            selector,
            executeBeforeSimulate: () => {
              const element = document.querySelector(
                '[data-visual-test="table-sticky"] table tbody tr:nth-of-type(5)'
              )
              element.scrollIntoView({
                behavior: 'auto',
              })

              // Ensure the window.resize event gets triggered in order to force the shadow to appear (after React v18 upgrade)
              setTimeout(
                () => window.dispatchEvent(new Event('resize')),
                100
              ) // A needed delay in order to activate the resize simulation
            },
          })
        })
      })
    }
  }
)

describe.each(['ui', 'sbanken', 'coconut'])(
  'Table body header cells for %s',
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/table/visual-tests/body-header-cells/',
    })

    it('have to match row alignment and padding in all sizes', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-body-header-cells"]',
      })
    })
  }
)

describe.each(['ui', 'sbanken', 'coconut'])(
  `Table with skeleton for %s`,
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/table/?skeleton',
    })

    it('have to match default table', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '40rem',
        },
        selector: '[data-visual-test="table-default"]',
      })
    })
  }
)

describe.each(['ui', 'sbanken', 'coconut'])(
  `Table with accordion for %s`,
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/table/',
    })

    it('have to match default state', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-accordion"] .dnb-table',
      })
    })

    it('have to match hover state on first row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector:
          '[data-visual-test="table-accordion"] .dnb-table__scroll-container:last-of-type',
        simulateSelector:
          '[data-visual-test="table-accordion"] .dnb-table__scroll-container:last-of-type tbody tr:first-of-type',
        simulate: 'hover',
      })
    })

    it('have to match hover state on last row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector:
          '[data-visual-test="table-accordion"] .dnb-table__scroll-container:last-of-type',
        simulateSelector: '#accordion-table-2-3',
        simulate: 'hover',
      })
    })

    it('have to match focus state on last row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector:
          '[data-visual-test="table-accordion"] .dnb-table__scroll-container:last-of-type',
        simulateSelector: '#accordion-table-2-3',
        simulate: 'focus',
      })
    })

    it('have to match active state on last row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector:
          '[data-visual-test="table-accordion"] .dnb-table__scroll-container:last-of-type',
        simulateSelector: '#accordion-table-2-3',
        simulate: 'active',
      })
    })

    it('have to match expanded state on first row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        recalculateHeightAfterSimulate: true,
        selector:
          '[data-visual-test="table-accordion"] .dnb-table__scroll-container:last-of-type',
        simulateSelector:
          '[data-visual-test="table-accordion"] .dnb-table__scroll-container:last-of-type tbody tr:first-of-type',
        simulate: 'click',
      })
    })

    it('have to match default state when mixed(only a few TRs has accordionContent', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-accordion-mixed"] .dnb-table',
      })
    })
  }
)

describe.each(['ui', 'sbanken', 'coconut'])(
  `Table with accordion rows for %s`,
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/table/',
    })

    it('have to match default state', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-accordion-rows"] .dnb-table',
      })
    })

    it('have to match hover state on first row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-accordion-rows"]',
        simulateSelector:
          '[data-visual-test="table-accordion-rows"] tbody .dnb-table__tr--clickable:first-child',
        simulate: 'hover',
      })
    })

    it('have to match hover state on last row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-accordion-rows"]',
        simulateSelector:
          '[data-visual-test="table-accordion-rows"] tbody > .dnb-table__tr--clickable:nth-last-child(4)',
        simulate: 'hover',
      })
    })

    it('have to match focus state on last row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-accordion-rows"]',
        simulateSelector:
          '[data-visual-test="table-accordion-rows"] tbody > .dnb-table__tr--clickable:nth-last-child(4)',
        simulate: 'focus',
      })
    })

    it('have to match active state on last row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-accordion-rows"]',
        simulateSelector:
          '[data-visual-test="table-accordion-rows"] tbody > .dnb-table__tr--clickable:nth-last-child(4)',
        simulate: 'active',
      })
    })

    it('have to match expanded state on first row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        recalculateHeightAfterSimulate: true,
        selector: '[data-visual-test="table-accordion-rows"]',
        simulate: [
          {
            action: 'click',
            selector:
              '[data-visual-test="table-accordion-rows"] tbody .dnb-table__tr--clickable:first-child',
          },
        ],
      })
    })

    it('have to match table in accordion table', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-inside-of-accordion-table"]',
        simulate: [
          {
            action: 'click',
            selector:
              '[data-visual-test="table-inside-of-accordion-table"] .dnb-table__td__button-icon',
          },
        ],
        recalculateHeightAfterSimulate: true,
      })
    })
  }
)

describe.each(['ui', 'sbanken', 'coconut'])(
  `Table with navigation for %s`,
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/table/',
    })

    it('have to match default state', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-navigation"] .dnb-table',
      })
    })

    it('have to match hover state on first row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector:
          '[data-visual-test="table-navigation"] .dnb-table__scroll-container:last-of-type',
        simulateSelector:
          '[data-visual-test="table-navigation"] .dnb-table__scroll-container:last-of-type tbody tr:first-of-type',
        simulate: 'hover',
      })
    })

    it('have to match hover state on last row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector:
          '[data-visual-test="table-navigation"] .dnb-table__scroll-container:last-of-type',
        simulateSelector:
          '[data-visual-test="table-navigation"] .dnb-table__scroll-container:last-of-type tbody tr[data-row-id="3"]',
        simulate: 'hover',
      })
    })

    it('have to match focus state on last row', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector:
          '[data-visual-test="table-navigation"] .dnb-table__scroll-container:last-of-type',
        simulateSelector:
          '[data-visual-test="table-navigation"] .dnb-table__scroll-container:last-of-type tbody tr[data-row-id="3"]',
        simulate: 'focus',
      })
    })

    it('have to match default state when mixed(only a few TRs has onClick', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-navigation-mixed"] .dnb-table',
      })
    })

    it('have to match hover state on one clickable cell', async () => {
      await makeScreenshot({
        ...defaults,
        style: {
          width: '35rem',
        },
        selector: '[data-visual-test="table-navigation-cell"] .dnb-table',
        simulateSelector:
          '[data-visual-test="table-navigation-cell"] tbody tr:first-of-type td:first-of-type .dnb-table__td__button',
        simulate: 'hover',
      })
    })
  }
)

describe('Table', () => {
  it('have to match table with one td', async () => {
    await makeScreenshot({
      ...defaults,
      // Let the wrapper shrink when its width removes horizontal overflow.
      wrapperStyle: { ...defaults.wrapperStyle, height: 'auto' },
      pageViewport: {
        width: 300,
      },
      url: '/web/components/table/',
      selector: '[data-visual-test="table-one-td"]',
    })
  })

  it('have to match table with one td on larger screens', async () => {
    await makeScreenshot({
      ...defaults,
      pageViewport: {
        width: 800,
      },
      style: {
        width: '30rem',
      },
      url: '/web/components/table/',
      selector: '[data-visual-test="table-one-td"]',
    })
  })

  it('have to match table in card', async () => {
    await makeScreenshot({
      ...defaults,
      style: {
        width: '40rem',
      },
      url: '/web/components/table/',
      selector: '[data-visual-test="table-in-card"]',
    })
  })

  it('have to match table in card when the table scrolls', async () => {
    await makeScreenshot({
      ...defaults,
      // Reserve the scrollbar space even when macOS overlays it.
      wrapperStyle: { height: '38rem' },
      style: {
        width: '20rem',
      },
      url: '/uilib/components/table/',
      selector: '[data-visual-test="table-in-card"]',
    })
  })

  it('have to match column highlight', async () => {
    await makeScreenshot({
      ...defaults,
      url: '/web/components/table/',
      style: {
        width: '40rem',
      },
      selector: '[data-visual-test="table-column-highlight"] .dnb-table',
    })
  })
})

describe.each(['ui', 'sbanken', 'coconut'])(
  'Table plain cells for %s',
  (themeName) => {
    setupPageScreenshot({
      themeName,
      url: '/web/components/table/visual-tests/plain-cells/',
    })

    it('have to match the size of plain th and td elements', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-plain-cells"]',
      })
    })

    it('have to match the outline of a sticky header with plain th elements', async () => {
      await makeScreenshot({
        ...defaults,
        selector: '[data-visual-test="table-plain-cells-sticky-outline"]',
      })
    })
  }
)
