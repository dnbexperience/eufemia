/**
 * Web DrawerList Provider
 */

import {
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import type {
  HTMLProps,
  MemoExoticComponent,
  ReactNode,
  RefObject,
  SyntheticEvent,
} from 'react'
import { useIsomorphicLayoutEffect } from '../../shared/helpers/useIsomorphicLayoutEffect'
import useMountEffect from '../../shared/helpers/useMountEffect'
import useUpdateEffect from '../../shared/helpers/useUpdateEffect'
import Context from '../../shared/Context'
import type { DetectOutsideClickClass } from '../../shared/component-helper'
import {
  warn,
  roundToNearest,
  getClosestScrollViewElement,
  detectOutsideClick,
  dispatchCustomElementEvent,
  getClosestParent,
} from '../../shared/component-helper'
import {
  getOffsetTop,
  getOffsetLeft,
  getFixedPositionOrigin,
  hasSelectedText,
  getSelectedElement as getSelectedTextElement,
} from '../../shared/helpers'
import {
  getData,
  normalizeData,
  getSelectedItemValue,
  parseContentTitle,
  getEventData,
  prepareStartupState,
  prepareDerivedState,
  drawerListDefaultProps,
  drawerListProviderDefaultProps,
} from './DrawerListHelpers'
import type { DrawerListContextState } from './DrawerListContext'
import DrawerListContext from './DrawerListContext'
import {
  disableBodyScroll,
  enableBodyScroll,
} from '../../components/modal/bodyScrollLock'
import useId from '../../shared/helpers/useId'
import getAvailableSpace, {
  getViewportBounds,
} from '../../shared/helpers/getAvailableSpace'

import type { SkeletonShow } from '../../components/skeleton/Skeleton'
import type { SpacingProps } from '../../shared/types'
import type {
  DrawerListProps,
  DrawerListData,
  DrawerListInternalData,
} from './DrawerList'

export type DrawerListProviderChainable = {
  setVisible: (
    args?: Record<string, unknown> | null,
    onStateComplete?: (() => void) | null
  ) => void
  setHidden: (
    args?: unknown[] | null,
    onStateComplete?: (() => void) | null
  ) => void
  toggleVisible: (...args: unknown[]) => void
  setWrapperElement: (
    wrapperElement?: string | HTMLElement
  ) => DrawerListProviderChainable
  setData: DrawerListProviderProps['setData']
  setState: DrawerListProviderProps['setState']
  selectItem: DrawerListProviderProps['selectItem']
  selectItemAndClose: DrawerListProviderProps['selectItemAndClose']
  scrollToItem: DrawerListProviderProps['scrollToItem']
  registerListDriver: DrawerListProviderProps['registerListDriver']
  setActiveItemAndScrollToIt: DrawerListProviderProps['setActiveItemAndScrollToIt']
  addObservers: () => void
  removeObservers: () => void
}

export type DrawerListProviderProps = Omit<DrawerListProps, 'children'> &
  Omit<
    HTMLProps<HTMLElement>,
    | 'data'
    | 'role'
    | 'size'
    | 'value'
    | 'onChange'
    | 'onSelect'
    | 'onResize'
  > &
  SpacingProps & {
    skeleton?: SkeletonShow
    _hasFocusOnElementRef?: React.RefObject<boolean>
    setData?: (
      data: DrawerListData,
      cb?: (data: DrawerListInternalData) => void,
      {
        overwriteOriginalData,
      }?: {
        overwriteOriginalData?: boolean
      }
    ) => void
    setState?: (
      state: Partial<DrawerListContextState>,
      cb?: () => void
    ) => void
    setWrapperElement?: (
      wrapperElement?: string | HTMLElement
    ) => DrawerListProviderChainable
    setHidden?: (args?: unknown[], onStateComplete?: () => void) => void
    selectItemAndClose?: (
      itemToSelect: string | number,
      args?: {
        fireSelectEvent?: boolean
        event?: SyntheticEvent | Event | Record<string, unknown>
      }
    ) => void
    selectedItem?: string | number
    activeItem?: string | number
    skipPortal?: boolean
    addObservers?: () => void
    removeObservers?: () => void
    setVisible?: (
      args?: Record<string, unknown>,
      onStateComplete?: () => void
    ) => void
    toggleVisible?: (...args: unknown[]) => void
    selectItem?: (
      itemToSelect: string | number,
      args?: {
        fireSelectEvent?: boolean
        event?: SyntheticEvent | Event
        closeOnSelection?: boolean
      }
    ) => void
    scrollToItem?: (
      activeItem: string | number,
      opt?: {
        scrollTo?: boolean
        element?: HTMLElement
      }
    ) => void
    registerListDriver?: (driver: {
      itemIds: number[]
      scrollToItem: (itemId: number, smooth: boolean) => void
    }) => () => void
    setActiveItemAndScrollToIt?: (
      activeItem: string | number,
      args?: {
        fireSelectEvent?: boolean
        scrollTo?: boolean
        event?: SyntheticEvent | Event
      }
    ) => void
    _refResults?: RefObject<HTMLSpanElement>
    _refShell?: RefObject<HTMLSpanElement>
    _refUl?: RefObject<HTMLUListElement>
    _refRoot?: RefObject<HTMLSpanElement>
    _rootElem?: Window | Element
    attributes?: Record<string, any>
    children: ReactNode
  }

const allDefaultProps = {
  ...drawerListDefaultProps,
  ...drawerListProviderDefaultProps,
}

function DrawerListProviderComponent(ownProps: DrawerListProviderProps) {
  const context = useContext(Context)
  const id = useId(ownProps.id)

  // Apply defaults
  const props = useMemo(
    () => ({ ...allDefaultProps, ...ownProps }) as DrawerListProviderProps,
    [ownProps]
  )
  const propsRef = useRef(props)
  propsRef.current = props

  const skeletonRef = useRef(false)
  skeletonRef.current = Boolean(
    props.skeleton || (props.skeleton !== false && context?.skeleton)
  )

  // Mutable state stored in ref
  const stateRef = useRef<DrawerListContextState>({
    cacheHash: '',
    activeItem: undefined,
    selectedItem: undefined,
    ignoreEvents: false,
    ...prepareStartupState({ ...props, id }),
  })

  // Re-render trigger
  const [, forceUpdate] = useReducer(() => ({}), {})

  // Callback queue for deferred side effects
  const callbacksRef = useRef<(() => void)[]>([])

  // Pending state updates — deferred to render time so state is not
  // updated between successive mergeState calls within the same cycle
  const pendingUpdatesRef = useRef<Partial<DrawerListContextState>[]>([])

  const mergeState = useCallback(
    (partial: Partial<DrawerListContextState>, cb?: () => void) => {
      pendingUpdatesRef.current.push(partial)
      if (cb) {
        callbacksRef.current.push(cb)
      }
      forceUpdate()
    },
    []
  )

  // Apply pending state updates during render (before prepareDerivedState)
  if (pendingUpdatesRef.current.length > 0) {
    const updates = pendingUpdatesRef.current
    pendingUpdatesRef.current = []
    for (const partial of updates) {
      Object.assign(stateRef.current, partial)
    }
  }

  // Process state callbacks after render
  useIsomorphicLayoutEffect(() => {
    const cbs = callbacksRef.current
    if (cbs.length > 0) {
      callbacksRef.current = []
      cbs.forEach((cb) => cb())
    }
  })

  prepareDerivedState(props, stateRef.current)

  // DOM refs
  const _refRoot = useRef<HTMLSpanElement>(null)
  const _refShell = useRef<HTMLSpanElement>(null)
  const _refUl = useRef<HTMLUListElement>(null)

  // Instance variables
  const _hasFocusOnElementRef = useRef<boolean>(false)
  const attributesRef = useRef<Record<string, any>>({})
  const showTimeoutRef = useRef<NodeJS.Timeout>(null)
  const hideTimeoutRef = useRef<NodeJS.Timeout>(null)
  const scrollTimeoutRef = useRef<NodeJS.Timeout>(undefined)
  const listDriverRef = useRef<{
    itemIds: number[]
    scrollToItem: (itemId: number, smooth: boolean) => void
  } | null>(null)
  const directionTimeoutRef = useRef<NodeJS.Timeout>(null)

  const bodyLockEnabledRef = useRef(false)
  const setDirectionFnRef = useRef<(() => void) | null>(null)
  const rootElemRef = useRef<Window | Element>(null)
  const changedOrderForRef = useRef<string | null>(null)
  const typeaheadRef = useRef({ query: '', time: 0 })
  const searchCacheRef = useRef<Record<string, { i: number }[]> | null>(
    null
  )
  const metaRef = useRef({
    cmd: false,
    ctrl: false,
    shift: false,
    alt: false,
  })
  const outsideClickRef = useRef<DetectOutsideClickClass | null>(null)
  const isOpenRef = useRef(false)

  // --- Methods ---

  const enableBodyLock = useCallback(() => {
    if (_refUl.current) {
      bodyLockEnabledRef.current = true
      disableBodyScroll(_refUl.current)
    }
  }, [])

  const disableBodyLockFn = useCallback(() => {
    if (bodyLockEnabledRef.current && _refUl.current) {
      bodyLockEnabledRef.current = false
      enableBodyScroll(_refUl.current)
    }
  }, [])

  const correctHiddenView = useCallback(() => {
    if (!_refShell.current || !_refUl.current) {
      return // stop here
    }

    try {
      const spaceToLeft = getOffsetLeft(_refUl.current)
      const spaceToRight =
        window.innerWidth -
        (getOffsetLeft(_refUl.current) + _refUl.current.offsetWidth)

      const shellStyle = _refShell.current.style

      if (spaceToLeft < 0) {
        shellStyle.transform =
          'translateX(' + Math.abs(spaceToLeft / 16) + 'rem)'
      } else if (spaceToRight < 0) {
        shellStyle.transform = 'translateX(' + spaceToRight / 16 + 'rem)'
      } else {
        if (shellStyle.transform) {
          shellStyle.transform = ''
        }
      }
    } catch (e) {
      //
    }
  }, [])

  const removeDirectionObserver = useCallback(() => {
    disableBodyLockFn()

    clearTimeout(directionTimeoutRef.current)
    if (typeof window !== 'undefined' && setDirectionFnRef.current) {
      rootElemRef.current?.removeEventListener(
        'scroll',
        setDirectionFnRef.current
      )

      if (typeof window.visualViewport !== 'undefined') {
        window.visualViewport.removeEventListener(
          'scroll',
          setDirectionFnRef.current
        )
        window.visualViewport.removeEventListener(
          'resize',
          setDirectionFnRef.current
        )
      } else {
        window.removeEventListener('resize', setDirectionFnRef.current)
      }

      setDirectionFnRef.current = null
    }
  }, [disableBodyLockFn])

  const setDirectionObserver = useCallback(() => {
    if (
      typeof window === 'undefined' ||
      typeof document === 'undefined' ||
      !(stateRef.current.wrapperElement || _refRoot.current)
    ) {
      return undefined
    }

    const {
      enableBodyLock: useBodyLockProp,
      scrollable,
      minHeight,
      maxHeight,
      onResize,
      pageOffset,
      observerElement,
      direction: directionProp,
    } = propsRef.current

    const useBodyLock = useBodyLockProp
    const isScrollable = scrollable
    const customMinHeight = parseFloat(minHeight as string) * 16
    const customMaxHeight = parseFloat(maxHeight as string) || 0

    let customElem =
      typeof observerElement === 'string'
        ? document.querySelector(observerElement)
        : null

    if (!customElem) {
      customElem = getClosestScrollViewElement(_refRoot.current)
    }

    removeDirectionObserver()

    const directionOffset = 96
    const spaceToTopOffset = 2 * 16
    const spaceToBottomOffset = 2 * 16
    const elem = stateRef.current.wrapperElement || _refRoot.current
    const getSpaceToBottom = ({ rootElem, pageYOffset }) => {
      const top = getOffsetTop(elem) - pageYOffset
      const { below: spaceToBottom } = getAvailableSpace(
        {
          top,
          bottom: top + elem.offsetHeight,
        },
        { viewport: { top: 0, bottom: rootElem.clientHeight } }
      )

      const html = document.documentElement
      if (spaceToBottom < customMinHeight && rootElem !== html) {
        return getSpaceToBottom({
          rootElem: html,
          pageYOffset,
        })
      }

      return spaceToBottom
    }

    // The on-screen keyboard in iOS Safari covers the bottom of the page.
    // Only the visual viewport is reduced by it.
    const getVisibleSpaceToBottom = (elem: HTMLElement) => {
      const viewport = window.visualViewport
      if (!viewport) {
        return Infinity
      }

      const visibleBottom =
        getFixedPositionOrigin().top + viewport.offsetTop + viewport.height

      return visibleBottom - elem.getBoundingClientRect().bottom
    }

    const calculateMaxHeight = () => {
      const rootElem = customElem || document.documentElement

      const pageYOffset = !isNaN(parseFloat(pageOffset as string))
        ? parseFloat(pageOffset as string)
        : rootElem.scrollTop
      const spaceToTop =
        getOffsetTop(elem) + elem.offsetHeight - pageYOffset
      const spaceToBottom = Math.min(
        getSpaceToBottom({
          rootElem,
          pageYOffset,
        }),
        getVisibleSpaceToBottom(elem)
      )

      let direction = directionProp
      if (!direction || direction === 'auto') {
        direction =
          Math.max(spaceToBottom - directionOffset, directionOffset) <
            customMinHeight && spaceToTop > customMinHeight
            ? 'top'
            : 'bottom'
      }

      let maxH = customMaxHeight
      if (!(maxH > 0)) {
        if (direction === 'top') {
          maxH =
            spaceToTop -
            ((stateRef.current.wrapperElement || _refRoot.current)
              .offsetHeight || 0) -
            spaceToTopOffset
        }

        if (direction === 'bottom') {
          maxH = spaceToBottom - spaceToBottomOffset
        }

        const vh = getViewportBounds().height * (isScrollable ? 0.7 : 0.9)

        if (maxH > vh) {
          maxH = vh
        }

        maxH = roundToNearest(maxH, 8) / 16
      }

      return { direction, maxHeight: maxH }
    }

    const renderDirection = () => {
      try {
        const { direction, maxHeight: mh } = calculateMaxHeight()

        if (propsRef.current.direction === 'auto') {
          mergeState({ direction })
        }
        mergeState({ maxHeight: mh })

        if (onResize) {
          dispatchCustomElementEvent(stateRef.current, 'onResize', {
            direction,
            maxHeight: mh,
          })
        }
      } catch (e) {
        warn('List could not set onResize:', e)
      }

      window?.requestAnimationFrame?.(correctHiddenView) ||
        correctHiddenView()
    }

    // debounce
    setDirectionFnRef.current = () => {
      clearTimeout(directionTimeoutRef.current)
      directionTimeoutRef.current = setTimeout(renderDirection, 50)
    }

    rootElemRef.current = customElem || window
    rootElemRef.current.addEventListener(
      'scroll',
      setDirectionFnRef.current
    )

    if (typeof window.visualViewport !== 'undefined') {
      window.visualViewport.addEventListener(
        'scroll',
        setDirectionFnRef.current
      )
      window.visualViewport.addEventListener(
        'resize',
        setDirectionFnRef.current
      )
    } else {
      window.addEventListener('resize', setDirectionFnRef.current)
    }

    if (useBodyLock) {
      enableBodyLock()
    }

    renderDirection()
  }, [
    removeDirectionObserver,
    mergeState,
    correctHiddenView,
    enableBodyLock,
  ])

  const findItemByValue = useCallback((value, time = Date.now()) => {
    if (propsRef.current.skipKeysearch) {
      return undefined
    }

    let index = -1

    try {
      value = String(value).toLowerCase()

      // Characters typed in quick succession search together, so "21" finds "21"
      if (value.length === 1) {
        const typeahead = typeaheadRef.current
        typeahead.query =
          time - typeahead.time > 1000 ? value : typeahead.query + value
        typeahead.time = time

        // A repeated character keeps cycling through the items that start with it
        const query = typeahead.query
        if (query.length > 1 && query !== value.repeat(query.length)) {
          searchCacheRef.current = null
          changedOrderForRef.current = null

          return stateRef.current.data.findIndex((itemData) =>
            String(
              parseContentTitle(itemData, {
                separator: ' ',
                removeNumericOnlyValues: true,
              })
            )
              .toLowerCase()
              .startsWith(query)
          )
        }
      }

      if (changedOrderForRef.current !== value) {
        searchCacheRef.current = null
        changedOrderForRef.current = null
      }

      searchCacheRef.current =
        searchCacheRef.current ||
        stateRef.current.data.reduce((acc, itemData, i) => {
          const str = String(
            parseContentTitle(itemData, {
              separator: ' ',
              removeNumericOnlyValues: true,
            })
          )

          const firstLetter = String(str[0]).toLowerCase()
          acc[firstLetter] = acc[firstLetter] || []
          acc[firstLetter].push({ i })

          return acc
        }, {})

      const found = searchCacheRef.current[value]
      index = found && found[0] && found[0].i > -1 ? found[0].i : -1

      if (found && found.length > 1) {
        found.push(found.shift())
        changedOrderForRef.current = value
      }
    } catch (e) {
      warn('List could not findItemByValue:', e)
    }

    return index
  }, [])

  const getActiveElement = useCallback(() => {
    return _refUl.current?.querySelector<HTMLLIElement>(
      'li.dnb-drawer-list__option--focus'
    )
  }, [])

  const getSelectedElement = useCallback(() => {
    return (
      _refUl.current?.querySelector<HTMLLIElement>(
        'li.dnb-drawer-list__option--selected'
      ) || _refUl.current
    )
  }, [])

  const getItemData = useCallback((element: Element) => {
    const item = parseFloat(element && element.getAttribute('data-item'))
    return isNaN(item) ? undefined : item
  }, [])

  const getElementGroup = useCallback((element: HTMLLIElement) => {
    return element?.parentElement?.classList.contains(
      'dnb-drawer-list__group'
    )
      ? (element.parentElement as HTMLUListElement)
      : null
  }, [])

  const getCurrentSelectedItem = useCallback(() => {
    const elem = getSelectedElement()
    return (
      getItemData(elem) ??
      (listDriverRef.current ? stateRef.current.selectedItem : undefined)
    )
  }, [getSelectedElement, getItemData])

  const getCurrentActiveItem = useCallback(() => {
    const elem = getActiveElement()
    return (
      getItemData(elem) ??
      (listDriverRef.current ? stateRef.current.activeItem : undefined)
    )
  }, [getActiveElement, getItemData])

  const getNextActiveItem = useCallback(() => {
    if (listDriverRef.current) {
      const { itemIds } = listDriverRef.current
      const currentIndex = itemIds.indexOf(
        Number(stateRef.current.activeItem)
      )
      return itemIds[currentIndex + 1]
    }

    const activeElement = getActiveElement()

    const elem =
      activeElement?.nextElementSibling ||
      getElementGroup(
        activeElement
      )?.nextElementSibling?.querySelector<HTMLLIElement>(
        'li.dnb-drawer-list__option.first-of-type'
      )

    return getItemData(elem)
  }, [getActiveElement, getElementGroup, getItemData])

  const getPrevActiveItem = useCallback(() => {
    if (listDriverRef.current) {
      const { itemIds } = listDriverRef.current
      const currentIndex = itemIds.indexOf(
        Number(stateRef.current.activeItem)
      )
      return itemIds[currentIndex - 1]
    }

    const activeElement = getActiveElement()

    const elem =
      (activeElement?.previousElementSibling?.classList.contains(
        'dnb-drawer-list__option'
      ) &&
        activeElement?.previousElementSibling) ||
      getElementGroup(
        activeElement
      )?.previousElementSibling?.querySelector<HTMLLIElement>(
        'li.dnb-drawer-list__option.last-of-type'
      )

    return getItemData(elem)
  }, [getActiveElement, getElementGroup, getItemData])

  const getFirstItem = useCallback(() => {
    if (listDriverRef.current) {
      return listDriverRef.current.itemIds[0]
    }

    const elem = _refUl.current?.querySelector<HTMLLIElement>(
      'li.dnb-drawer-list__option.first-item'
    )
    return getItemData(elem)
  }, [getItemData])

  const getLastItem = useCallback(() => {
    if (listDriverRef.current) {
      return listDriverRef.current.itemIds.slice(-1)[0]
    }

    const elem = _refUl.current?.querySelector<HTMLLIElement>(
      'li.dnb-drawer-list__option.last-item'
    )
    return getItemData(elem)
  }, [getItemData])

  const registerListDriver = useCallback(
    (driver: {
      itemIds: number[]
      scrollToItem: (itemId: number, smooth: boolean) => void
    }) => {
      listDriverRef.current = driver
      return () => {
        if (listDriverRef.current === driver) {
          listDriverRef.current = null
        }
      }
    },
    []
  )

  /**
   * Returns the first anchor element within the given element, or null if none found.
   *
   * @param  {Element} element The element to begin with
   * @return {Element} Found element or `null`
   */
  const getAnchorElem = useCallback((element) => {
    try {
      return element?.querySelector('a:first-of-type')
    } catch (e) {
      return null
    }
  }, [])

  const setActiveState = useCallback((active: boolean) => {
    if (typeof document !== 'undefined') {
      try {
        if (active) {
          document.documentElement.setAttribute(
            'data-dnb-drawer-list-active',
            String(stateRef.current.id)
          )
        } else {
          document.documentElement.removeAttribute(
            'data-dnb-drawer-list-active'
          )
        }
      } catch (e) {
        warn(
          'DrawerList: Error on set "data-dnb-drawer-list-active" by using element.setAttribute()',
          e
        )
      }
    }
  }, [])

  const scrollToItem: DrawerListProviderProps['scrollToItem'] =
    useCallback(
      (activeItem, { scrollTo = true, element } = {}) => {
        clearTimeout(scrollTimeoutRef.current)

        scrollTimeoutRef.current = setTimeout(() => {
          if (_refUl.current && parseFloat(activeItem as string) > -1) {
            try {
              if (listDriverRef.current) {
                listDriverRef.current.scrollToItem(
                  Number(activeItem),
                  scrollTo !== false
                )
                return
              }

              const ulElement = _refUl.current
              const liElement =
                element || getActiveElement() || getSelectedElement()
              if (liElement) {
                const instantScroll =
                  scrollTo === false ||
                  Boolean(
                    (window as Window & { IS_TEST?: boolean })['IS_TEST']
                  )

                if (propsRef.current.inline) {
                  const listRect = ulElement.getBoundingClientRect()
                  const itemRect = liElement.getBoundingClientRect()
                  const top = itemRect.top - listRect.top - 8
                  const bottom =
                    itemRect.bottom -
                    listRect.top -
                    ulElement.clientHeight +
                    8
                  const offset = top < 0 ? top : bottom > 0 ? bottom : 0

                  // Reveal only the hidden edge, without scrolling the page.
                  if (offset) {
                    ulElement.scrollTo({
                      top: ulElement.scrollTop + offset,
                      behavior: instantScroll ? 'instant' : 'auto',
                    })
                  }
                } else if (instantScroll) {
                  // must have both css and js use "auto" to get instant scroll.
                  ulElement.style.scrollBehavior = 'auto'

                  // Scroll only the container (not the page) to place the selected item in view
                  const top = liElement.offsetTop

                  if (stateRef.current.direction === 'top') {
                    // When pointing upwards, place selected item at the bottom
                    const bottomAlignedTop =
                      top -
                      ulElement.clientHeight +
                      liElement.offsetHeight +
                      8 // 8px to account for container bottom padding

                    ulElement.scrollTop = Math.max(0, bottomAlignedTop)
                  } else {
                    // When pointing downwards, place selected item at the top
                    ulElement.scrollTop = top - 8 // 8px to account for container top padding
                  }
                } else if (liElement.scrollIntoView) {
                  liElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                  })
                } else {
                  const top = liElement.offsetTop - 8

                  if (ulElement.scrollTo) {
                    ulElement.scrollTo({
                      top,
                      behavior: 'smooth',
                    })
                  } else if (ulElement.scrollTop) {
                    ulElement.scrollTop = top
                  }
                }

                if (instantScroll) {
                  // reset behaviour after scrolling
                  ulElement.style.scrollBehavior = ''
                }

                if (!propsRef.current.preventFocus) {
                  liElement.focus({
                    preventScroll: true,
                  })
                  dispatchCustomElementEvent(
                    { props: propsRef.current, state: stateRef.current },
                    'onOpenFocus',
                    {
                      element: liElement,
                    }
                  )
                }
              } else {
                warn('The DrawerList item was not a DOM Element')
              }
            } catch (e) {
              warn('List could not scroll into element:', e)
            }
          }
        }, 1)
      },
      [getActiveElement, getSelectedElement]
    )

  const setActiveItemAndScrollToIt = useCallback(
    (
      activeItem,
      { fireSelectEvent = false, scrollTo = true, event = null } = {}
    ) => {
      mergeState({ activeItem }, () => {
        if (parseFloat(activeItem) === -1) {
          // Keep focus on the Autocomplete input and preserve the current
          // focus when the list is rendered inline.
          if (
            !propsRef.current.inline &&
            document.activeElement?.tagName !== 'INPUT'
          ) {
            _refUl.current?.focus({ preventScroll: true })
          }

          dispatchCustomElementEvent(
            { props: propsRef.current, state: stateRef.current },
            'onOpenFocus',
            {
              element: _refUl.current,
            }
          )
        } else if (parseFloat(activeItem) > -1) {
          const { selectedItem } = stateRef.current

          if (fireSelectEvent) {
            const attributes = attributesRef.current
            const ret = dispatchCustomElementEvent(
              stateRef.current,
              'onSelect',
              {
                activeItem,
                value: getSelectedItemValue(
                  selectedItem,
                  stateRef.current
                ),
                data: getEventData(activeItem, stateRef.current.data),
                event,
                attributes,
              }
            )
            if (ret === false) {
              return // stop here!
            }
          }

          if (propsRef.current.noAnimation && !propsRef.current.inline) {
            scrollTo = false
          }

          scrollToItem(activeItem, { scrollTo })
        }
      })
    },
    [mergeState, scrollToItem]
  )

  const setWrapperElement = useCallback(
    (wrapperElement = propsRef.current.wrapperElement) => {
      if (typeof wrapperElement === 'string') {
        wrapperElement =
          typeof document !== 'undefined'
            ? document.querySelector<HTMLElement>(wrapperElement)
            : undefined
      }

      if (wrapperElement !== stateRef.current.wrapperElement) {
        mergeState({ wrapperElement })
      }

      return selfRef.current
    },
    [mergeState]
  )

  // Stable event handlers for addEventListener
  const setMetaKey = useCallback((e: KeyboardEvent) => {
    metaRef.current = {
      cmd: e.metaKey,
      ctrl: e.ctrlKey,
      shift: e.shiftKey,
      alt: e.altKey,
    }
  }, [])

  const onKeyUpHandlerRef = useRef<(e: KeyboardEvent) => void>(null)

  const onKeyDownHandlerRef = useRef<(e: KeyboardEvent) => void>(null)

  // These stable wrappers delegate to the refs
  const onKeyUpHandler = useCallback((e: KeyboardEvent) => {
    onKeyUpHandlerRef.current(e)
  }, [])

  const onKeyDownHandler = useCallback((e: KeyboardEvent) => {
    onKeyDownHandlerRef.current(e)
  }, [])

  onKeyUpHandlerRef.current = (e) => {
    setMetaKey(e)
  }

  const removeOutsideClickObserver = useCallback(() => {
    if (outsideClickRef.current) {
      outsideClickRef.current.remove()
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', onKeyDownHandler, true)
      document.removeEventListener('keyup', onKeyUpHandler, true)
    }
  }, [onKeyDownHandler, onKeyUpHandler])

  const setOutsideClickObserver = useCallback(() => {
    removeOutsideClickObserver()

    outsideClickRef.current = detectOutsideClick(
      [
        { current: stateRef.current.wrapperElement },
        _refRoot,
        _refUl,
        propsRef.current._refResults,
      ],
      ({ event }) => {
        setHiddenFnRef.current({
          preventHideFocus:
            propsRef.current.inline ||
            event.type !== 'keydown' ||
            (event as KeyboardEvent).key !== 'Tab',
        })
      },
      { includedKeys: ['Tab'] }
    )

    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', onKeyDownHandler, true)
      document.addEventListener('keyup', onKeyUpHandler, true)
    }
  }, [removeOutsideClickObserver, onKeyDownHandler, onKeyUpHandler])

  const addObservers = useCallback(() => {
    if (!propsRef.current.inline) {
      setDirectionObserver()
    }

    setOutsideClickObserver()
  }, [setDirectionObserver, setOutsideClickObserver])

  const removeObservers = useCallback(() => {
    removeDirectionObserver()
    removeOutsideClickObserver()
  }, [removeDirectionObserver, removeOutsideClickObserver])

  // Forward refs for setVisible/setHidden so they can reference each other
  const setVisibleFnRef =
    useRef<
      (
        args?: any,
        onStateComplete?: ((isVisible: boolean) => void) | null
      ) => void
    >(null)
  const setHiddenFnRef =
    useRef<
      (
        args?: any,
        onStateComplete?: ((isVisible: boolean) => void) | null
      ) => void
    >(null)

  const setVisible = useCallback((args = {}, onStateComplete = null) => {
    setVisibleFnRef.current(args, onStateComplete)
  }, [])

  const setHidden = useCallback((args = {}, onStateComplete = null) => {
    setHiddenFnRef.current(args, onStateComplete)
  }, [])

  setVisibleFnRef.current = (args = {}, onStateComplete = null) => {
    if (
      stateRef.current.open &&
      stateRef.current.hidden === false &&
      (!propsRef.current.inline || isOpenRef.current)
    ) {
      if (typeof onStateComplete === 'function') {
        onStateComplete(true)
      }
      return // stop
    }

    clearTimeout(showTimeoutRef.current)
    clearTimeout(hideTimeoutRef.current)

    searchCacheRef.current = null
    typeaheadRef.current.query = ''

    const handleSingleComponentCheck = () => {
      mergeState({
        hidden: false,
        open: true,
      })

      const animationDelayHandler = () => {
        isOpenRef.current = true
        mergeState({ isOpen: true })

        if (typeof onStateComplete === 'function') {
          onStateComplete(true)
        }

        setActiveState(true)
      }

      if (propsRef.current.noAnimation) {
        if (process.env.NODE_ENV === 'test') {
          animationDelayHandler()
        } else {
          clearTimeout(showTimeoutRef.current)
          showTimeoutRef.current = setTimeout(animationDelayHandler, 0)
        }
      } else {
        clearTimeout(showTimeoutRef.current)
        showTimeoutRef.current = setTimeout(
          animationDelayHandler,
          DrawerListProvider.blurDelay
        )
      }

      const { selectedItem, activeItem } = stateRef.current
      const newActiveItem =
        parseFloat(selectedItem as string) > -1 ? selectedItem : activeItem
      dispatchCustomElementEvent(stateRef.current, 'onOpen', {
        ...args,
        data: getEventData(newActiveItem, stateRef.current.data),
        attributes: attributesRef.current,
        ulElement: _refUl.current,
      })

      setActiveItemAndScrollToIt(
        parseFloat(newActiveItem as string) > -1 ? newActiveItem : -1,
        { scrollTo: false }
      )
    }

    if (isOpenRef.current && !propsRef.current.noAnimation) {
      clearTimeout(hideTimeoutRef.current)
      hideTimeoutRef.current = setTimeout(
        handleSingleComponentCheck,
        DrawerListProvider.blurDelay
      )
    } else {
      handleSingleComponentCheck()
    }
  }

  setHiddenFnRef.current = (args = {}, onStateComplete = null) => {
    if (!stateRef.current.open || propsRef.current.preventClose) {
      if (typeof onStateComplete === 'function') {
        onStateComplete(false)
      }
      return // stop here
    }

    clearTimeout(showTimeoutRef.current)
    clearTimeout(hideTimeoutRef.current)

    const { selectedItem, activeItem } = stateRef.current
    const res = dispatchCustomElementEvent(stateRef.current, 'onClose', {
      ...args,
      data: getEventData(
        parseFloat(selectedItem as string) > -1
          ? selectedItem
          : activeItem,
        stateRef.current.data
      ),
      attributes: attributesRef.current,
    })

    if (res !== false) {
      mergeState({ open: false })

      const delayHandler = () => {
        removeObservers()

        mergeState({
          hidden: true,
          isOpen: false,
        })
        if (typeof onStateComplete === 'function') {
          onStateComplete(false)
        }
        isOpenRef.current = false

        setActiveState(false)
      }

      if (propsRef.current.noAnimation) {
        delayHandler()
      } else {
        clearTimeout(hideTimeoutRef.current)
        hideTimeoutRef.current = setTimeout(
          delayHandler,
          DrawerListProvider.blurDelay
        )
      }
    }
  }

  const toggleVisible = useCallback(
    (...args) => {
      return stateRef.current.open
        ? setHidden(...args)
        : setVisible(...args)
    },
    [setHidden, setVisible]
  )

  const setDataHandler = useCallback(
    (data, cb = null, { overwriteOriginalData = false } = {}) => {
      if (!data) {
        return undefined
      }

      if (typeof data === 'function') {
        data = getData(data)
      }

      data = normalizeData(data)

      mergeState(
        {
          data,
          originalData: overwriteOriginalData
            ? data
            : stateRef.current.originalData,
        },
        () => {
          typeof cb === 'function' && cb(data)
        }
      )

      return selfRef.current
    },
    [mergeState]
  )

  const setStateHandler = useCallback(
    (state, cb = null) => {
      mergeState({ ...state }, cb)
      return selfRef.current
    },
    [mergeState]
  )

  const selectItem = useCallback(
    (
      itemToSelect,
      {
        fireSelectEvent = false,
        event = null,
        closeOnSelection = false,
      } = {}
    ) => {
      if (event && (propsRef.current.disabled || skeletonRef.current)) {
        return false
      }

      if (itemToSelect === -1) {
        itemToSelect = null
      }

      const data =
        getEventData(itemToSelect, stateRef.current.data) || null
      const value = getSelectedItemValue(itemToSelect, stateRef.current)
      const attributes = attributesRef.current
      const attr = {
        selectedItem: itemToSelect,
        value,
        data,
        event,
        attributes,
      }

      if (data?.disabled) {
        return false
      }

      const res = dispatchCustomElementEvent(
        stateRef.current,
        'onPreChange',
        attr
      )

      if (res === false) {
        return res // stop here
      }

      if (hasSelectedText()) {
        const elem = getSelectedTextElement()
        const isInput =
          elem instanceof Element
            ? getClosestParent('dnb-input', elem)
            : null
        if (!isInput) {
          return // stop here
        }
      }

      const { keepOpen, preventSelection } = propsRef.current

      const doCallOnChange =
        parseFloat(itemToSelect) > -1 &&
        itemToSelect !== stateRef.current.selectedItem
      const onSelectionIsComplete = () => {
        if (doCallOnChange) {
          dispatchCustomElementEvent(stateRef.current, 'onChange', attr)
        }
        if (fireSelectEvent) {
          dispatchCustomElementEvent(stateRef.current, 'onSelect', {
            ...attr,
            activeItem: itemToSelect,
          })
        }

        if (closeOnSelection && !keepOpen) {
          setHidden()
        }
      }

      if (preventSelection) {
        onSelectionIsComplete()
      } else {
        mergeState(
          {
            selectedItem: itemToSelect,
            activeItem: itemToSelect,
          },
          onSelectionIsComplete
        )
      }
    },
    [mergeState, setHidden]
  )

  const selectItemAndClose = useCallback(
    (itemToSelect, args: any = {}) => {
      args.closeOnSelection = true
      return selectItem(itemToSelect, args)
    },
    [selectItem]
  )

  // Update onKeyDownHandler ref with latest implementation
  onKeyDownHandlerRef.current = (e) => {
    const key = e.key

    if (/Meta|Alt|Shift|Control/.test(key)) {
      setMetaKey(e)
    }

    dispatchCustomElementEvent(stateRef.current, 'onKeyDown', {
      event: e,
      key,
    })

    if (propsRef.current.preventClose || propsRef.current.inline) {
      let isSameDrawer = false
      try {
        const activeElement = document.activeElement
        const ulElem = getClosestParent(
          'dnb-drawer-list__options',
          activeElement
        )

        isSameDrawer =
          ulElem === _refUl.current ||
          ulElem?.getAttribute('id') === stateRef.current.id ||
          activeElement?.getAttribute('aria-controls') ===
            `${stateRef.current.id}-ul`
      } catch (err) {
        warn(err)
      }
      if (!isSameDrawer && key !== 'Tab') {
        return // stop here
      }
    }

    if (!stateRef.current.isOpen) {
      // Handle Escape during the opening delay too, so a surrounding Dialog stays open
      if (key === 'Escape' && stateRef.current.open) {
        setHidden({ event: e })
        e.preventDefault()
        e.stopPropagation()
      }
      return // stop here
    }

    if (
      (stateRef.current.ignoreEvents || skeletonRef.current) &&
      key !== 'Tab'
    ) {
      return // stop here
    }

    if (propsRef.current.inline && key === 'Tab') {
      return // stop here
    }

    let activeItem = parseFloat(stateRef.current.activeItem as string)

    if (isNaN(activeItem)) {
      activeItem = -1
    }

    const total = stateRef.current.data && stateRef.current.data.length - 1

    // Moving with the keyboard ends the search, so a following space selects
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'PageUp',
        'PageDown',
        'Home',
        'End',
      ].includes(key)
    ) {
      typeaheadRef.current.query = ''
    }

    switch (key) {
      case 'ArrowUp':
        {
          e.preventDefault()
          activeItem = getPrevActiveItem() ?? getLastItem()
        }
        break

      case 'ArrowDown':
        {
          e.preventDefault()
          activeItem = getNextActiveItem() ?? getFirstItem()
        }
        break

      case 'PageUp':
      case 'Home':
        {
          e.preventDefault()
          activeItem = getFirstItem() ?? 0
        }
        break

      case 'PageDown':
      case 'End':
        {
          e.preventDefault()
          activeItem = getLastItem() ?? total
        }
        break

      case 'Enter':
      case ' ':
        {
          if ((e.target as HTMLElement).tagName === 'A') {
            ;(e.target as HTMLElement).dispatchEvent(
              new MouseEvent('click')
            )
            setHidden()
            return // stop here
          }

          // A space typed during a search is part of it, like in a native select
          if (
            key === ' ' &&
            !propsRef.current.skipKeysearch &&
            typeaheadRef.current.query &&
            e.timeStamp - typeaheadRef.current.time <= 1000
          ) {
            e.preventDefault()
            const searchIndex = findItemByValue(key, e.timeStamp)
            if (searchIndex > -1) {
              activeItem = searchIndex
            }
            break
          }

          activeItem = Number(
            getCurrentActiveItem() ?? getCurrentSelectedItem()
          )

          if (
            propsRef.current.skipKeysearch
              ? activeItem > -1 && key !== ' '
              : true
          ) {
            e.preventDefault()
            const result = selectItemAndClose(activeItem, {
              fireSelectEvent: true,
              event: e,
            })
            if (result === false) {
              return // stop here
            }
          }
        }
        break

      case 'Escape':
        {
          setHidden({ event: e })
          e.preventDefault()
          e.stopPropagation()
        }
        break

      case 'Tab':
        {
          if (activeItem > -1) {
            const activeElement = getActiveElement()
            const activeElementHasAnchor = Boolean(
              getAnchorElem(activeElement)
            )

            _hasFocusOnElementRef.current = activeElementHasAnchor

            if (activeElementHasAnchor) {
              e.stopPropagation()

              const currentActiveElement = getClosestParent(
                'dnb-drawer-list__option',
                document.activeElement,
                true
              )

              if (currentActiveElement !== activeElement) {
                const createTabElem = () => {
                  try {
                    const elem = document.createElement('BUTTON')
                    elem.setAttribute(
                      'style',
                      'opacity:0;position:absolute;'
                    )
                    const focus = () => {
                      prevActiveElement.focus()
                      elem.removeEventListener('focus', focus)
                      activeElement.removeChild(after)
                      activeElement.removeChild(before)
                      _hasFocusOnElementRef.current = false
                    }
                    elem.addEventListener('focus', focus)
                    return elem
                  } catch (err) {
                    //
                  }

                  return undefined
                }

                const prevActiveElement =
                  document.activeElement as HTMLElement
                const after = createTabElem()
                const before = createTabElem()

                // focus active element before Tab focus is handled by browser
                activeElement.focus()

                const insertElem = () => {
                  try {
                    activeElement.appendChild(after)
                    activeElement.insertBefore(
                      before,
                      activeElement.firstChild
                    )
                  } catch (err) {
                    //
                  }
                }

                if (typeof window.requestAnimationFrame === 'function') {
                  window.requestAnimationFrame(insertElem)
                } else {
                  insertElem()
                }
              }

              return // stop here
            } else if (propsRef.current.preventClose) {
              activeItem = -1
            }
          }

          setHidden({ event: e })
        }
        break

      default:
        {
          // Shortcuts such as Ctrl+C do not search; AltGr (Ctrl+Alt) types a character
          if (e.metaKey || (e.ctrlKey && !e.altKey)) {
            break
          }

          // The time the key was typed, also when a slow render delays it
          const searchIndex = findItemByValue(e.key, e.timeStamp)
          if (searchIndex > -1) {
            activeItem = searchIndex
          }
        }
        break
    }

    if (
      activeItem === -1 &&
      _refUl.current &&
      typeof document !== 'undefined'
    ) {
      const ulElem = getClosestParent(
        'dnb-drawer-list__options',
        document.activeElement
      )

      if (ulElem === _refUl.current) {
        mergeState({
          activeItem,
        })
        _refUl.current.focus({ preventScroll: true })
        dispatchCustomElementEvent(stateRef.current, 'handleDismissFocus')
      }
    } else if (
      activeItem > -1 &&
      activeItem !== stateRef.current.activeItem
    ) {
      setActiveItemAndScrollToIt(activeItem, {
        fireSelectEvent: true,
        event: e,
      })
    }
  }

  // --- Lifecycle effects ---

  useMountEffect(() => {
    if (propsRef.current.open) {
      setVisible()
    }

    return () => {
      clearTimeout(showTimeoutRef.current)
      clearTimeout(hideTimeoutRef.current)
      clearTimeout(scrollTimeoutRef.current)
      clearTimeout(directionTimeoutRef.current)

      isOpenRef.current = false
      removeObservers()
      setActiveState(false)
    }
  })

  // Sync visibility when the open prop changes
  useUpdateEffect(() => {
    if (props.open !== null) {
      if (props.open) {
        setVisible()
      } else if (props.open === false) {
        setHidden()
      }
    }
  }, [props.open, setVisible, setHidden])

  // Focus and recalculate scroll observer when data changes
  const prevDataRef = useRef(props.data)
  const prevDirectionRef = useRef(stateRef.current.direction)
  useEffect(() => {
    _hasFocusOnElementRef.current = false
    if (stateRef.current.open) {
      if (
        !propsRef.current.inline &&
        props.data !== prevDataRef.current &&
        typeof document !== 'undefined' &&
        document.activeElement?.tagName === 'BODY'
      ) {
        _refUl.current?.focus()
      }
    }
    prevDataRef.current = props.data
    prevDirectionRef.current = stateRef.current.direction
  })

  // --- Render ---

  // API object for method chaining
  const selfRef = useRef<DrawerListProviderChainable>(null)
  selfRef.current = {
    setVisible,
    setHidden,
    toggleVisible,
    setWrapperElement,
    setData: setDataHandler,
    setState: setStateHandler,
    selectItem,
    selectItemAndClose,
    scrollToItem,
    registerListDriver,
    setActiveItemAndScrollToIt,
    addObservers,
    removeObservers,
  }

  return (
    <DrawerListContext
      value={{
        ...context,
        drawerList: {
          attributes: attributesRef.current,
          _hasFocusOnElementRef,
          _refRoot,
          _refShell,
          _refUl,
          _rootElem: rootElemRef.current,
          setData: setDataHandler,
          setState: setStateHandler,
          setWrapperElement,
          addObservers,
          removeObservers,
          setVisible,
          setHidden,
          toggleVisible,
          selectItem,
          selectItemAndClose,
          scrollToItem,
          registerListDriver,
          setActiveItemAndScrollToIt,
          ...stateRef.current,
          skeleton: skeletonRef.current,
        },
      }}
    >
      {props.children}
    </DrawerListContext>
  )
}

DrawerListProviderComponent.displayName = 'DrawerListProvider'

const DrawerListProvider = memo(
  DrawerListProviderComponent
) as MemoExoticComponent<typeof DrawerListProviderComponent> & {
  blurDelay: number
}

DrawerListProvider.blurDelay = 201 // some ms more than "DrawerListSlideDown 200ms"

export default DrawerListProvider
