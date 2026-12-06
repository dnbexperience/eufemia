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
      let contentFitsElem: HTMLElement = null
      let scrollTargetElem: HTMLElement | Document = null
      let timeout: NodeJS.Timeout = null
      let resizeObserver: ResizeObserver = null
      let resizeFrame = 0
      let contentFitsObserver: MutationObserver = null
      let contentFrame = 0
      let fits = false
      let measuredSizes = ''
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
              // clientHeight leaves out a horizontal scrollbar, which could hide a few pixels of overflow
              const overflows =
                scrollElem.scrollHeight - 1 > scrollElem.clientHeight

              // The check reads every element, so it only runs again when the sizes change, and not on every resize event
              const sizes = getSizes(scrollElem)
              if (sizes !== measuredSizes) {
                measuredSizes = sizes
                fits = overflows && contentFits(scrollElem, tableElem)
              }
              hasScrollbar = overflows && !fits

              // Firefox would still scroll the overflow, e.g. with the mouse wheel, and move the table away from the header
              scrollElem.toggleAttribute('data-table-content-fits', fits)
              if (fits) {
                // The scroll view scrolls smoothly, and a smooth scroll may never reach the top once the overflow is hidden
                scrollElem.scrollTo?.({ top: 0, behavior: 'instant' })
                contentFitsElem = scrollElem
              }

              // An inline menu can open without resizing the table, and must not stay hidden
              if (
                contentFitsElem &&
                !contentFitsObserver &&
                typeof MutationObserver !== 'undefined'
              ) {
                contentFitsObserver = new MutationObserver(onContentChange)
                contentFitsObserver.observe(scrollElem, {
                  childList: true,
                  subtree: true,
                  attributes: true,
                  characterData: true,
                })
              }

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

        const onResize = () => {
          setSizes()
          bindScroll()
          onScroll()
        }

        const onContentChange = (records: MutationRecord[]) => {
          // The header row changes on every scroll
          if (records.every(({ target }) => target === trElem)) {
            return // stop here
          }

          cancelAnimationFrame(contentFrame)
          contentFrame = requestAnimationFrame(() => {
            if (getSizes(contentFitsElem) !== measuredSizes) {
              onResize()
            }
          })
        }

        const applyObservers = () => {
          try {
            // Unlike classes, data attributes are kept when React re-renders the row
            trElem.setAttribute('data-sticky', String(sticky))

            setSizes()

            bindScroll()
            window.addEventListener('resize', onResize)

            // Rows can be added or removed without a scroll or resize event
            if (typeof ResizeObserver !== 'undefined') {
              // Measuring in the next frame avoids a ResizeObserver loop error, when hiding the overflow adds or removes a scrollbar
              resizeObserver = new ResizeObserver(() => {
                cancelAnimationFrame(resizeFrame)
                resizeFrame = requestAnimationFrame(onResize)
              })
              resizeObserver.observe(tableElem)

              // A max-height can make the scroll view scroll, without resizing the table
              const scrollElem = getClosestParent(
                '.dnb-scroll-view',
                tableElem
              )
              if (scrollElem) {
                resizeObserver.observe(scrollElem)
              }
            }
          } catch (e) {
            stickyWarning(String(e))
          }
        }

        timeout = setTimeout(applyObservers, 100) // to get a more precise offset/sizes, we delay the initialization

        return () => {
          clearTimeout(timeout)
          resizeObserver?.disconnect()
          cancelAnimationFrame(resizeFrame)
          contentFitsObserver?.disconnect()
          cancelAnimationFrame(contentFrame)
          contentFitsElem?.removeAttribute('data-table-content-fits')
          scrollTargetElem?.removeEventListener('scroll', onScroll)
          window.removeEventListener('resize', onResize)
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

const stickyWarning = (message = '') => {
  warn('Could not enable Sticky mode in table:', message)
}

// Firefox may report overflow below the content, e.g. when baseline aligned cells sit next to a logo in a flex container
const contentFits = (
  element: HTMLElement,
  tableElem: HTMLTableElement
) => {
  const top = element.getBoundingClientRect().top - element.scrollTop
  const visibleBottom = element.clientTop + element.clientHeight
  const getBottom = (item: Element | Range) =>
    item.getBoundingClientRect().bottom - top

  // An element without a box, like a hidden input or a collapsed row, reports an all-zero rect, which says nothing about its position
  const reachesBelow = (item: Element | Range) =>
    getBottom(item) - 1 > visibleBottom && item.getClientRects().length > 0

  const children = Array.from(element.children)
  if (
    !children.some((child) => getBottom(child) > 0) ||
    children.some(reachesBelow)
  ) {
    return false // stop here
  }

  // The text of the last row can extend below the table, e.g. in cells without spacing. It must stay readable.
  const lastRow = tableElem.rows[tableElem.rows.length - 1]
  if (lastRow) {
    const range = document.createRange()
    range.selectNodeContents(lastRow)
    if (reachesBelow(range)) {
      return false // stop here
    }
  }

  // Positioned content, like an inline menu, can reach below the rows without resizing them. It must stay reachable.
  const descendants = element.getElementsByTagName('*')
  for (let i = 0; i < descendants.length; i++) {
    if (reachesBelow(descendants[i])) {
      return false // stop here
    }
  }

  return true
}

const getSizes = (element: HTMLElement) =>
  `${element.scrollHeight} ${element.clientHeight}`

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
