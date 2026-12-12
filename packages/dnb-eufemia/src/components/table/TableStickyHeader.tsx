import { useEffect, useRef } from 'react'
import { getClosestParent, warn } from '../../shared/component-helper'
import { getOffsetTop } from '../../shared/helpers'

export type TableStickyHeaderProps = {
  /**
   * Use `true` to enable a sticky Table header. Or use `'css-position'` to enable the CSS based scroll behavior.
   * Default: `false`
   */
  sticky?: boolean | 'css-position'

  /**
   * Defines the offset (top) from where the header should start to stick. Use a `rem` value like `"3.5rem"`, or a number in pixels. You may define your app header height here, if you have a sticky header on your page. With `sticky={true}`, the header sticks to the top of a `Table.ScrollView` that has its own vertical scrollbar instead.
   * Default: `0`
   */
  stickyOffset?: string | number
}

export const useStickyHeader = ({
  sticky,
  stickyOffset,
}: TableStickyHeaderProps) => {
  const elementRef = useRef<HTMLTableElement>(undefined)

  useEffect(() => {
    if (sticky) {
      let isSticky = false
      let isAtEnd = false
      let thHeight = 0
      let offsetTopPx = 0
      let tableOffset = 0
      let tableHeight = 0
      let totalOffset = 0
      let hasScrollbar = null
      let scrollViewElem = null
      let scrollTargetElem: HTMLElement | Document = null
      let timeout: NodeJS.Timeout = null
      let resizeObserver: ResizeObserver = null
      let usesScrollTimeline = false

      try {
        const supportsScrollTimeline =
          typeof CSS !== 'undefined' &&
          typeof CSS.supports === 'function' &&
          CSS.supports('animation-timeline: scroll(root block)') &&
          CSS.supports('animation-range: 0 1px')
        const tableElem = elementRef.current

        const trElem = getTrElement(tableElem)
        const thElem = getThElement(tableElem)

        const setScrollRange = () => {
          const usesPageScroll =
            sticky !== 'css-position' && !scrollViewElem
          trElem.toggleAttribute('data-page-scroll', usesPageScroll)
          usesScrollTimeline = usesPageScroll && supportsScrollTimeline

          if (usesScrollTimeline) {
            trElem.style.removeProperty('--table-offset')
          }

          if (!usesPageScroll) {
            trElem.style.removeProperty('--table-scroll-start')
            trElem.style.removeProperty('--table-scroll-end')
            trElem.style.removeProperty('--table-scroll-distance')
            return // stop here
          }

          trElem.style.setProperty(
            '--table-scroll-start',
            `${totalOffset}px`
          )
          trElem.style.setProperty(
            '--table-scroll-end',
            `${totalOffset + tableHeight - thHeight}px`
          )
          trElem.style.setProperty(
            '--table-scroll-distance',
            `${tableHeight - thHeight}px`
          )
        }

        const setSizes = () => {
          offsetTopPx = parseFloat(String(stickyOffset)) || 0
          let offsetTopRem: string = null
          if (offsetTopPx !== 0 && String(stickyOffset).includes('rem')) {
            offsetTopRem = `${offsetTopPx}rem`
            // The root font size grows with larger text settings, e.g. on iOS
            offsetTopPx *=
              parseFloat(
                getComputedStyle(document.documentElement).fontSize
              ) || 16
          }

          const modalElem = getClosestParent(
            '.dnb-modal__content',
            tableElem
          )

          if (modalElem) {
            scrollViewElem = modalElem.querySelector('.dnb-scroll-view')

            if (offsetTopPx === 0) {
              offsetTopPx =
                (
                  modalElem.querySelector(
                    '.dnb-modal__header__bar'
                  ) as HTMLElement
                ).offsetHeight || 0
            }
          } else {
            const scrollElem = getClosestParent(
              '.dnb-scroll-view',
              tableElem
            ) as HTMLElement

            if (scrollElem) {
              hasScrollbar =
                scrollElem.scrollHeight - 1 > scrollElem.offsetHeight

              // without a scrollbar the page scrolls, not the scroll view
              scrollViewElem = hasScrollbar ? scrollElem : null
            }
          }

          thHeight = thElem.offsetHeight
          tableHeight = tableElem.offsetHeight
          tableOffset = getOffsetTop(tableElem)
          totalOffset = tableOffset - offsetTopPx
          setScrollRange()

          if (sticky === 'css-position') {
            // A rem value keeps following the root font size without a new setSizes
            trElem.style.setProperty(
              '--table-top',
              offsetTopRem || `${offsetTopPx}px`
            )
            // The sticky row always applies the transform, so a leftover offset would stack on top
            trElem.style.removeProperty('--table-offset')
          } else {
            trElem.style.removeProperty('--table-top')
          }
        }

        let offset = 0
        const onScroll = () => {
          if (scrollViewElem) {
            offset = scrollViewElem.scrollTop
          } else {
            offset = window.scrollY

            // Recalculate table position on each scroll to handle
            // dynamic layout changes (e.g., banners appearing above the table)
            const nextTableOffset = getOffsetTop(tableElem)
            const nextTableHeight = tableElem.offsetHeight
            if (
              nextTableOffset !== tableOffset ||
              nextTableHeight !== tableHeight
            ) {
              tableOffset = nextTableOffset
              tableHeight = nextTableHeight
              totalOffset = tableOffset - offsetTopPx
              setScrollRange()
            }
          }

          // stickyOffset is meant for a page header, so the header sticks to the top of a scroll view with its own scrollbar.
          // With "css-position", the CSS "top" applies there as well.
          if (!hasScrollbar) {
            offset -= totalOffset
          } else if (sticky === 'css-position') {
            offset -= offsetTopPx
          }

          // Stop at the last row, like the scroll timeline. This also avoids a scrollbar inside a Table.ScrollView
          const maxOffset = Math.max(0, tableHeight - thHeight)

          if (sticky !== 'css-position' && !usesScrollTimeline) {
            if (offset > 0) {
              trElem.style.setProperty(
                '--table-offset',
                `${Math.min(offset, maxOffset)}px`
              )
            } else {
              trElem.style.removeProperty('--table-offset')
            }
          }

          const isInside = offset > 0 && offset < maxOffset
          if (isInside !== isSticky) {
            isSticky = isInside
            trElem.toggleAttribute('data-is-sticky', isSticky)
          }

          // The header covers the last row until the table scrolls out of view
          const isAtLastRow = maxOffset > 0 && offset >= maxOffset
          if (isAtLastRow !== isAtEnd) {
            isAtEnd = isAtLastRow
            trElem.toggleAttribute('data-is-at-end', isAtEnd)
          }
        }

        // the scroll target can change, because a scrollbar may appear first on a resize
        const bindScroll = () => {
          const target = scrollViewElem || document
          if (target !== scrollTargetElem) {
            scrollTargetElem?.removeEventListener('scroll', onScroll)
            scrollTargetElem = target
            scrollTargetElem.addEventListener('scroll', onScroll)
          }
        }

        // Browsers scroll focused elements only to the edge of the scroll container, where the stuck header covers them
        let stopFocusCheck: () => void = null

        // Text inputs match :focus-visible also when they are clicked, so focus on the pressed element is left alone
        let pointerTarget: EventTarget = null
        const onPointerDown = (event: PointerEvent) => {
          // The document sees the shadow host as the target of a click inside a shadow root
          pointerTarget = event.composedPath?.()[0] || event.target
        }
        const onKeyDown = () => {
          pointerTarget = null
        }
        const isPressed = (element: HTMLElement) =>
          pointerTarget instanceof Node &&
          (element.contains(pointerTarget) ||
            Array.from((element as HTMLInputElement).labels || []).some(
              (label) => label.contains(pointerTarget as Node)
            ))

        const onFocusIn = ({ target }: FocusEvent) => {
          const element = target as HTMLElement

          if (
            element.closest?.('table') !== tableElem ||
            !element.closest('tbody') ||
            !element.matches(':focus-visible') ||
            isPressed(element)
          ) {
            return // stop here
          }

          const scrollIntoView = () => {
            // Inside a shadow root, the document only knows the host as the active element
            const root = element.getRootNode() as Document | ShadowRoot
            if (root.activeElement !== element) {
              return // stop here
            }

            // At the last row, the header moves along with the rows until it is stuck again
            const headerBottom =
              trElem.getBoundingClientRect().bottom +
              (isAtEnd ? offset - Math.max(0, tableHeight - thHeight) : 0)

            // Includes a gap for the focus ring
            const rem =
              parseFloat(
                window.getComputedStyle(document.documentElement).fontSize
              ) || 16
            const covered =
              headerBottom +
              0.5 * rem -
              element.getBoundingClientRect().top

            const viewTop = scrollViewElem
              ? scrollViewElem.getBoundingClientRect().top
              : 0
            const isInView =
              element.getBoundingClientRect().bottom > viewTop

            // The header covers rows only while it is stuck or rests on the last row
            if (covered > 0 && isInView && (isSticky || isAtEnd)) {
              // iOS Safari moves twice as far with an instant scrollBy
              if (scrollViewElem) {
                scrollViewElem.scrollTo({
                  top: scrollViewElem.scrollTop - covered,
                })
              } else {
                window.scrollTo({ top: window.scrollY - covered })
              }
            }
          }

          // A scroll would stop any scrolling that is still running, e.g. the browser scrolling the element into view sideways,
          // or the sticky column moving it clear of the column. So wait until nothing scrolls anymore.
          // WebKit starts scrolling an element into view itself about 150ms after focus, so wait for that when the element is outside the visible area.
          stopFocusCheck?.()

          const start = performance.now()
          let frame: number
          let frames = 0
          let quietFrames = 0
          let lastScroll = start
          const onAnyScroll = () => {
            quietFrames = 0
            lastScroll = performance.now()
          }
          const stop = () => {
            window.cancelAnimationFrame(frame)
            document.removeEventListener('scroll', onAnyScroll, true)
            for (const type of userInput) {
              window.removeEventListener(type, stop, true)
            }
            stopFocusCheck = null
          }
          const check = () => {
            frames++
            quietFrames++

            // Scroll events are dispatched before the animation frame callbacks
            const now = performance.now()
            // A scroll event from before the focus does not mean that the browser has scrolled the element into view
            const isWaiting =
              now - start < 500 &&
              isOutsideView(element, tableElem, scrollViewElem)
            const isQuiet = quietFrames >= 3 && now - lastScroll >= 100
            if ((isWaiting || !isQuiet) && frames < 300) {
              frame = window.requestAnimationFrame(check)
              return // stop here
            }

            stop()
            scrollIntoView()
          }

          document.addEventListener('scroll', onAnyScroll, {
            capture: true,
            passive: true,
          })
          // Scrolling by the user is left alone
          for (const type of userInput) {
            window.addEventListener(type, stop, {
              capture: true,
              passive: true,
            })
          }
          frame = window.requestAnimationFrame(check)
          stopFocusCheck = stop
        }

        const onResize = () => {
          setSizes()
          bindScroll()
          onScroll()
        }

        const applyObservers = () => {
          try {
            // Unlike classes, data attributes are kept when React re-renders the row
            trElem.setAttribute('data-sticky', String(sticky))

            setSizes()

            bindScroll()
            window.addEventListener('resize', onResize)
            tableElem.addEventListener('focusin', onFocusIn)
            document.addEventListener('pointerdown', onPointerDown, {
              capture: true,
              passive: true,
            })
            document.addEventListener('keydown', onKeyDown, {
              capture: true,
              passive: true,
            })

            // Rows can be added or removed without a scroll or resize event
            if (typeof ResizeObserver !== 'undefined') {
              resizeObserver = new ResizeObserver(onResize)
              resizeObserver.observe(tableElem)
            }
          } catch (e) {
            stickyWarning(String(e))
          }
        }

        timeout = setTimeout(applyObservers, 100) // to get a more precise offset/sizes, we delay the initialization

        return () => {
          clearTimeout(timeout)
          resizeObserver?.disconnect()
          scrollTargetElem?.removeEventListener('scroll', onScroll)
          window.removeEventListener('resize', onResize)
          tableElem.removeEventListener('focusin', onFocusIn)
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
          stopFocusCheck?.()
        }
      } catch (e) {
        stickyWarning(String(e))
      }
    }

    // the element is still mounted here, unlike during the effect cleanup
    resetStickyHeader(elementRef.current)

    return undefined
  }, [elementRef, sticky, stickyOffset])

  return { elementRef }
}

const resetStickyHeader = (tableElem: HTMLTableElement) => {
  const trElem = getTrElement(tableElem)

  if (!trElem) {
    return // stop here
  }

  trElem.removeAttribute('data-sticky')
  trElem.removeAttribute('data-page-scroll')
  trElem.removeAttribute('data-is-sticky')
  trElem.removeAttribute('data-is-at-end')
  trElem.style.removeProperty('--table-offset')
  trElem.style.removeProperty('--table-top')
  trElem.style.removeProperty('--table-scroll-start')
  trElem.style.removeProperty('--table-scroll-end')
  trElem.style.removeProperty('--table-scroll-distance')
}

// Stops waiting for the scrolling to end
const userInput = ['wheel', 'touchstart', 'pointerdown', 'keydown']

// Whether the browser scrolls the focused element into view itself, also sideways and with the scroll padding of a sticky column
const isOutsideView = (
  element: HTMLElement,
  tableElem: HTMLElement,
  scrollViewElem: HTMLElement
) => {
  const rect = element.getBoundingClientRect()
  const view = scrollViewElem?.getBoundingClientRect() || {
    top: 0,
    bottom: window.innerHeight,
  }

  if (rect.top < view.top - 1 || rect.bottom > view.bottom + 1) {
    return true
  }

  const sideways = getClosestParent(
    '.dnb-scroll-view',
    tableElem
  ) as HTMLElement

  if (!sideways) {
    return false
  }

  const style = window.getComputedStyle(sideways)
  const left =
    sideways.getBoundingClientRect().left +
    sideways.clientLeft +
    (parseFloat(style.scrollPaddingLeft) || 0)
  const right =
    sideways.getBoundingClientRect().left +
    sideways.clientLeft +
    sideways.clientWidth -
    (parseFloat(style.scrollPaddingRight) || 0)

  return rect.left < left - 1 || rect.right > right + 1
}

const stickyWarning = (message = '') => {
  warn('Could not enable Sticky mode in table:', message)
}
const getThElement = (element: HTMLTableElement): HTMLTableCellElement => {
  return element.querySelector(
    'thead > tr:first-of-type > th:first-of-type, thead > .dnb-table__tr:first-of-type > .dnb-table__th:first-of-type'
  )
}
const getTrElement = (element: HTMLTableElement): HTMLTableRowElement => {
  return element?.querySelector(
    'thead > tr:first-of-type, thead > .dnb-table__tr:first-of-type'
  )
}
