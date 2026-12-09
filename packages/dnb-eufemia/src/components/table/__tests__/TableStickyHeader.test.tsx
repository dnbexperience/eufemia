import { fireEvent, render, screen } from '@testing-library/react'
import { axeComponent } from '../../../core/test-utils/testSetup'
import Table, { Td, Th, Tr } from '../Table'
import { BasicTable } from './TableMocks'

describe('useStickyHeader', () => {
  const setSizes = () => {
    const tableElement = document.querySelector('table')
    vi.spyOn(tableElement, 'offsetHeight', 'get').mockReturnValue(480)
    vi.spyOn(tableElement, 'offsetTop', 'get').mockReturnValue(160)

    const thElement = document.querySelector('th')
    vi.spyOn(thElement, 'offsetHeight', 'get').mockReturnValue(72)

    vi.runAllTimers() // run applyObservers
  }

  const simulateScroll = (
    y: number,
    scrollElement: HTMLElement = null
  ) => {
    if (scrollElement) {
      vi.spyOn(scrollElement, 'scrollTop', 'get').mockReturnValue(y)
    } else {
      window.scrollY = y
    }

    fireEvent.scroll(scrollElement || document)
  }

  const mockScrollTimelineSupport = (timeline = true, range = true) => {
    vi.stubGlobal('CSS', {
      ...CSS,
      supports: (condition: string) =>
        (timeline &&
          condition === 'animation-timeline: scroll(root block)') ||
        (range && condition === 'animation-range: 0 1px'),
    })
  }

  beforeEach(() => {
    vi.useFakeTimers()
    mockScrollTimelineSupport(false, false)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('should contain valid HTML classes when sticky', () => {
    render(
      <Table sticky>
        <BasicTable />
      </Table>
    )

    expect(screen.queryByRole('table')).toHaveClass(
      'dnb-table dnb-table__variant--generic dnb-table__size--large dnb-table--sticky',
      { exact: true }
    )
  })

  it('should set the css-position mode', () => {
    render(
      <Table sticky="css-position">
        <BasicTable />
      </Table>
    )

    setSizes()

    expect(document.querySelector('tr')).toHaveAttribute(
      'data-sticky',
      'css-position'
    )
  })

  it('should set/remove data-is-sticky when interacting', () => {
    render(
      <Table sticky>
        <BasicTable />
      </Table>
    )

    setSizes()

    const trElem = document.querySelector('tr')

    expect(Array.from(screen.queryByRole('table').classList)).toContain(
      'dnb-table--sticky'
    )
    expect(trElem).toHaveAttribute('data-sticky', 'true')

    simulateScroll(200)

    expect(trElem).toHaveAttribute('data-is-sticky')

    simulateScroll(0)

    expect(trElem).not.toHaveAttribute('data-is-sticky')
  })

  it('should set data-is-at-end while the header stays at the last row', () => {
    render(
      <Table sticky>
        <BasicTable />
      </Table>
    )

    setSizes()

    const trElem = document.querySelector('tr')

    simulateScroll(200)

    expect(trElem).toHaveAttribute('data-is-sticky')
    expect(trElem).not.toHaveAttribute('data-is-at-end')

    simulateScroll(600)

    expect(trElem).not.toHaveAttribute('data-is-sticky')
    expect(trElem).toHaveAttribute('data-is-at-end')

    simulateScroll(0)

    expect(trElem).not.toHaveAttribute('data-is-at-end')
  })

  it('should not set data-is-at-end when the header is the only row', () => {
    render(
      <Table sticky>
        <BasicTable />
      </Table>
    )

    setSizes()
    vi.spyOn(
      document.querySelector('table'),
      'offsetHeight',
      'get'
    ).mockReturnValue(72)
    fireEvent(window, new Event('resize'))

    simulateScroll(600)

    expect(document.querySelector('tr')).not.toHaveAttribute(
      'data-is-at-end'
    )
  })

  it('should set --table-top with given stickyOffset when sticky="css-position"', () => {
    const { rerender } = render(
      <Table sticky="css-position" stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const thElement = document.querySelector('th')
    const trElem = document.querySelector('tr')

    vi.spyOn(thElement, 'offsetHeight', 'get').mockReturnValue(72)

    setSizes()

    // A rem value stays in rem, so it follows a later root font size change
    expect(trElem.style.getPropertyValue('--table-top')).toEqual('4rem')

    // stickyOffset should support pixels as well
    rerender(
      <Table sticky="css-position" stickyOffset={64}>
        <BasicTable />
      </Table>
    )

    setSizes()

    expect(trElem.style.getPropertyValue('--table-top')).toEqual('64px')
  })

  it.each([
    ['3.5rem', '90px'],
    ['-1rem', '180px'],
  ])(
    'should use the root font size for stickyOffset=%s',
    (stickyOffset, scrollStart) => {
      // Like larger text in the browser settings or on iOS
      document.documentElement.style.fontSize = '20px'

      try {
        mockScrollTimelineSupport()
        const { rerender } = render(
          <Table sticky stickyOffset={stickyOffset}>
            <BasicTable />
          </Table>
        )

        const trElem = document.querySelector('tr')

        setSizes()

        // Table top (160px) minus the offset at a 20px root font size
        expect(
          trElem.style.getPropertyValue('--table-scroll-start')
        ).toEqual(scrollStart)

        rerender(
          <Table sticky="css-position" stickyOffset={stickyOffset}>
            <BasicTable />
          </Table>
        )

        setSizes()

        expect(trElem.style.getPropertyValue('--table-top')).toEqual(
          stickyOffset
        )

        // Pixels do not depend on the root font size
        rerender(
          <Table sticky="css-position" stickyOffset={56}>
            <BasicTable />
          </Table>
        )

        setSizes()

        expect(trElem.style.getPropertyValue('--table-top')).toEqual(
          '56px'
        )
      } finally {
        document.documentElement.style.removeProperty('font-size')
      }
    }
  )

  it('should set --table-offset on scroll', () => {
    const { rerender } = render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const tableElement = document.querySelector('table')
    const trElem = document.querySelector('tr')

    setSizes()

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
    expect(trElem).toHaveAttribute('data-page-scroll')
    expect(trElem.style.getPropertyValue('--table-scroll-start')).toEqual(
      '96px'
    )
    expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
      '504px'
    )
    expect(
      trElem.style.getPropertyValue('--table-scroll-distance')
    ).toEqual('408px')

    simulateScroll(0)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')

    // Should set correct value (320-(160-64)=224)
    simulateScroll(320)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '224px'
    )

    simulateScroll(0)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')

    // Should set correct value (300-(160-64)=204)
    simulateScroll(300)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '204px'
    )

    // Should stop at the last row (480-72=408)
    simulateScroll(3000)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '408px'
    )

    // change the table offset
    vi.spyOn(tableElement, 'offsetTop', 'get').mockReturnValue(80)
    fireEvent.resize(window)

    // Should set correct value (320-(80-64)=304)
    simulateScroll(320)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '304px'
    )

    rerender(
      <Table sticky>
        <BasicTable />
      </Table>
    )

    setSizes()

    // Should set correct value (320-160=160)
    simulateScroll(320)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '160px'
    )
  })

  it.each([
    [true, true, ''],
    [true, false, '224px'],
    [false, true, '224px'],
  ])(
    'should skip offset writes only with timeline=%s and range=%s support',
    (timeline, range, expectedOffset) => {
      mockScrollTimelineSupport(timeline, range)
      render(
        <Table sticky stickyOffset="4rem">
          <BasicTable />
        </Table>
      )

      const trElem = document.querySelector('tr')
      setSizes()

      const setProperty = vi.spyOn(trElem.style, 'setProperty')
      simulateScroll(320)
      expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
        expectedOffset
      )
      expect(
        setProperty.mock.calls.filter(
          ([name]) => name === '--table-offset'
        )
      ).toHaveLength(expectedOffset ? 1 : 0)
      expect(trElem).toHaveAttribute('data-is-sticky')

      simulateScroll(0)
      expect(trElem).not.toHaveAttribute('data-is-sticky')
      expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
    }
  )

  it.each([false, true])(
    'should recalculate table offset on scroll when layout changes dynamically with timeline support=%s',
    (supportsTimeline) => {
      mockScrollTimelineSupport(supportsTimeline)
      render(
        <Table sticky stickyOffset="4rem">
          <BasicTable />
        </Table>
      )

      const tableElement = document.querySelector('table')
      const trElem = document.querySelector('tr')

      setSizes()

      // Initial scroll: offset = 320 - (160 - 64) = 224
      simulateScroll(320)
      expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
        supportsTimeline ? '' : '224px'
      )

      // Simulate a banner appearing above the table, pushing it down by 80px
      // (no resize event fired, only the table's offsetTop changes)
      vi.spyOn(tableElement, 'offsetTop', 'get').mockReturnValue(240)

      // On the next scroll, the new offset should be picked up automatically
      // offset = 320 - (240 - 64) = 144
      simulateScroll(320)
      expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
        supportsTimeline ? '' : '144px'
      )
      expect(
        trElem.style.getPropertyValue('--table-scroll-start')
      ).toEqual('176px')

      vi.spyOn(tableElement, 'offsetHeight', 'get').mockReturnValue(640)
      simulateScroll(320)
      expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
        '744px'
      )
      expect(
        trElem.style.getPropertyValue('--table-scroll-distance')
      ).toEqual('568px')
    }
  )

  describe('when the table is hidden', () => {
    let triggerResize: () => void

    beforeEach(() => {
      triggerResize = undefined
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: () => void) {
            triggerResize = callback
          }
          observe() {
            /* noop */
          }
          disconnect() {
            /* noop */
          }
        }
      )
    })

    // Like display: none, e.g. in a Tabs panel that is not selected
    const mockHiddenSizes = () => {
      vi.spyOn(
        document.querySelector('table'),
        'offsetHeight',
        'get'
      ).mockReturnValue(0)
      vi.spyOn(
        document.querySelector('table'),
        'offsetTop',
        'get'
      ).mockReturnValue(0)
      vi.spyOn(
        document.querySelector('th'),
        'offsetHeight',
        'get'
      ).mockReturnValue(0)
    }

    it('should keep the scroll range and create the scroll animation again when shown', () => {
      mockScrollTimelineSupport()
      render(
        <Table sticky stickyOffset="4rem">
          <BasicTable />
        </Table>
      )

      const tableElement = document.querySelector('table')
      const trElem = document.querySelector('tr')

      setSizes()
      simulateScroll(320)

      expect(trElem).toHaveAttribute('data-page-scroll')

      mockHiddenSizes()
      triggerResize()
      simulateScroll(400)

      expect(trElem).not.toHaveAttribute('data-page-scroll')
      expect(
        trElem.style.getPropertyValue('--table-scroll-start')
      ).toEqual('96px')
      expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
        '504px'
      )

      // The content above the table grew while it was hidden
      setSizes()
      vi.spyOn(tableElement, 'offsetTop', 'get').mockReturnValue(240)
      triggerResize()

      expect(trElem).toHaveAttribute('data-page-scroll')
      expect(
        trElem.style.getPropertyValue('--table-scroll-start')
      ).toEqual('176px')
      expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
        '584px'
      )
    })

    it('should keep the header inside the table when shown', () => {
      render(
        <Table sticky>
          <BasicTable />
        </Table>
      )

      const trElem = document.querySelector('tr')

      setSizes()
      simulateScroll(320)

      expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
        '160px'
      )

      mockHiddenSizes()
      triggerResize()

      // A scroll event can come before the resize observer
      setSizes()
      simulateScroll(700)

      // 480 - 72 (the header height) = 408
      expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
        '408px'
      )
    })

    it('should use the sticky offset when a table that was hidden from the start scrolls before the resize observer', () => {
      mockScrollTimelineSupport()
      render(
        <Table sticky stickyOffset="4rem">
          <BasicTable />
        </Table>
      )

      vi.runAllTimers() // run applyObservers, while the table has no height

      // Shown, and a scroll event comes before the resize observer
      setSizes()
      simulateScroll(320)

      const trElem = document.querySelector('tr')
      expect(trElem).toHaveAttribute('data-page-scroll')
      expect(
        trElem.style.getPropertyValue('--table-scroll-start')
      ).toEqual('96px')
    })

    it('should read the sizes again when shown and scrolled before the resize observer', () => {
      mockScrollTimelineSupport()
      render(
        <Table sticky stickyOffset="4rem">
          <BasicTable />
        </Table>
      )

      const tableElement = document.querySelector('table')
      const trElem = document.querySelector('tr')

      setSizes()
      simulateScroll(320)

      mockHiddenSizes()
      triggerResize()

      // Shown with a taller header and more content above, and a scroll event comes before the resize observer
      setSizes()
      vi.spyOn(tableElement, 'offsetTop', 'get').mockReturnValue(240)
      vi.spyOn(
        document.querySelector('th'),
        'offsetHeight',
        'get'
      ).mockReturnValue(96)
      simulateScroll(400)

      expect(trElem).toHaveAttribute('data-page-scroll')
      expect(
        trElem.style.getPropertyValue('--table-scroll-start')
      ).toEqual('176px')

      // 176 + 480 - 96 (the new header height) = 560
      expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
        '560px'
      )
    })

    it('should follow the scroll view when a table that was hidden from the start scrolls before the resize observer', () => {
      render(
        <Table.ScrollView style={{ maxHeight: '20rem' }}>
          <Table sticky>
            <BasicTable />
          </Table>
        </Table.ScrollView>
      )

      vi.runAllTimers() // run applyObservers, while the table has no height

      // Shown with a scrollbar, and a page scroll comes before the resize observer
      const scrollElem: HTMLElement =
        document.querySelector('.dnb-scroll-view')
      vi.spyOn(scrollElem, 'scrollHeight', 'get').mockReturnValue(1000)
      vi.spyOn(scrollElem, 'offsetHeight', 'get').mockReturnValue(320)
      setSizes()
      simulateScroll(0)

      simulateScroll(320, scrollElem)

      expect(
        document
          .querySelector('tr')
          .style.getPropertyValue('--table-offset')
      ).toEqual('320px')
    })

    it('should warn and not observe the table when the header row has no header cell', () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => null)

      render(
        <Table sticky="css-position">
          <thead>
            <Tr>
              <Td>Name</Td>
            </Tr>
          </thead>
          <tbody>
            <Tr>
              <Td>Row 1</Td>
            </Tr>
          </tbody>
        </Table>
      )

      vi.runAllTimers() // run applyObservers, while the table has no height

      expect(log).toHaveBeenCalledWith(
        expect.anything(),
        'Could not enable Sticky mode in table:',
        expect.any(String)
      )

      // The CSS still makes the header stick
      expect(document.querySelector('tr')).toHaveAttribute(
        'data-sticky',
        'css-position'
      )

      // Without observers, nothing can fail when the table is shown
      expect(triggerResize).toBeUndefined()

      log.mockRestore()
    })
  })

  it('should update the scroll range when the rows change without scrolling', () => {
    mockScrollTimelineSupport()
    let triggerResize: () => void
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          triggerResize = callback
        }
        observe() {
          /* noop */
        }
        disconnect() {
          /* noop */
        }
      }
    )

    render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const tableElement = document.querySelector('table')
    const trElem = document.querySelector('tr')

    setSizes()
    simulateScroll(320)

    expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
      '504px'
    )
    expect(trElem).toHaveAttribute('data-is-sticky')

    // The rows are removed, so only the header row is left
    vi.spyOn(tableElement, 'offsetHeight', 'get').mockReturnValue(72)
    triggerResize()

    expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
      '96px'
    )
    expect(trElem).not.toHaveAttribute('data-is-sticky')

    vi.spyOn(tableElement, 'offsetHeight', 'get').mockReturnValue(480)
    triggerResize()

    expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
      '504px'
    )
    expect(trElem).toHaveAttribute('data-is-sticky')
  })

  it('should change --table-scroll-sync on every scroll and resize while the header can be in view', () => {
    mockScrollTimelineSupport()
    let triggerResize: () => void
    const observed: Element[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          triggerResize = callback
        }
        observe(element: Element) {
          observed.push(element)
        }
        disconnect() {
          /* noop */
        }
      }
    )

    render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const tableElem = document.querySelector('table')
    const trElem = document.querySelector('tr')
    const getSync = () =>
      trElem.style.getPropertyValue('--table-scroll-sync')

    setSizes()
    simulateScroll(320)

    const initialSync = getSync()
    expect(initialSync).not.toEqual('')

    // WebKit can change the scroll range on any frame while the toolbar of Safari on iOS collapses
    simulateScroll(340)

    const scrolledSync = getSync()
    expect(scrolledSync).not.toEqual(initialSync)

    // The page grows without scrolling, also where the root element keeps the height of the viewport
    expect(observed).toEqual(
      expect.arrayContaining([
        tableElem.parentElement,
        document.documentElement,
      ])
    )
    triggerResize()

    const grownSync = getSync()
    expect(grownSync).not.toEqual(scrolledSync)

    window.dispatchEvent(new Event('resize'))

    expect(getSync()).not.toEqual(grownSync)
  })

  it('should end on a new --table-scroll-sync value after several changes in one frame', () => {
    mockScrollTimelineSupport()
    render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem = document.querySelector('tr')
    const values = new Set<string>()

    setSizes()

    // Like a resize of the window and of the visual viewport, a scroll and resize observers in the same frame
    for (let change = 0; change < 9; change++) {
      simulateScroll(320 + change)
      values.add(trElem.style.getPropertyValue('--table-scroll-sync'))
    }

    expect(values.size).toEqual(9)

    simulateScroll(330)

    expect(values).not.toContain(
      trElem.style.getPropertyValue('--table-scroll-sync')
    )
  })

  it('should not change --table-scroll-sync while the header is far from the viewport', () => {
    mockScrollTimelineSupport()
    render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem = document.querySelector('tr')
    const getSync = () =>
      trElem.style.getPropertyValue('--table-scroll-sync')

    setSizes()

    // The table starts 3000px down the page, more than a viewport height away
    vi.spyOn(
      document.querySelector('table'),
      'offsetTop',
      'get'
    ).mockReturnValue(3000)
    simulateScroll(0)

    expect(getSync()).toEqual('')

    simulateScroll(2600)

    const nearSync = getSync()
    expect(nearSync).not.toEqual('')

    // Far below the last row
    simulateScroll(3000 + 480 + window.innerHeight)

    expect(getSync()).toEqual(nearSync)
  })

  it('should neither observe the ancestors nor change --table-scroll-sync in browsers that update the scroll animation themselves', () => {
    mockScrollTimelineSupport()
    const vendor = vi
      .spyOn(navigator, 'vendor', 'get')
      .mockReturnValue('Google Inc.')
    const observed: Element[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(element: Element) {
          observed.push(element)
        }
        disconnect() {
          /* noop */
        }
      }
    )

    try {
      render(
        <Table sticky stickyOffset="4rem">
          <BasicTable />
        </Table>
      )

      const trElem = document.querySelector('tr')

      setSizes()
      simulateScroll(320)
      window.dispatchEvent(new Event('resize'))

      expect(trElem).toHaveAttribute('data-page-scroll')
      expect(trElem.style.getPropertyValue('--table-scroll-sync')).toEqual(
        ''
      )

      // These browsers adjust the scroll position when content above changes height,
      // and an observer on the ancestors would report a resize loop when other code changes the page height
      expect(observed).toEqual([document.querySelector('table')])
    } finally {
      vendor.mockRestore()
    }
  })

  it('should change --table-scroll-sync when the visual viewport changes height', () => {
    mockScrollTimelineSupport()
    const visualViewport = Object.assign(new EventTarget(), {
      height: 600,
    })
    vi.stubGlobal('visualViewport', visualViewport)

    render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem = document.querySelector('tr')
    const getSync = () =>
      trElem.style.getPropertyValue('--table-scroll-sync')

    setSizes()
    simulateScroll(320)

    const initialSync = getSync()
    expect(initialSync).not.toEqual('')

    // The visual viewport can change without a resize event on the window, as when the keyboard of iOS opens
    visualViewport.height = 300
    visualViewport.dispatchEvent(new Event('resize'))

    expect(getSync()).not.toEqual(initialSync)
  })

  it('should write the scroll range only when the row does not have it', () => {
    mockScrollTimelineSupport()
    render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const tableElem = document.querySelector('table')
    const trElem = document.querySelector('tr')
    const setProperty = vi.spyOn(trElem.style, 'setProperty')
    const getRangeWrites = () =>
      setProperty.mock.calls.filter(([name]) =>
        [
          '--table-scroll-start',
          '--table-scroll-end',
          '--table-scroll-distance',
        ].includes(name)
      ).length

    setSizes()
    expect(trElem.style.getPropertyValue('--table-scroll-start')).toEqual(
      '96px'
    )

    setProperty.mockClear()

    // The page grows below the table, so the scroll range stays the same
    for (let frame = 1; frame <= 30; frame++) {
      window.dispatchEvent(new Event('resize'))
    }

    expect(getRangeWrites()).toEqual(0)

    // Content above the table changes height, which moves the range, but keeps its distance
    vi.spyOn(tableElem, 'offsetTop', 'get').mockReturnValue(200)
    window.dispatchEvent(new Event('resize'))

    expect(getRangeWrites()).toEqual(2)
    expect(trElem.style.getPropertyValue('--table-scroll-start')).toEqual(
      '136px'
    )
    expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
      '544px'
    )
    expect(
      trElem.style.getPropertyValue('--table-scroll-distance')
    ).toEqual('408px')

    // A row without the range gets it, as a header row that React replaces has none
    trElem.style.removeProperty('--table-scroll-start')
    trElem.style.removeProperty('--table-scroll-end')
    trElem.style.removeProperty('--table-scroll-distance')
    window.dispatchEvent(new Event('resize'))

    expect(trElem.style.getPropertyValue('--table-scroll-start')).toEqual(
      '136px'
    )
    expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
      '544px'
    )
    expect(
      trElem.style.getPropertyValue('--table-scroll-distance')
    ).toEqual('408px')
  })

  it('should observe the ancestors only with the scroll timeline', () => {
    const observers: Array<{
      observed: Element[]
      disconnected: boolean
    }> = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        state = { observed: [] as Element[], disconnected: false }
        constructor() {
          observers.push(this.state)
        }
        observe(element: Element) {
          this.state.observed.push(element)
        }
        disconnect() {
          this.state.disconnected = true
        }
      }
    )
    const getObserved = () =>
      observers
        .filter(({ disconnected }) => !disconnected)
        .flatMap(({ observed }) => observed)

    const { rerender } = render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    setSizes()

    // Without the scroll timeline, the page height does not change the header
    expect(getObserved()).toEqual([document.querySelector('table')])

    rerender(
      <Table sticky="css-position" stickyOffset="4rem">
        <BasicTable />
      </Table>
    )
    setSizes()

    expect(getObserved()).toEqual([document.querySelector('table')])

    mockScrollTimelineSupport()
    rerender(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )
    setSizes()

    expect(getObserved()).toEqual(
      expect.arrayContaining([
        document.querySelector('table'),
        document.querySelector('table').parentElement,
        document.documentElement,
      ])
    )
  })

  it('should not read the page size while scrolling', () => {
    mockScrollTimelineSupport()
    const visualViewport = Object.assign(new EventTarget(), {
      height: 600,
    })
    const visualViewportHeight = vi.spyOn(visualViewport, 'height', 'get')
    vi.stubGlobal('visualViewport', visualViewport)
    const scrollHeight = vi.spyOn(
      document.documentElement,
      'scrollHeight',
      'get'
    )
    const clientHeight = vi.spyOn(
      document.documentElement,
      'clientHeight',
      'get'
    )

    try {
      render(
        <Table sticky stickyOffset="4rem">
          <BasicTable />
        </Table>
      )

      setSizes()
      window.dispatchEvent(new Event('resize'))

      scrollHeight.mockClear()
      clientHeight.mockClear()
      visualViewportHeight.mockClear()

      // In WebKit, these reads on scroll turn off scroll anchoring, so the rows jump when content above the table changes height
      simulateScroll(320)
      simulateScroll(340)

      expect(
        document
          .querySelector('tr')
          .style.getPropertyValue('--table-scroll-sync')
      ).not.toEqual('')
      expect(scrollHeight).not.toHaveBeenCalled()
      expect(clientHeight).not.toHaveBeenCalled()
      expect(visualViewportHeight).not.toHaveBeenCalled()
    } finally {
      scrollHeight.mockRestore()
      clientHeight.mockRestore()
    }
  })

  it('should not set --table-scroll-sync without scroll timeline support', () => {
    render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem = document.querySelector('tr')

    setSizes()
    simulateScroll(320)
    window.dispatchEvent(new Event('resize'))

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '224px'
    )
    expect(trElem.style.getPropertyValue('--table-scroll-sync')).toEqual(
      ''
    )
  })

  it('should keep the sticky state when the header row re-renders after the rows are reloaded', () => {
    mockScrollTimelineSupport()
    const ReloadTable = ({ rows }: { rows: Array<string> }) => (
      <Table sticky>
        <thead>
          <Tr>
            <Th>Name</Th>
          </Tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Tr key={row}>
              <Td>{row}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    )
    const rows = ['Row 1', 'Row 2']

    const { rerender } = render(<ReloadTable rows={rows} />)

    const trElem = document.querySelector('tr')
    const expectStickyState = () => {
      expect(trElem).toHaveAttribute('data-sticky', 'true')
      expect(trElem).toHaveAttribute('data-page-scroll')
      expect(trElem).toHaveAttribute('data-is-sticky')
    }

    setSizes()
    simulateScroll(320)

    expectStickyState()

    // The header row becomes the last row, so React replaces its classes
    rerender(<ReloadTable rows={[]} />)

    expect(trElem).toHaveClass('dnb-table__tr--last')
    expectStickyState()

    rerender(<ReloadTable rows={rows} />)

    expect(trElem).not.toHaveClass('dnb-table__tr--last')
    expectStickyState()
  })

  it('should check if .dnb-scroll-view has a vertical scrollbar and set shadow only, when css-position is used', () => {
    const { rerender } = render(
      <Table.ScrollView style={{ maxHeight: '4rem' }}>
        <Table sticky="css-position" stickyOffset="1rem">
          <BasicTable />
        </Table>
      </Table.ScrollView>
    )

    const trElem = document.querySelector('tr')
    const scrollElem: HTMLElement =
      document.querySelector('.dnb-scroll-view')

    // Make ScrollView have a scrollbar
    vi.spyOn(scrollElem, 'scrollHeight', 'get').mockReturnValue(120)
    vi.spyOn(scrollElem, 'offsetHeight', 'get').mockReturnValue(80)

    setSizes()

    simulateScroll(0, scrollElem)

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
    expect(trElem.style.getPropertyValue('--table-top')).toEqual('1rem')
    expect(trElem).not.toHaveAttribute('data-is-sticky')

    simulateScroll(32, scrollElem)

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
    expect(trElem).toHaveAttribute('data-is-sticky')

    rerender(
      <Table.ScrollView style={{ maxHeight: '4rem' }}>
        <Table sticky="css-position">
          <BasicTable />
        </Table>
      </Table.ScrollView>
    )

    simulateScroll(46, scrollElem)

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
    expect(trElem.style.getPropertyValue('--table-top')).toEqual('1rem')
  })

  it('should use Modal/Drawer .dnb-scroll-view', () => {
    mockScrollTimelineSupport()
    const { rerender } = render(
      <div className="dnb-modal__content">
        <div className="dnb-modal__header__bar">bar</div>
        <div className="dnb-scroll-view">
          <Table sticky>
            <BasicTable />
          </Table>
        </div>
      </div>
    )

    const tableElement = document.querySelector('table')
    const trElem = document.querySelector('tr')
    const barElem: HTMLElement = document.querySelector(
      '.dnb-modal__header__bar'
    )
    const scrollElem: HTMLElement =
      document.querySelector('.dnb-scroll-view')

    vi.spyOn(barElem, 'offsetHeight', 'get').mockReturnValue(40)

    setSizes()

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')

    simulateScroll(0, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')

    // Should set correct value (320-(160-40)=200)
    simulateScroll(320, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '200px'
    )

    simulateScroll(0, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')

    // Should set correct value (300-(160-40)=180)
    simulateScroll(300, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '180px'
    )

    // Should stop at the last row (480-72=408)
    simulateScroll(3000, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '408px'
    )

    // change the table offset
    vi.spyOn(tableElement, 'offsetTop', 'get').mockReturnValue(80)
    fireEvent.resize(window)

    // Should set correct value (320-(80-40)=280)
    simulateScroll(320, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '280px'
    )

    rerender(
      <div className="dnb-modal__content">
        <div className="dnb-modal__header__bar">bar</div>
        <div className="dnb-scroll-view">
          <Table sticky stickyOffset="4rem">
            <BasicTable />
          </Table>
        </div>
      </div>
    )

    setSizes()

    // Should set correct value (320-(160-64)=224)
    simulateScroll(320, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '224px'
    )

    rerender(
      <div className="dnb-modal__content">
        <div className="dnb-modal__header__bar">bar</div>
        <div className="dnb-scroll-view">
          <Table sticky>
            <BasicTable />
          </Table>
        </div>
      </div>
    )

    setSizes()

    // Should set correct value (320-(160-40)=200)
    simulateScroll(320, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '200px'
    )
  })

  it('should stick to the top of a scroll view with a scrollbar, since stickyOffset is meant for a page header', () => {
    render(
      <Table.ScrollView style={{ maxHeight: '20rem' }}>
        <Table sticky stickyOffset="3.5rem">
          <BasicTable />
        </Table>
      </Table.ScrollView>
    )

    const trElem: HTMLElement = document.querySelector('tr')
    const scrollElem: HTMLElement =
      document.querySelector('.dnb-scroll-view')

    vi.spyOn(scrollElem, 'scrollHeight', 'get').mockReturnValue(1000)
    vi.spyOn(scrollElem, 'offsetHeight', 'get').mockReturnValue(320)

    setSizes()

    simulateScroll(320, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '320px'
    )
  })

  it('should follow the scroll view when a scrollbar appears on resize', () => {
    mockScrollTimelineSupport()
    render(
      <Table.ScrollView>
        <Table sticky>
          <BasicTable />
        </Table>
      </Table.ScrollView>
    )

    const trElem: HTMLElement = document.querySelector('tr')
    const scrollElem: HTMLElement =
      document.querySelector('.dnb-scroll-view')

    vi.spyOn(scrollElem, 'scrollHeight', 'get').mockReturnValue(100)
    vi.spyOn(scrollElem, 'offsetHeight', 'get').mockReturnValue(100)

    setSizes()

    // the scroll view overflows first after a resize
    expect(trElem).toHaveAttribute('data-page-scroll')
    vi.spyOn(scrollElem, 'scrollHeight', 'get').mockReturnValue(1000)
    fireEvent.resize(window)
    expect(trElem).not.toHaveAttribute('data-page-scroll')
    expect(trElem).not.toHaveAttribute('style', /--table-scroll-/)

    simulateScroll(320, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '320px'
    )
  })

  it('should keep the scroll mode while the scroll view is hidden without height', () => {
    mockScrollTimelineSupport()
    render(
      <Table.ScrollView>
        <Table sticky>
          <BasicTable />
        </Table>
      </Table.ScrollView>
    )

    const trElem: HTMLElement = document.querySelector('tr')
    const scrollElem: HTMLElement =
      document.querySelector('.dnb-scroll-view')

    vi.spyOn(scrollElem, 'scrollHeight', 'get').mockReturnValue(480)
    const offsetHeight = vi
      .spyOn(scrollElem, 'offsetHeight', 'get')
      .mockReturnValue(480)

    setSizes()

    expect(trElem).toHaveAttribute('data-page-scroll')

    // Like a closed tab of Tabs with keepInDOM, which has no height, while its rows keep theirs.
    // Observers inside a closed tab do not report when it opens again, so nothing would switch back.
    offsetHeight.mockReturnValue(0)
    fireEvent.resize(window)

    expect(trElem).toHaveAttribute('data-page-scroll')
    expect(trElem.style.getPropertyValue('--table-scroll-start')).toEqual(
      '160px'
    )

    // A scroll view with a scrollbar, like one with a max-height, keeps scrolling itself
    offsetHeight.mockReturnValue(100)
    fireEvent.resize(window)

    expect(trElem).not.toHaveAttribute('data-page-scroll')

    offsetHeight.mockReturnValue(0)
    fireEvent.resize(window)

    expect(trElem).not.toHaveAttribute('data-page-scroll')
  })

  it('should keep the header inside the table when the rows shrink while scrolled', () => {
    let triggerResize: () => void
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          triggerResize = callback
        }
        observe() {
          /* noop */
        }
        disconnect() {
          /* noop */
        }
      }
    )

    render(
      <Table.ScrollView>
        <Table sticky>
          <BasicTable />
        </Table>
      </Table.ScrollView>
    )

    const tableElement = document.querySelector('table')
    const trElem: HTMLElement = document.querySelector('tr')
    const scrollElem: HTMLElement =
      document.querySelector('.dnb-scroll-view')

    vi.spyOn(scrollElem, 'scrollHeight', 'get').mockReturnValue(1000)
    vi.spyOn(scrollElem, 'offsetHeight', 'get').mockReturnValue(100)

    setSizes()
    simulateScroll(320, scrollElem)

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '320px'
    )

    // The rows shrink before the scroll position is updated
    vi.spyOn(tableElement, 'offsetHeight', 'get').mockReturnValue(200)
    triggerResize()

    // 200 - 72 (the header height) = 128
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '128px'
    )
    expect(trElem).not.toHaveAttribute('data-is-sticky')

    // Jumping straight to the top from below the table
    simulateScroll(0, scrollElem)

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
  })

  it.each([false, true])(
    'should use document scrolling when the scrollbar disappears with timeline support=%s',
    (supportsTimeline) => {
      mockScrollTimelineSupport(supportsTimeline)
      render(
        <Table.ScrollView>
          <Table sticky>
            <BasicTable />
          </Table>
        </Table.ScrollView>
      )

      const trElem: HTMLElement = document.querySelector('tr')
      const scrollElem: HTMLElement =
        document.querySelector('.dnb-scroll-view')

      vi.spyOn(scrollElem, 'scrollHeight', 'get').mockReturnValue(1000)
      vi.spyOn(scrollElem, 'offsetHeight', 'get').mockReturnValue(100)

      setSizes()

      simulateScroll(320, scrollElem)
      expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
        '320px'
      )

      // the scroll view stops overflowing, so the page scrolls instead
      simulateScroll(320)
      vi.spyOn(scrollElem, 'scrollHeight', 'get').mockReturnValue(100)
      fireEvent.resize(window)
      expect(trElem).toHaveAttribute('data-page-scroll')
      expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
        supportsTimeline ? '' : '160px'
      )

      simulateScroll(320)
      expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
        supportsTimeline ? '' : '160px'
      )
    }
  )

  it('should stop listening on the scroll view when unmounted', () => {
    const { unmount } = render(
      <div className="dnb-modal__content">
        <div className="dnb-modal__header__bar">bar</div>
        <div className="dnb-scroll-view">
          <Table sticky>
            <BasicTable />
          </Table>
        </div>
      </div>
    )

    const trElem: HTMLElement = document.querySelector('tr')
    const barElem: HTMLElement = document.querySelector(
      '.dnb-modal__header__bar'
    )
    const scrollElem: HTMLElement =
      document.querySelector('.dnb-scroll-view')

    vi.spyOn(barElem, 'offsetHeight', 'get').mockReturnValue(40)

    setSizes()

    simulateScroll(320, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '200px'
    )

    unmount()
    trElem.style.removeProperty('--table-offset')

    simulateScroll(320, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
  })

  it('should reset the header row when sticky is disabled', () => {
    const { rerender } = render(
      <Table sticky>
        <BasicTable />
      </Table>
    )

    const trElem: HTMLElement = document.querySelector('tr')

    setSizes()

    simulateScroll(320)

    expect(trElem).toHaveAttribute('data-sticky', 'true')
    expect(trElem).toHaveAttribute('data-is-sticky')
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '160px'
    )

    rerender(
      <Table>
        <BasicTable />
      </Table>
    )

    expect(trElem).not.toHaveAttribute('data-sticky')
    expect(trElem).not.toHaveAttribute('data-is-sticky')
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
    expect(trElem).not.toHaveAttribute('data-page-scroll')
    expect(trElem).not.toHaveAttribute('style', /--table-scroll-/)

    // the header should no longer follow the scroll
    simulateScroll(480)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
  })

  it('should remove the css-position state when switching to the transform mode', () => {
    const { rerender } = render(
      <Table sticky="css-position" stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem: HTMLElement = document.querySelector('tr')

    setSizes()

    expect(trElem).toHaveAttribute('data-sticky', 'css-position')
    expect(trElem.style.getPropertyValue('--table-top')).toEqual('4rem')

    rerender(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    setSizes()

    expect(trElem).toHaveAttribute('data-sticky', 'true')
    expect(trElem.style.getPropertyValue('--table-top')).toEqual('')
  })

  it('should remove the transform state when switching to the css-position mode', () => {
    const { rerender } = render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem: HTMLElement = document.querySelector('tr')

    setSizes()

    simulateScroll(320)

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '224px'
    )

    rerender(
      <Table sticky="css-position" stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    setSizes()

    // the transform would otherwise stack on top of the "top" offset
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
    expect(trElem.style.getPropertyValue('--table-top')).toEqual('4rem')
    expect(trElem).not.toHaveAttribute('data-page-scroll')
    expect(trElem).not.toHaveAttribute('style', /--table-scroll-/)

    simulateScroll(480)

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
  })
})

describe('Table aria', () => {
  it('should validate', async () => {
    const Component = render(
      <Table sticky="css-position">
        <BasicTable />
      </Table>
    )
    expect(await axeComponent(Component)).toHaveNoViolations()
  })
})
