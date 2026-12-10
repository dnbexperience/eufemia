import { useEffect } from 'react'
import type { RefObject } from 'react'
import { getScrollContainer } from './TableStickyColumn'

// Browsers scroll only fully hidden elements into view,
// so keyboard focus can stay partly hidden at the edge of a horizontally scrolling container.
export const useScrollFocusIntoView = (
  elementRef: RefObject<HTMLTableElement>
) => {
  useEffect(() => {
    const tableElem = elementRef.current

    if (!tableElem) {
      return undefined // stop here
    }

    // React only to focus that Tab or an arrow key moves, so neither a click nor a programmatic focus, e.g. with "preventScroll", scrolls the table
    let isNavigationKeyDown = false
    const onKeyDown = ({ key }: KeyboardEvent) => {
      isNavigationKeyDown = /^(Tab|Arrow)/.test(key)
    }
    const onKeyUpOrPointerDown = () => {
      isNavigationKeyDown = false
    }

    let frame: number
    const onFocusIn = ({ target }: FocusEvent) => {
      if (!isNavigationKeyDown) {
        return // stop here
      }

      const element = target as HTMLElement
      const scrollIntoView = () => {
        const scrollElem = getScrollContainer(tableElem)

        if (!scrollElem || document.activeElement !== element) {
          return // stop here
        }

        const view = scrollElem.getBoundingClientRect()
        const left = view.left + scrollElem.clientLeft
        const right = left + scrollElem.clientWidth
        const rect = element.getBoundingClientRect()

        // The scroll margin leaves room for the focus ring
        const style = window.getComputedStyle(element)
        const marginLeft = parseFloat(style.scrollMarginLeft) || 0
        const marginRight = parseFloat(style.scrollMarginRight) || 0

        // The scroll padding keeps it clear of a sticky column, and the scroll behavior follows the styles, e.g. for reduced motion
        if (
          rect.left - marginLeft < left ||
          rect.right + marginRight > right
        ) {
          element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }
      }

      // WebKit would stop a smooth scrolling that starts in the same frame as the focus,
      // and moves a focused text field once more in the next frame
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(scrollIntoView)
      })
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('keyup', onKeyUpOrPointerDown, true)
    document.addEventListener('pointerdown', onKeyUpOrPointerDown, true)
    tableElem.addEventListener('focusin', onFocusIn)

    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('keyup', onKeyUpOrPointerDown, true)
      document.removeEventListener(
        'pointerdown',
        onKeyUpOrPointerDown,
        true
      )
      tableElem.removeEventListener('focusin', onFocusIn)
    }
  }, [elementRef])
}
