import type { CSSProperties } from 'react'
import { fireEvent, render } from '@testing-library/react'
import Table, { Td, Th, Tr } from '../Table'
import type { TableAllProps } from '../Table'

const StickyColumnTable = ({
  overflowX = 'auto',
  ...props
}: Partial<TableAllProps> & {
  overflowX?: CSSProperties['overflowX']
}) => (
  <div id="scroll-container" style={{ overflowX }}>
    <Table {...props}>
      <thead>
        <Tr>
          <Th colSpan={2}>Group</Th>
          <Th>Actions</Th>
        </Tr>
        <Tr>
          <Th>Name</Th>
          <Th>Value</Th>
          <Th>Edit</Th>
        </Tr>
      </thead>
      <tbody>
        <Tr>
          <Td>Row</Td>
          <Td>
            <button>Wide</button>
          </Td>
          <Td>Edit</Td>
        </Tr>
      </tbody>
    </Table>
  </div>
)

describe('useStickyColumn', () => {
  let triggerResize: () => void

  const getScrollContainer = () =>
    document.querySelector<HTMLElement>('#scroll-container')

  const getColumnWidth = () =>
    getScrollContainer().style.getPropertyValue(
      '--table-sticky-column-width'
    )

  const simulateScroll = (scrollLeft: number) => {
    const element = getScrollContainer()
    element.scrollLeft = scrollLeft
    fireEvent.scroll(element)
  }

  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          triggerResize = callback
        }
        observe() {
          /* noop */
        }
        unobserve() {
          /* noop */
        }
        disconnect() {
          /* noop */
        }
      }
    )

    // Cells spanning several columns are wider than the sticky column
    vi.spyOn(
      HTMLElement.prototype,
      'offsetWidth',
      'get'
    ).mockImplementation(function (this: HTMLTableCellElement) {
      return this.colSpan > 1 ? 300 : 120
    })
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(500)
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it.each(['first', 'last'] as const)(
    'should set the class for the %s column',
    (stickyColumn) => {
      render(<StickyColumnTable stickyColumn={stickyColumn} />)

      const tableElement = document.querySelector('table')
      expect(tableElement).toHaveClass(
        `dnb-table--sticky-column-${stickyColumn}`
      )
      expect(tableElement).not.toHaveAttribute('stickyColumn')
    }
  )

  it.each(['first', 'last'] as const)(
    'should mark the scroll container with the width of the %s column, so focused elements are not scrolled underneath it',
    (stickyColumn) => {
      render(<StickyColumnTable stickyColumn={stickyColumn} />)

      expect(getScrollContainer()).toHaveAttribute(
        'data-table-sticky-column',
        stickyColumn
      )
      expect(getColumnWidth()).toBe('120px')
    }
  )

  it('should set the visible width for the sticky header shadow', () => {
    render(<StickyColumnTable stickyColumn="first" />)

    const tableElement = document.querySelector('table')
    expect(
      tableElement.style.getPropertyValue(
        '--table-sticky-column-viewport-width'
      )
    ).toBe('300px')

    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(250)
    triggerResize()

    expect(
      tableElement.style.getPropertyValue(
        '--table-sticky-column-viewport-width'
      )
    ).toBe('250px')
  })

  it('should update the column width when it changes', () => {
    render(<StickyColumnTable stickyColumn="first" />)

    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(
      140
    )
    triggerResize()

    expect(getColumnWidth()).toBe('140px')
  })

  it('should stop sticking while less than 8rem is left for the other columns', () => {
    render(<StickyColumnTable stickyColumn="first" />)

    const tableElement = document.querySelector('table')
    simulateScroll(100)
    expect(tableElement).not.toHaveAttribute('data-sticky-column-disabled')
    expect(tableElement).toHaveAttribute('data-sticky-column-overlap')

    // 120px column + 127px for the other columns
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(247)
    triggerResize()

    expect(tableElement).toHaveAttribute('data-sticky-column-disabled')
    expect(tableElement).not.toHaveAttribute('data-sticky-column-overlap')
    expect(getScrollContainer()).not.toHaveAttribute(
      'data-table-sticky-column'
    )

    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(248)
    triggerResize()

    expect(tableElement).not.toHaveAttribute('data-sticky-column-disabled')
    expect(tableElement).toHaveAttribute('data-sticky-column-overlap')
    expect(getScrollContainer()).toHaveAttribute(
      'data-table-sticky-column',
      'first'
    )
  })

  // E.g. a name column with logos on a phone
  it('should keep sticking while the column is wider than half of the visible width, as long as there is room for the other columns', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(
      228
    )
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(388)
    render(<StickyColumnTable stickyColumn="first" />)

    expect(document.querySelector('table')).not.toHaveAttribute(
      'data-sticky-column-disabled'
    )
  })

  it('should leave more room for the other columns with a larger root font size', () => {
    document.documentElement.style.fontSize = '20px'
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(270)
    render(<StickyColumnTable stickyColumn="first" />)

    // 120px column + 150px, which is less than 8rem of 20px
    expect(document.querySelector('table')).toHaveAttribute(
      'data-sticky-column-disabled'
    )

    document.documentElement.style.fontSize = ''
  })

  it('should set data-sticky-column-overlap while columns are scrolled underneath the first column', () => {
    render(<StickyColumnTable stickyColumn="first" />)

    const tableElement = document.querySelector('table')
    expect(tableElement).not.toHaveAttribute('data-sticky-column-overlap')

    simulateScroll(100)
    expect(tableElement).toHaveAttribute('data-sticky-column-overlap')

    simulateScroll(0)
    expect(tableElement).not.toHaveAttribute('data-sticky-column-overlap')
  })

  it('should set data-sticky-column-overlap while columns are scrolled underneath the last column', () => {
    render(<StickyColumnTable stickyColumn="last" />)

    const tableElement = document.querySelector('table')
    expect(tableElement).toHaveAttribute('data-sticky-column-overlap')

    simulateScroll(200)
    expect(tableElement).not.toHaveAttribute('data-sticky-column-overlap')

    simulateScroll(150)
    expect(tableElement).toHaveAttribute('data-sticky-column-overlap')
  })

  describe('when a focused element is scrolled into view after the focus', () => {
    const view = { left: 0, right: 300 }
    const stickyCell = { left: 10, right: 130 }
    const hidden = { left: 400, right: 600 }
    let buttonRect: { left: number; right: number }

    // The first part of the button is outside the view, the rest is next to the sticky column
    const partlyUnderneath = { left: 5, right: 205 }

    const nextFrames = () =>
      new Promise((resolve) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(resolve)
        })
      })

    const wait = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms))

    const renderAndFocus = async () => {
      buttonRect = hidden
      vi.spyOn(
        Element.prototype,
        'getBoundingClientRect'
      ).mockImplementation(function (this: Element) {
        const rect =
          this.tagName === 'BUTTON'
            ? buttonRect
            : this.id === 'scroll-container'
              ? view
              : stickyCell
        return { ...rect, top: 0, bottom: 20 } as DOMRect
      })

      render(<StickyColumnTable stickyColumn="first" />)

      const scrollTo = vi.fn()
      getScrollContainer().scrollTo = scrollTo

      const button = document.querySelector('button')
      vi.spyOn(button, 'matches').mockImplementation(
        (selector) => selector === ':focus-visible'
      )
      button.focus()

      // Once "useStickyColumn" has found the button hidden
      await nextFrames()

      return scrollTo
    }

    const scrollButtonIntoView = async () => {
      buttonRect = partlyUnderneath
      simulateScroll(200)
      await nextFrames()
    }

    it('should move the element clear of the sticky column', async () => {
      const scrollTo = await renderAndFocus()

      await scrollButtonIntoView()

      expect(scrollTo).toHaveBeenCalledTimes(1)
      expect(scrollTo).toHaveBeenCalledWith({ left: 195 })
    })

    it('should not move the element during a later scroll, when no scroll followed the focus', async () => {
      const scrollTo = await renderAndFocus()

      await wait(600)
      await scrollButtonIntoView()

      expect(scrollTo).not.toHaveBeenCalled()
    })

    it('should still move the element when it is focused again after an earlier focus waited', async () => {
      const scrollTo = await renderAndFocus()

      await wait(400)
      const button = document.querySelector('button')
      button.blur()
      button.focus()
      await nextFrames()
      await wait(300)
      await scrollButtonIntoView()

      expect(scrollTo).toHaveBeenCalledTimes(1)
    })
  })

  it('should reset the table when stickyColumn is removed', () => {
    const { rerender } = render(<StickyColumnTable stickyColumn="first" />)

    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(200)
    triggerResize()
    rerender(<StickyColumnTable />)

    const tableElement = document.querySelector('table')
    expect(tableElement).not.toHaveAttribute('data-sticky-column-overlap')
    expect(tableElement).not.toHaveAttribute('data-sticky-column-disabled')
    expect(tableElement).not.toHaveClass('dnb-table--sticky-column-first')
    expect(tableElement.style).toHaveLength(0)
    expect(getScrollContainer()).not.toHaveAttribute(
      'data-table-sticky-column'
    )
    expect(getColumnWidth()).toBe('')

    simulateScroll(50)
    expect(tableElement).not.toHaveAttribute('data-sticky-column-overlap')
  })

  it('should not change an ancestor that cannot be scrolled', () => {
    render(<StickyColumnTable stickyColumn="first" overflowX="hidden" />)

    simulateScroll(100)

    expect(
      document.querySelector('table').getAttribute('style')
    ).toBeNull()
    expect(document.querySelector('table')).not.toHaveAttribute(
      'data-sticky-column-overlap'
    )
    expect(getScrollContainer()).not.toHaveAttribute(
      'data-table-sticky-column'
    )
    expect(getColumnWidth()).toBe('')
  })
})
