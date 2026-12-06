import { useEffect } from 'react'
import type { RefObject } from 'react'

export type TableStickyColumnProps = {
  /**
   * Use `"first"` or `"last"` to keep the first or last column visible while the table scrolls horizontally, e.g. inside a `Table.ScrollView`. The column stops sticking while less than 8rem of the visible width is left for the other columns.
   */
  stickyColumn?: 'first' | 'last'
}

const minRoomForOtherColumnsInRem = 8

export const useStickyColumn = (
  elementRef: RefObject<HTMLTableElement>,
  { stickyColumn }: TableStickyColumnProps
) => {
  useEffect(() => {
    const tableElem = elementRef.current
    const scrollElem = stickyColumn && getScrollContainer(tableElem)

    if (!scrollElem) {
      return undefined // stop here
    }

    const isFirst = stickyColumn === 'first'
    let maxScroll = 0
    let isDisabled = false
    let observedCell: HTMLTableCellElement = null

    const onScroll = () => {
      const offset = Math.abs(scrollElem.scrollLeft)
      const overlaps =
        !isDisabled && (isFirst ? offset >= 1 : maxScroll - offset >= 1)
      tableElem.toggleAttribute('data-sticky-column-overlap', overlaps)
    }

    // Browsers scroll only fully hidden elements into view, so the sticky column may still cover a part of them.
    // The scroll padding includes a gap for the focus ring.
    let frame: number
    const onFocusIn = ({ target }: FocusEvent) => {
      const element = target as HTMLElement
      const cell = element.closest?.('td, th')

      if (
        isDisabled ||
        !observedCell ||
        cell?.closest('table') !== tableElem ||
        cell ===
          cell.parentElement[
            isFirst ? 'firstElementChild' : 'lastElementChild'
          ] ||
        !element.matches(':focus-visible')
      ) {
        return // stop here
      }

      // WebKit would stop the scrolling when it scrolls the focused element into view itself
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        // Like the scroll padding, which Firefox may still have removed for the sticky column right after focus leaves it
        const rem =
          parseFloat(
            window.getComputedStyle(document.documentElement).fontSize
          ) || 16
        const padding = observedCell.offsetWidth + 0.5 * rem
        const sticky = observedCell.getBoundingClientRect()
        const rect = element.getBoundingClientRect()
        const offset = isFirst
          ? Math.min(0, rect.left - sticky.left - padding)
          : Math.max(0, rect.right - sticky.right + padding)
        const isPartlyVisible = isFirst
          ? rect.right > sticky.right
          : rect.left < sticky.left

        const isUnderneath = isFirst
          ? rect.right > sticky.left
          : rect.left < sticky.right

        // Without the scroll padding, the browser takes an element underneath the sticky column as visible and leaves it there.
        // With the padding, the browser scrolls it into view itself, unless the app asked it not to.
        const style = window.getComputedStyle(scrollElem)
        const hasNoPadding =
          (parseFloat(
            isFirst ? style.scrollPaddingLeft : style.scrollPaddingRight
          ) || 0) < observedCell.offsetWidth

        if (
          offset &&
          (isPartlyVisible || (isUnderneath && hasNoPadding))
        ) {
          // iOS Safari moves twice as far with an instant scrollBy
          scrollElem.scrollTo({ left: scrollElem.scrollLeft + offset })
        }
      })
    }

    const onResize = () => {
      // Like the CSS, skip cells that span several columns
      const cell = Array.from(
        tableElem.rows,
        ({ cells }) => cells[isFirst ? 0 : cells.length - 1]
      ).find((cell) => cell?.colSpan === 1)

      if (cell !== observedCell) {
        if (observer && observedCell) {
          observer.unobserve(observedCell)
        }
        if (observer && cell) {
          observer.observe(cell)
        }
        observedCell = cell
      }

      const width = cell?.offsetWidth || 0
      const visibleWidth = scrollElem.clientWidth
      const rem =
        parseFloat(
          window.getComputedStyle(document.documentElement).fontSize
        ) || 16

      // Leave room for at least one of the other columns, e.g. on small screens or when zoomed in
      isDisabled = visibleWidth - width < minRoomForOtherColumnsInRem * rem
      tableElem.toggleAttribute('data-sticky-column-disabled', isDisabled)

      // Lets focused elements scroll into view next to the sticky column, not underneath it
      if (isDisabled) {
        scrollElem.removeAttribute('data-table-sticky-column')
      } else {
        scrollElem.setAttribute('data-table-sticky-column', stickyColumn)
      }
      scrollElem.style.setProperty(
        '--table-sticky-column-width',
        `${width}px`
      )

      // Lets the sticky header cell draw its shadow across the visible width
      tableElem.style.setProperty(
        '--table-sticky-column-viewport-width',
        `${visibleWidth}px`
      )

      maxScroll = scrollElem.scrollWidth - visibleWidth
      onScroll()
    }

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(onResize)
        : null

    if (observer) {
      observer.observe(tableElem)
      observer.observe(scrollElem)
    } else {
      window.addEventListener('resize', onResize)
    }

    scrollElem.addEventListener('scroll', onScroll, { passive: true })
    scrollElem.addEventListener('focusin', onFocusIn)
    onResize()

    return () => {
      window.cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('resize', onResize)
      scrollElem.removeEventListener('scroll', onScroll)
      scrollElem.removeEventListener('focusin', onFocusIn)
      scrollElem.removeAttribute('data-table-sticky-column')
      scrollElem.style.removeProperty('--table-sticky-column-width')
      tableElem.style.removeProperty(
        '--table-sticky-column-viewport-width'
      )
      tableElem.removeAttribute('data-sticky-column-disabled')
      tableElem.removeAttribute('data-sticky-column-overlap')
    }
  }, [elementRef, stickyColumn])
}

// The same element the sticky cells stick to
const getScrollContainer = (element: HTMLElement): HTMLElement => {
  for (
    let parent = element?.parentElement;
    parent;
    parent = parent.parentElement
  ) {
    const { overflowX } = window.getComputedStyle(parent)

    if (overflowX !== 'visible' && overflowX !== 'clip') {
      return overflowX === 'auto' || overflowX === 'scroll' ? parent : null
    }
  }

  return null
}
