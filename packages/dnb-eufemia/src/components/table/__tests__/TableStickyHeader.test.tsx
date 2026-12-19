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

  it('should make the header row sticky when React replaces it', async () => {
    mockScrollTimelineSupport()
    const EditTable = ({
      headKey,
      rowKey,
    }: {
      headKey: string
      rowKey: string
    }) => (
      <Table sticky>
        <thead key={headKey}>
          <Tr key={rowKey}>
            <Th>Name</Th>
          </Tr>
        </thead>
        <tbody>
          <Tr>
            <Td>Row 1</Td>
          </Tr>
        </tbody>
      </Table>
    )

    const { rerender } = render(<EditTable headKey="a" rowKey="a" />)

    setSizes()
    simulateScroll(320)

    expect(document.querySelector('tr')).toHaveAttribute('data-is-sticky')

    // A new key makes React replace the header, without a resize or scroll event
    const expectNewStickyRow = async (
      previousTrElem: HTMLTableRowElement
    ) => {
      vi.spyOn(
        document.querySelector('th'),
        'offsetHeight',
        'get'
      ).mockReturnValue(72)

      await Promise.resolve() // let the mutation observer run

      const trElem = document.querySelector('tr')
      expect(trElem).not.toBe(previousTrElem)
      expect(trElem).toHaveAttribute('data-sticky', 'true')
      expect(trElem).toHaveAttribute('data-page-scroll')
      expect(trElem).toHaveAttribute('data-is-sticky')
      expect(trElem.style.getPropertyValue('--table-scroll-end')).toEqual(
        '568px'
      )
    }

    let previousTrElem = document.querySelector('tr')
    rerender(<EditTable headKey="b" rowKey="a" />)
    await expectNewStickyRow(previousTrElem)

    // Then only the row inside the new thead
    previousTrElem = document.querySelector('tr')
    rerender(<EditTable headKey="b" rowKey="b" />)
    await expectNewStickyRow(previousTrElem)
  })

  it('should stop the header at the last row when React replaces the first header cell', () => {
    const SelectableTable = ({ selectable }: { selectable: boolean }) => (
      <Table sticky>
        <thead>
          <Tr>
            {selectable && <Th>Select</Th>}
            <Th>Name</Th>
          </Tr>
        </thead>
        <tbody>
          <Tr>
            {selectable && <Td>Checkbox</Td>}
            <Td>Row 1</Td>
          </Tr>
        </tbody>
      </Table>
    )

    const { rerender } = render(<SelectableTable selectable />)

    const trElem = document.querySelector('tr')
    const previousThElem = document.querySelector('th')

    setSizes()

    // The first column is removed, e.g. when leaving a selection mode
    rerender(<SelectableTable selectable={false} />)

    // Like in browsers, the removed cell has no height, while the row keeps its height
    vi.spyOn(previousThElem, 'offsetHeight', 'get').mockReturnValue(0)
    vi.spyOn(trElem, 'offsetHeight', 'get').mockReturnValue(72)
    fireEvent.resize(window)
    simulateScroll(700)

    // 480 - 72 (the header height) = 408
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '408px'
    )
  })

  it('should use the height of a new first header cell that spans several rows', () => {
    const GroupedTable = ({ spanned }: { spanned: boolean }) => (
      <Table sticky>
        <thead>
          <Tr>
            <Th
              key={spanned ? 'spanned' : 'single'}
              rowSpan={spanned ? 2 : 1}
            >
              Name
            </Th>
            <Th>Amount</Th>
          </Tr>
        </thead>
        <tbody>
          <Tr>
            <Td>Row 1</Td>
          </Tr>
        </tbody>
      </Table>
    )

    const { rerender } = render(<GroupedTable spanned={false} />)

    const trElem = document.querySelector('tr')
    const previousThElem = document.querySelector('th')

    setSizes()

    // React replaces only the first cell, with one that spans two rows
    rerender(<GroupedTable spanned />)
    expect(document.querySelector('th')).not.toBe(previousThElem)

    vi.spyOn(previousThElem, 'offsetHeight', 'get').mockReturnValue(0)
    vi.spyOn(
      document.querySelector('th'),
      'offsetHeight',
      'get'
    ).mockReturnValue(120)
    vi.spyOn(trElem, 'offsetHeight', 'get').mockReturnValue(72)
    fireEvent.resize(window)
    simulateScroll(700)

    // 480 - 120 (the height of the spanning cell) = 360
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '360px'
    )
  })

  it('should update the header height when React replaces only the first header cell', async () => {
    const GroupedTable = ({ spanned }: { spanned: boolean }) => (
      <Table sticky>
        <thead>
          <Tr>
            <Th
              key={spanned ? 'spanned' : 'single'}
              rowSpan={spanned ? 2 : 1}
            >
              Name
            </Th>
            <Th>Amount</Th>
          </Tr>
        </thead>
        <tbody>
          <Tr>
            <Td>Row 1</Td>
          </Tr>
        </tbody>
      </Table>
    )

    const { rerender } = render(<GroupedTable spanned={false} />)

    const trElem = document.querySelector('tr')

    setSizes()

    // The table keeps its height, so no resize event shows the new cell
    rerender(<GroupedTable spanned />)
    vi.spyOn(
      document.querySelector('th'),
      'offsetHeight',
      'get'
    ).mockReturnValue(120)

    await Promise.resolve() // let the mutation observer run

    simulateScroll(700)

    // 480 - 120 (the height of the spanning cell) = 360
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '360px'
    )
  })

  it('should stop the header at the last row when its first cell is hidden', () => {
    render(
      <Table sticky>
        <BasicTable />
      </Table>
    )

    const trElem = document.querySelector('tr')

    setSizes()

    // Like in browsers, a first column hidden with CSS, e.g. on small screens, has no height, unlike the row
    vi.spyOn(
      document.querySelector('th'),
      'offsetHeight',
      'get'
    ).mockReturnValue(0)
    vi.spyOn(trElem, 'offsetHeight', 'get').mockReturnValue(72)
    fireEvent.resize(window)
    simulateScroll(700)

    // 480 - 72 (the header height) = 408
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '408px'
    )
  })

  it('should reset the previous header row when a row is inserted above it', () => {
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

    const GroupTable = ({ grouped }: { grouped: boolean }) => (
      <Table sticky>
        <thead>
          {grouped && (
            <Tr key="group">
              <Th>Group</Th>
            </Tr>
          )}
          <Tr key="header">
            <Th>Name</Th>
          </Tr>
        </thead>
        <tbody>
          <Tr>
            <Td>Row 1</Td>
          </Tr>
        </tbody>
      </Table>
    )

    const { rerender } = render(<GroupTable grouped={false} />)

    const previousTrElem = document.querySelector('tr')

    setSizes()
    simulateScroll(320)

    expect(previousTrElem).toHaveAttribute('data-is-sticky')
    expect(
      previousTrElem.style.getPropertyValue('--table-offset')
    ).toEqual('160px')

    // A group row is added above the header row
    rerender(<GroupTable grouped />)

    // The group row is lower than the header row, which keeps its height
    vi.spyOn(
      document.querySelector('th'),
      'offsetHeight',
      'get'
    ).mockReturnValue(40)
    vi.spyOn(
      document.querySelector('tr'),
      'offsetHeight',
      'get'
    ).mockReturnValue(40)
    triggerResize()

    const trElem = document.querySelector('tr')
    expect(trElem).not.toBe(previousTrElem)
    expect(trElem).toHaveAttribute('data-sticky', 'true')
    expect(trElem).toHaveAttribute('data-is-sticky')
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '160px'
    )

    expect(previousTrElem.isConnected).toBe(true)
    expect(previousTrElem).not.toHaveAttribute('data-sticky')
    expect(previousTrElem).not.toHaveAttribute('data-page-scroll')
    expect(previousTrElem).not.toHaveAttribute('data-is-sticky')
    expect(
      previousTrElem.style.getPropertyValue('--table-offset')
    ).toEqual('')

    // The new header row stops at the last row with its own height: 480 - 40 = 440
    simulateScroll(700)
    expect(trElem.style.getPropertyValue('--table-offset')).toEqual(
      '440px'
    )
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
