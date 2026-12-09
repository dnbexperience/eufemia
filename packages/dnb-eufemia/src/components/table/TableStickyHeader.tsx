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
      let pageResizeObserver: ResizeObserver = null
      let pageResizeFrame = 0
      let usesScrollTimeline = false
      let hasStaleSizes = false
      let scrollSyncStep = 0
      let scrollRange = ''

      try {
        const supportsScrollTimeline =
          typeof CSS !== 'undefined' &&
          typeof CSS.supports === 'function' &&
          CSS.supports('animation-timeline: scroll(root block)') &&
          CSS.supports('animation-range: 0 1px')

        // Only WebKit, which every browser on iOS uses, needs the copy of the scroll animation refreshed
        const syncsScrollTimeline =
          typeof navigator !== 'undefined' &&
          navigator.vendor === 'Apple Computer, Inc.'

        const tableElem = elementRef.current
        const scrollElem = getClosestParent(
          '.dnb-scroll-view',
          tableElem
        ) as HTMLElement

        const trElem = getTrElement(tableElem)
        const thElem = getThElement(tableElem)

        const setScrollRange = () => {
          const usesPageScroll =
            sticky !== 'css-position' && !scrollViewElem
          trElem.toggleAttribute('data-page-scroll', usesPageScroll)
          usesScrollTimeline = usesPageScroll && supportsScrollTimeline

          if (usesScrollTimeline) {
            trElem.style.removeProperty('--table-offset')
          } else {
            trElem.style.removeProperty('--table-scroll-sync')
          }

          if (!usesPageScroll) {
            trElem.style.removeProperty('--table-scroll-start')
            trElem.style.removeProperty('--table-scroll-end')
            trElem.style.removeProperty('--table-scroll-distance')
            scrollRange = ''
            return // stop here
          }

          // Every resize of an ancestor ends here, so the range is written only when it changes
          const range = [totalOffset, tableHeight, thHeight].join()
          if (range === scrollRange) {
            return // stop here
          }
          scrollRange = range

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
          // A hidden table has no sizes, so the last ones are kept until it is shown again.
          // The scroll animation is removed meanwhile, because Chromium keeps the scroll range
          // the animation had when the table was shown, even if it is updated right after.
          hasStaleSizes = !tableElem.offsetHeight
          if (hasStaleSizes) {
            trElem.removeAttribute('data-page-scroll')
            return // stop here
          }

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
          } else if (scrollElem) {
            // A scroll view without height is hidden, like in a closed tab of Tabs with keepInDOM.
            // Observers inside it do not report when it is shown again, so it keeps its scroll mode.
            if (scrollElem.offsetHeight > 0) {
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

        // WebKit keeps a copy of the scroll animation to move the header while scrolling.
        // It does not update the copy when it changes the scroll range, like on many frames
        // while the toolbar of Safari on iOS collapses, so the header would jump.
        // A change to the transform underneath the animation makes WebKit copy it again in the same frame.
        // Each scroll or resize can change the scroll range without a change that JavaScript can see,
        // so the value changes on every one of them.
        const syncScrollTimeline = () => {
          // Several handlers can run in one frame. With ten steps, the value still differs
          // from the one at the start of the frame, which is what WebKit compares.
          scrollSyncStep = (scrollSyncStep % 10) + 1
          trElem.style.setProperty(
            '--table-scroll-sync',
            `${scrollSyncStep / 1000}px`
          )
        }

        // When the page height changes, the copy of the scroll animation in Safari keeps the old scroll range.
        // And older versions do not anchor the scroll position, so no scroll event follows when content above the table changes height.
        // Other browsers need no observer, which would report a "ResizeObserver loop"
        // when another observer on the page changes the page height.
        const needsPageObserver = () =>
          usesScrollTimeline && syncsScrollTimeline

        const observePage = () => {
          if (needsPageObserver() && !pageResizeObserver) {
            if (typeof ResizeObserver !== 'undefined') {
              pageResizeObserver = new ResizeObserver(onResize)

              // The root element may keep the height of the viewport, so all ancestors are observed
              for (
                let elem = tableElem.parentElement;
                elem;
                elem = elem.parentElement
              ) {
                if (elem !== scrollElem) {
                  pageResizeObserver.observe(elem)
                }
              }
            }
          } else if (!needsPageObserver() && pageResizeObserver) {
            pageResizeObserver.disconnect()
            pageResizeObserver = null
          }
        }

        let offset = 0
        const onScroll = () => {
          if (!tableElem.offsetHeight) {
            return // stop here, the table is hidden
          }

          // A scroll can come before the resize observer when the table is shown
          if (hasStaleSizes) {
            setSizes()
            bindScroll()
          }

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

          // Only a header within a viewport height of where it moves can be in view
          if (
            usesScrollTimeline &&
            syncsScrollTimeline &&
            offset > -window.innerHeight &&
            offset < maxOffset + window.innerHeight
          ) {
            syncScrollTimeline()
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

          if (needsPageObserver() && !pageResizeObserver) {
            // WebKit can report a resize loop when observing ancestors during resize delivery.
            if (
              !pageResizeFrame &&
              typeof ResizeObserver !== 'undefined'
            ) {
              pageResizeFrame = window.requestAnimationFrame(() => {
                pageResizeFrame = 0
                observePage()
              })
            }
          } else {
            observePage()
          }
        }

        const applyObservers = () => {
          try {
            // Unlike classes, data attributes are kept when React re-renders the row
            trElem.setAttribute('data-sticky', String(sticky))

            if (!thElem) {
              throw new Error('The first header row has no th element')
            }

            setSizes()

            bindScroll()
            window.addEventListener('resize', onResize)
            window.visualViewport?.addEventListener('resize', onResize)

            // Rows can be added or removed without a scroll or resize event
            if (typeof ResizeObserver !== 'undefined') {
              resizeObserver = new ResizeObserver(onResize)
              resizeObserver.observe(tableElem)

              // The scroll view can switch scroll modes without resizing the table
              if (scrollElem) {
                resizeObserver.observe(scrollElem)
              }
            }

            // The page height can change without a scroll or resize event, which changes the scroll range
            observePage()
          } catch (e) {
            stickyWarning(String(e))
          }
        }

        timeout = setTimeout(applyObservers, 100) // to get a more precise offset/sizes, we delay the initialization

        return () => {
          clearTimeout(timeout)
          window.cancelAnimationFrame(pageResizeFrame)
          resizeObserver?.disconnect()
          pageResizeObserver?.disconnect()
          scrollTargetElem?.removeEventListener('scroll', onScroll)
          window.removeEventListener('resize', onResize)
          window.visualViewport?.removeEventListener('resize', onResize)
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
  trElem.style.removeProperty('--table-scroll-sync')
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
