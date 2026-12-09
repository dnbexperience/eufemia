import { fireEvent, render, screen } from '@testing-library/react'
import { axeComponent } from '../../../core/test-utils/testSetup'
import Table, { Td, Th, Tr } from '../Table'
import { pageStickyHeader } from '../TableStickyHeader'
import { BasicTable } from './TableMocks'

describe('Table sticky header', () => {
  const setSizes = async () => {
    const tableElement = document.querySelector('table')
    vi.spyOn(tableElement, 'offsetHeight', 'get').mockReturnValue(480)
    vi.spyOn(tableElement, 'offsetTop', 'get').mockReturnValue(160)

    const thElement = document.querySelector('th')
    vi.spyOn(thElement, 'offsetHeight', 'get').mockReturnValue(72)

    await vi.dynamicImportSettled()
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

  it('should set the css-position mode', async () => {
    render(
      <Table sticky="css-position">
        <BasicTable />
      </Table>
    )

    await setSizes()

    expect(document.querySelector('tr')).toHaveAttribute(
      'data-sticky',
      'css-position'
    )
  })

  it('should set/remove data-is-sticky when interacting', async () => {
    render(
      <Table sticky>
        <BasicTable />
      </Table>
    )

    await setSizes()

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

  it('should set data-is-at-end while the header stays at the last row', async () => {
    render(
      <Table sticky>
        <BasicTable />
      </Table>
    )

    await setSizes()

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

  it('should not set data-is-at-end when the header is the only row', async () => {
    render(
      <Table sticky>
        <BasicTable />
      </Table>
    )

    await setSizes()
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

  it('should set --table-top with given stickyOffset when sticky="css-position"', async () => {
    const { rerender } = render(
      <Table sticky="css-position" stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const thElement = document.querySelector('th')
    const trElem = document.querySelector('tr')

    vi.spyOn(thElement, 'offsetHeight', 'get').mockReturnValue(72)

    await setSizes()

    expect(trElem.style.getPropertyValue('--table-top')).toEqual('4rem')

    // stickyOffset should support pixels as well
    rerender(
      <Table sticky="css-position" stickyOffset={64}>
        <BasicTable />
      </Table>
    )

    await setSizes()

    expect(trElem.style.getPropertyValue('--table-top')).toEqual('4rem')
  })

  it('should set --table-offset on scroll', async () => {
    const { rerender } = render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const tableElement = document.querySelector('table')
    const trElem = document.querySelector('tr')

    await setSizes()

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

    await setSizes()

    // Should set correct value (320-160=160)
    simulateScroll(320)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '160px'
    )
  })

  it.each([true, pageStickyHeader])(
    'keeps the header stuck when the offset changes with sticky=%s',
    async (sticky) => {
      const { rerender } = render(
        <Table sticky={sticky} stickyOffset="4rem">
          <BasicTable />
        </Table>
      )

      await setSizes()
      simulateScroll(320)

      const header =
        document.querySelector<HTMLTableRowElement>('thead tr')
      expect(header.style.getPropertyValue('--table-offset')).toBe('224px')

      rerender(
        <Table sticky={sticky} stickyOffset="2rem">
          <BasicTable />
        </Table>
      )

      expect(header).toHaveAttribute('data-is-sticky')
      expect(header.style.getPropertyValue('--table-offset')).toBe('192px')
    }
  )

  it.each([
    [true, true, ''],
    [true, false, '224px'],
    [false, true, '224px'],
  ])(
    'should skip offset writes only with timeline=%s and range=%s support',
    async (timeline, range, expectedOffset) => {
      mockScrollTimelineSupport(timeline, range)
      render(
        <Table sticky stickyOffset="4rem">
          <BasicTable />
        </Table>
      )

      const trElem = document.querySelector('tr')
      await setSizes()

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
    async (supportsTimeline) => {
      mockScrollTimelineSupport(supportsTimeline)
      render(
        <Table sticky stickyOffset="4rem">
          <BasicTable />
        </Table>
      )

      const tableElement = document.querySelector('table')
      const trElem = document.querySelector('tr')

      await setSizes()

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

  it('should update the scroll range when the rows change without scrolling', async () => {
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

    await setSizes()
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

  it('should change --table-scroll-sync on every scroll and resize while the header can be in view', async () => {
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

    await setSizes()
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

  it('should end on a new --table-scroll-sync value after several changes in one frame', async () => {
    mockScrollTimelineSupport()
    render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem = document.querySelector('tr')
    const values = new Set<string>()

    await setSizes()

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

  it('should not change --table-scroll-sync while the header is far from the viewport', async () => {
    mockScrollTimelineSupport()
    render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem = document.querySelector('tr')
    const getSync = () =>
      trElem.style.getPropertyValue('--table-scroll-sync')

    await setSizes()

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

  it('should neither observe the ancestors nor change --table-scroll-sync in browsers that update the scroll animation themselves', async () => {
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

      await setSizes()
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

  it('should change --table-scroll-sync when the visual viewport changes height', async () => {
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

    await setSizes()
    simulateScroll(320)

    const initialSync = getSync()
    expect(initialSync).not.toEqual('')

    // The visual viewport can change without a resize event on the window, as when the keyboard of iOS opens
    visualViewport.height = 300
    visualViewport.dispatchEvent(new Event('resize'))

    expect(getSync()).not.toEqual(initialSync)
  })

  it('should write the scroll range only when the row does not have it', async () => {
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

    await setSizes()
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

  it('should observe the ancestors only with the scroll timeline', async () => {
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

    await setSizes()

    // Without the scroll timeline, the page height does not change the header
    expect(getObserved()).toEqual([document.querySelector('table')])

    rerender(
      <Table sticky="css-position" stickyOffset="4rem">
        <BasicTable />
      </Table>
    )
    await setSizes()

    expect(getObserved()).toEqual([document.querySelector('table')])

    mockScrollTimelineSupport()
    rerender(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )
    await setSizes()

    expect(getObserved()).toEqual(
      expect.arrayContaining([
        document.querySelector('table'),
        document.querySelector('table').parentElement,
        document.documentElement,
      ])
    )
  })

  it('should not read the page size while scrolling', async () => {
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

      await setSizes()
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

  it('should not set --table-scroll-sync without scroll timeline support', async () => {
    render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem = document.querySelector('tr')

    await setSizes()
    simulateScroll(320)
    window.dispatchEvent(new Event('resize'))

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '224px'
    )
    expect(trElem.style.getPropertyValue('--table-scroll-sync')).toEqual(
      ''
    )
  })

  it('should keep the sticky state when the header row re-renders after the rows are reloaded', async () => {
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

    await setSizes()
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

  it('should check if .dnb-scroll-view has a vertical scrollbar and set shadow only, when css-position is used', async () => {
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

    await setSizes()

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

    expect(trElem.style.getPropertyValue('--table-top')).toEqual('0rem')

    simulateScroll(46, scrollElem)

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
    expect(trElem).toHaveAttribute('data-is-sticky')
  })

  it('should use Modal/Drawer .dnb-scroll-view', async () => {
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

    await setSizes()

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

    // The table is still at 80px and the scroll view is still at 320px.
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '304px'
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

    // Removing the explicit offset restores the modal header height.
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '280px'
    )
  })

  it('should follow the scroll view when a scrollbar appears on resize', async () => {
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

    await setSizes()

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

  it('should keep the scroll mode while the scroll view is hidden without height', async () => {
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

    await setSizes()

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

  it('should keep the header inside the table when the rows shrink while scrolled', async () => {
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

    await setSizes()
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
    async (supportsTimeline) => {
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

      await setSizes()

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

  it('should stop listening on the scroll view when unmounted', async () => {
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

    await setSizes()

    simulateScroll(320, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '200px'
    )

    unmount()
    trElem.style.removeProperty('--table-offset')

    simulateScroll(320, scrollElem)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual('')
  })

  it.each([true, pageStickyHeader])(
    'resets the header row when sticky=%s is disabled',
    async (sticky) => {
      const { rerender } = render(
        <Table sticky={sticky}>
          <BasicTable />
        </Table>
      )

      const trElem: HTMLElement = document.querySelector('tr')

      await setSizes()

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
    }
  )

  it('does not initialize the legacy mode after switching to the imported setup', async () => {
    const { rerender } = render(
      <Table sticky="css-position">
        <BasicTable />
      </Table>
    )
    const table = document.querySelector('table')

    rerender(
      <Table sticky={pageStickyHeader} stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    await setSizes()

    expect(document.querySelector('table')).toBe(table)
    const header = table.querySelector<HTMLTableRowElement>('thead tr')
    expect(header).toHaveAttribute('data-sticky', 'true')
    expect(header.style.getPropertyValue('--table-scroll-start')).toBe(
      '96px'
    )
    expect(header.style.getPropertyValue('--table-top')).toBe('')
  })

  it('should remove the css-position state when switching to the transform mode', async () => {
    const { rerender } = render(
      <Table sticky="css-position" stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem: HTMLElement = document.querySelector('tr')

    await setSizes()

    expect(trElem).toHaveAttribute('data-sticky', 'css-position')
    expect(trElem.style.getPropertyValue('--table-top')).toEqual('4rem')

    rerender(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    await setSizes()

    expect(trElem).toHaveAttribute('data-sticky', 'true')
    expect(trElem.style.getPropertyValue('--table-top')).toEqual('')
  })

  it('should remove the transform state when switching to the css-position mode', async () => {
    const { rerender } = render(
      <Table sticky stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    const trElem: HTMLElement = document.querySelector('tr')

    await setSizes()

    simulateScroll(320)

    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '224px'
    )

    rerender(
      <Table sticky="css-position" stickyOffset="4rem">
        <BasicTable />
      </Table>
    )

    await setSizes()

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
