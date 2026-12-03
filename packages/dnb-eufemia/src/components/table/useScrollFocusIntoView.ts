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

    let frame: number
    const onFocusIn = ({ target }: FocusEvent) => {
      const element = target as HTMLElement

      if (!element.matches?.(':focus-visible')) {
        return // stop here
      }

      const scrollIntoView = () => {
        const scrollElem = getScrollContainer(tableElem)

        if (!scrollElem || document.activeElement !== element) {
          return // stop here
        }

        const view = scrollElem.getBoundingClientRect()
        const left = view.left + scrollElem.clientLeft
        const right = left + scrollElem.clientWidth
        const rect = element.getBoundingClientRect()

        // The scroll padding keeps it clear of a sticky column, and the scroll behavior follows the styles, e.g. for reduced motion
        if (rect.left < left || rect.right > right) {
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

    tableElem.addEventListener('focusin', onFocusIn)

    return () => {
      window.cancelAnimationFrame(frame)
      tableElem.removeEventListener('focusin', onFocusIn)
    }
  }, [elementRef])
}
