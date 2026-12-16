/**
 * Web Tabs Component
 *
 */

import {
  isValidElement,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  PropsWithChildren,
  ReactElement,
  ReactNode,
  WheelEvent,
  SyntheticEvent,
} from 'react'
import { clsx } from 'clsx'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import Context from '../../shared/Context'
import {
  warn,
  slugify,
  validateDOMAttributes,
  dispatchCustomElementEvent,
  getClosestParent,
  filterProps,
  combineLabelledBy,
} from '../../shared/component-helper'
import { extendPropsWithContext } from '../../shared/helpers/extendPropsWithContext'
import { useSpacing } from '../space/SpacingUtils'
import {
  createSkeletonClass,
  skeletonDOMAttributes,
} from '../skeleton/SkeletonHelper'
import Button from '../button/Button'
import Tooltip from '../tooltip/Tooltip'
import useId from '../../shared/helpers/useId'
import useIsomorphicLayoutEffect from '../../shared/helpers/useIsomorphicLayoutEffect'
import useUpdateEffect from '../../shared/helpers/useUpdateEffect'
import CustomContent from './TabsCustomContent'
import ContentWrapper from './TabsContentWrapper'
import { supportsOpenOnFind } from '../height-animation/HeightAnimation'
import {
  createSharedState,
  useDefaultSharedStateStore,
  useSharedState,
  type SharedStateReturn,
} from '../../shared/helpers/useSharedState'
import type { TabsContent, TabsProps, TabsSelectedKey } from './types'

export type * from './types'

type TabDataItem = {
  title: string | ReactNode | (() => ReactNode)
  key: string | number
  selected?: boolean
  disabled?: boolean
  tooltip?: ReactNode
  content?: TabsContent
  [key: string]: unknown
}

type SharedState = SharedStateReturn<Record<string, unknown>> & {
  subscribe: (subscriber: () => void) => void
  unsubscribe: (subscriber: () => void) => void
}

const tabsDefaultProps: Record<string, unknown> = {
  data: null,
  content: null,
  contentStyle: null,
  contentInnerSpace: { top: 'large' },
  label: null,
  tabElement: 'button',
  selectedKey: null,
  align: 'left',
  tabsStyle: null,
  tabsInnerSpace: undefined,
  noBorder: false,
  navButtonEdge: false,
  onOpenTabNavigationFn: null,
  keepInDOM: false,
  openOnFind: false,
  preventRerender: false,
  scroll: null,
  skeleton: null,
  id: null,
  className: null,
  children: null,
  render: null,
  onChange: null,
  onMouseEnter: null,
  onClick: null,
  onFocus: null,
  breakout: true,
}

function getSelectedKeyOrFallback(
  selectedKey: TabsSelectedKey | null,
  data: TabDataItem[]
) {
  let useKey = selectedKey

  // 1. if selectedKey is null/undefined then try to get it from data
  if (!useKey) {
    useKey =
      data.reduce<TabsSelectedKey | null>(
        (acc, { selected, key }) => (selected ? key : acc),
        null
      ) ||
      (data[0] && data[0].key)
  } else {
    // 2. check if the key is valid
    // just to make sure we never get an empty content
    const keyExists = data.findIndex(({ key }) => key == selectedKey)
    if (keyExists === -1) {
      // key did not exists, so we get the first one
      useKey = data[0] && data[0].key
    }
  }

  return useKey
}

function getData(props: TabsProps) {
  const addReactElement = (
    list: TabDataItem[],
    reactElem: ReactElement,
    reactElemIndex?: number
  ) => {
    if (reactElem && reactElem.type === CustomContent) {
      // tabs data from main prop
      const dataProps =
        (props.children &&
          Array.isArray(props.children) &&
          props.children[reactElemIndex]) ||
        {}

      // props from the "CustomContent" Component
      const componentProps = {
        ...(reactElem.props as Record<string, unknown>),
      }
      if (componentProps.title === null) {
        delete componentProps.title
      }

      const {
        title,
        key: _key,
        hash,
        ...rest
      } = {
        ...dataProps,
        ...componentProps,
        ...{ children: null }, // remove children, if there is some
      }

      list.push({
        title,
        key: (!_key && hash ? hash : _key) || slugify(title),
        content: reactElem, // can be a Node or a Function
        ...rest,
      })
    }
  }

  let res = []

  // check if we have to use the children prop to prepare our data
  const data = !props.data && props.children ? props.children : props.data

  // if it is an array containing React Components - collect data from Tabs.Content component
  if (
    Array.isArray(props.children) &&
    props.children.some(
      (element) => typeof element === 'function' || isValidElement(element)
    )
  ) {
    res = props.children.reduce((list, reactElem, i) => {
      addReactElement(list, reactElem, i)
      return list
    }, [])
  }

  // if it is a single React Component - collect data from Tabs.Content component
  if (
    !Array.isArray(props.children) &&
    (typeof props.children === 'function' ||
      isValidElement(props.children))
  ) {
    addReactElement(res, props.children as ReactElement)
  }

  // continue, while the children didn't contain our data
  if (!(res && res.length > 0)) {
    // if data is array, it looks good!
    if (props.data && Array.isArray(data)) {
      res = data

      // it may be a json
    } else if (typeof data === 'string') {
      res = data[0] === '[' ? JSON.parse(data) : []

      // but it may also be an object
    } else if (data && typeof data === 'object') {
      res = Object.entries(data).reduce((acc, [key, obj]) => {
        if (obj) {
          acc.push({
            key,
            ...(obj as Record<string, unknown>),
          })
        }
        return acc
      }, [])
    }
  }

  return res || []
}

function TabsComponent(ownProps: TabsProps) {
  const context = useContext(Context)

  // Extend props with context (with defaults) - do this early so sub-components can use it
  const props = extendPropsWithContext(ownProps, tabsDefaultProps, {
    skeleton: context?.skeleton,
  }) as TabsProps

  // Ref for merged props so stable sub-components can access latest values
  const propsRef = useRef(props)
  propsRef.current = props

  // Refs
  const tabsRef = useRef<HTMLDivElement>(null)
  const tablistRef = useRef<HTMLDivElement>(null)
  const selectionRef = useRef<HTMLSpanElement>(null)
  const tabRefs = useRef(
    new Map<TabDataItem['key'], { current: HTMLElement }>()
  )
  const getTabRef = (key: TabDataItem['key']) => {
    if (!tabRefs.current.has(key)) {
      tabRefs.current.set(key, { current: null })
    }
    return tabRefs.current.get(key)
  }
  const cacheRef = useRef<
    Record<
      string,
      {
        /**
         * The content to render. Can be a function, returning the current tab content `(key) => ('Current tab')`, a React Component or an object with the keys and content `{key1: 'Current tab'}`.
         */
        content: ReactNode
        [key: string]: unknown
      }
    >
  >({})
  const listenForPropChangesRef = useRef(true)

  // ID
  const _id = useId(ownProps.id)

  // Shared state
  const sharedStateRef = useRef<SharedState | null>(null)
  const propChangeRef = useRef(false)

  // Initialize data and keys
  const initialData = useRef(getData(ownProps))
  const [data, setData] = useState<TabDataItem[]>(initialData.current)
  const [selectedKey, setSelectedKey] = useState<string | number>(() =>
    getSelectedKeyOrFallback(ownProps.selectedKey, initialData.current)
  )
  const previousSelectionKeyRef = useRef(selectedKey)
  const [focusKey, setFocusKey] = useState<string | number>(selectedKey)
  const [hasScrollbar, setHasScrollbar] = useState(false)
  const [isFirst, setIsFirst] = useState<boolean | undefined>(undefined)
  const [isLast, setIsLast] = useState<boolean | undefined>(undefined)

  // Reactively reflects whether an external <Tabs.Content> tabpanel is mounted.
  // ContentWrapper registers/unregisters its presence in this shared state, so
  // the selected tab links to it only while it actually exists.
  const sharedStateStore = useDefaultSharedStateStore()
  const { data: tabPanelPresence } = useSharedState<{ count?: number }>(
    `${_id}-tabpanel-presence`,
    undefined,
    null,
    { store: sharedStateStore }
  )
  const hasTabPanel = Boolean(tabPanelPresence?.count)

  // Track previous props for getDerivedStateFromProps equivalent
  const [prevDataSource, setPrevDataSource] = useState(
    ownProps.data || ownProps.children
  )
  const [prevSelectedKey, setPrevSelectedKey] = useState(
    ownProps.selectedKey
  )

  // Sync state from props
  if (listenForPropChangesRef.current) {
    const dataSource = ownProps.data || ownProps.children
    let currentData = data
    if (prevDataSource !== dataSource) {
      setPrevDataSource(dataSource)
      const newData = getData(ownProps)
      setData(newData)
      currentData = newData
      propChangeRef.current = true
    }
    if (ownProps.selectedKey && prevSelectedKey !== ownProps.selectedKey) {
      setPrevSelectedKey(ownProps.selectedKey)
      setSelectedKey(
        getSelectedKeyOrFallback(ownProps.selectedKey, currentData)
      )
      propChangeRef.current = true
    }
  }

  // Reset listen flag after each render
  useEffect(() => {
    listenForPropChangesRef.current = true
  })

  // Store latest state in refs so stable sub-components can access them
  const dataRef = useRef(data)
  dataRef.current = data
  const selectedKeyRef = useRef(selectedKey)
  selectedKeyRef.current = selectedKey
  const focusKeyRef = useRef(focusKey)
  focusKeyRef.current = focusKey
  const hasScrollbarRef = useRef(hasScrollbar)
  hasScrollbarRef.current = hasScrollbar
  const isFirstRef = useRef(isFirst)
  isFirstRef.current = isFirst
  const isLastRef = useRef(isLast)
  isLastRef.current = isLast
  const contextRef = useRef(context)
  contextRef.current = context

  // Last position from localStorage
  const getLastPosition = () => {
    if (typeof window !== 'undefined') {
      try {
        const pos = parseFloat(
          window.localStorage.getItem(`tabs-pos-${_id}`)
        )
        window.localStorage.removeItem(`tabs-pos-${_id}`)
        return isNaN(pos) ? -1 : pos
      } catch (e) {
        warn(
          'Tabs: Failed to read last scroll position from localStorage:',
          e
        )
      }
    }
    return -1
  }

  const hasLastPosition = () => {
    return lastPositionRef.current > -1
  }

  const lastPositionRef = useRef(getLastPosition())

  const hasLastUsedTab = () => {
    if (typeof window !== 'undefined') {
      try {
        const key = window.localStorage.getItem(`tabs-last-${_id}`) || null
        window.localStorage.removeItem(`tabs-last-${_id}`)
        return key
      } catch (e) {
        warn('Tabs: Failed to read last used tab from localStorage:', e)
      }
    }
    return null
  }

  const saveLastUsedTab = () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          `tabs-last-${_id}`,
          String(selectedKeyRef.current)
        )
      } catch (e) {
        warn('Tabs: Failed to save last used tab to localStorage:', e)
      }
    }
  }

  const saveLastPosition = (position = tablistRef.current?.scrollLeft) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(`tabs-pos-${_id}`, String(position))
      } catch (e) {
        warn('Tabs: Failed to save scroll position to localStorage:', e)
      }
    }
  }

  const checkHasScrollbar = () => {
    if (!tablistRef.current) {
      return false
    }

    const tablistElem = tablistRef.current

    /**
     * Safari Desktop adds one pixel "on zoom" level 1
     * therefore we just remove it here
     */
    let tolerance = 1

    /**
     * Components placed in a tab title (e.g. Badge) may add
     * margin-right to the button for absolute positioning.
     * On the last tab, this trailing margin inflates
     * scrollWidth beyond the actual visible content.
     * Subtract the net trailing margin from the last snap
     * and its button to avoid false overflow detection.
     */
    const lastSnap = tablistElem.querySelector(
      '.dnb-tabs__button__snap:last-of-type'
    )
    if (lastSnap) {
      const lastButton = lastSnap.querySelector('.dnb-tabs__button')
      if (lastButton) {
        const buttonMargin =
          parseFloat(window.getComputedStyle(lastButton).marginRight) || 0
        const snapMargin =
          parseFloat(window.getComputedStyle(lastSnap).marginRight) || 0
        tolerance += Math.max(0, buttonMargin + snapMargin)
      }
    }

    return tablistElem.scrollWidth - tolerance > tablistElem.offsetWidth
  }

  const setLeftPosition = (scrollLeft: number) => {
    try {
      tablistRef.current.style.scrollBehavior = 'auto'
      tablistRef.current.scrollLeft = scrollLeft
      tablistRef.current.style.scrollBehavior = 'smooth'
    } catch (e) {
      warn('Tabs: Failed to set scroll position:', e)
    }
  }

  const updateScrollNavigation = useCallback(() => {
    const { scrollLeft, scrollWidth, clientWidth } = tablistRef.current
    const data = dataRef.current
    const key = selectedKeyRef.current
    setIsFirst(scrollLeft <= 1 || key === data[0]?.key)
    setIsLast(
      scrollLeft + clientWidth >= scrollWidth - 1 ||
        key === data[data.length - 1]?.key
    )
  }, [])

  const scrollToTab = useCallback(
    ({
      type,
      behavior = 'smooth',
    }: {
      type: string
      behavior?: ScrollBehavior
    }) => {
      if (typeof window === 'undefined') {
        return // stop here
      }

      if (globalThis.IS_TEST) {
        behavior = 'auto'
      }

      const delay = () => {
        try {
          if (hasScrollbarRef.current && tablistRef.current) {
            const first = tablistRef.current.querySelector(
              '.dnb-tabs__button__snap:first-of-type'
            )
            const isFirstItem = first.classList.contains(type)
            const last = tablistRef.current.querySelector(
              '.dnb-tabs__button__snap:last-of-type'
            )
            const isLastItem = last.classList.contains(type)
            const elem = tablistRef.current.querySelector(
              `.dnb-tabs__button.${type}`
            )

            const style = window.getComputedStyle(tabsRef.current)
            const margin = parseFloat(style.marginLeft)
            let padding = margin < 0 ? parseFloat(style.paddingLeft) : 0

            if (
              !isFirstItem &&
              !isLastItem &&
              parseFloat(style.paddingLeft) < 16
            ) {
              const navButton = tabsRef.current.querySelector(
                '.dnb-tabs__scroll-nav-button:first-of-type'
              )
              const additionalSpace =
                parseFloat(window.getComputedStyle(navButton).width) * 1.5

              padding += additionalSpace
            }

            const leftPadding =
              (margin < 0 ? Math.abs(margin) : 0) +
              padding +
              parseFloat(window.getComputedStyle(first).paddingLeft)
            const offsetLeft = (elem as HTMLElement).offsetLeft

            const left =
              elem && !isFirstItem ? offsetLeft - leftPadding : 0

            if (behavior === 'auto') {
              tablistRef.current.style.scrollBehavior = 'auto'
              tablistRef.current.scrollLeft = left
              tablistRef.current.style.scrollBehavior = ''
            } else {
              tablistRef.current.scrollTo({
                left,
                behavior,
              })
            }

            updateScrollNavigation()
          }
        } catch (e) {
          warn('Tabs: Failed to scroll to tab:', e)
        }
      }

      if (globalThis.IS_TEST) {
        // Run synchronously in tests to avoid rAF timing flakiness
        delay()
      } else {
        // Delay so Chrome/Safari makes the transition / animation smooth
        window.requestAnimationFrame(delay)
      }
    },
    [updateScrollNavigation]
  )

  const handleVerticalScroll = () => {
    if (
      propsRef.current.scroll &&
      tablistRef.current &&
      typeof tablistRef.current.scrollIntoView === 'function'
    ) {
      tablistRef.current.scrollIntoView({
        block: 'start',
        behavior: 'smooth',
      })
    }
  }

  const onTablistWheelHandler = (event: WheelEvent<HTMLDivElement>) => {
    if (
      event.ctrlKey ||
      event.shiftKey ||
      Math.abs(event.deltaY) <= Math.abs(event.deltaX)
    ) {
      return
    }

    event.preventDefault()
    window.scrollBy({ top: event.deltaY, behavior: 'auto' })
  }

  const setFocusOnTabButton = useCallback(() => {
    try {
      const elem = tablistRef.current.querySelector(
        '.dnb-tabs__button.focus'
      ) as HTMLElement
      elem.focus({ preventScroll: true })

      if (
        !document.getElementById(`${_id}-content`) &&
        process.env.NODE_ENV !== 'test'
      ) {
        warn(
          `Could not find the required <Tabs.Content id="${_id}-content" ... /> that provides role="tabpanel"`
        )
      }
    } catch (e) {
      warn('Tabs: Failed to set focus on tab button:', e)
    }
  }, [_id])

  const getCurrentTitle = (key?: string | number) => {
    const useKey = key ?? selectedKeyRef.current
    const current = dataRef.current.filter(({ key: k }) => k == useKey)[0]
    return (current && current.title) || null
  }

  const getStepKey = (
    useKey: string | number,
    stateKey: string | number,
    includeDisabledWithTooltip = false
  ) => {
    const currentData = dataRef.current.filter(
      ({ disabled, tooltip }) =>
        !disabled || (includeDisabledWithTooltip && Boolean(tooltip))
    )
    const currentIndex = currentData.reduce(
      (acc: number, { key }: TabDataItem, i: number) =>
        key == stateKey ? i : acc,
      -1
    )
    let nextIndex = currentIndex + Number(useKey)
    if (nextIndex < 0) {
      nextIndex = currentData.length - 1
    }
    if (nextIndex >= currentData.length) {
      nextIndex = 0
    }
    return currentData.reduce<string | number | null>(
      (acc, { key }: TabDataItem, i: number) =>
        i === nextIndex ? key : acc,
      null
    )
  }

  const getEventArgs = (args: Record<string, unknown>) => {
    const key =
      typeof args.selectedKey !== 'undefined'
        ? args.selectedKey
        : selectedKeyRef.current

    return {
      key,
      selectedKey: selectedKeyRef.current,
      focusKey: focusKeyRef.current,
      title: getCurrentTitle(key as string | number | undefined),
      ...args,
    }
  }

  const focusTab = (
    newFocusKey: string | number,
    event: SyntheticEvent | null = null,
    mode: string | null = null
  ) => {
    // for handling openPrevTab and openNextTab
    if (mode === 'step' && parseFloat(String(newFocusKey))) {
      newFocusKey = getStepKey(newFocusKey, focusKeyRef.current, true)
    }

    listenForPropChangesRef.current = false
    setFocusKey(newFocusKey)

    // setFocusOnTabButton will be called via useEffect below

    dispatchCustomElementEvent(
      { props: propsRef.current },
      'onFocus',
      getEventArgs({ event, focusKey: newFocusKey })
    )
  }

  // Focus tab button when focusKey changes
  useUpdateEffect(() => {
    setFocusOnTabButton()
  }, [focusKey])

  const openTab = (
    newSelectedKey: string | number,
    event: SyntheticEvent | Event | null = null,
    mode: string | null = null
  ) => {
    // saving the position will avoid flickering if the new tab will be done by a new page load
    saveLastPosition()
    if (!propsRef.current.onOpenTabNavigationFn) {
      saveLastUsedTab()
    }

    // for handling openPrevTab and openNextTab
    if (mode === 'step' && parseFloat(String(newSelectedKey))) {
      newSelectedKey = getStepKey(newSelectedKey, selectedKeyRef.current)
    }

    if (typeof newSelectedKey !== 'undefined') {
      listenForPropChangesRef.current = false
      setSelectedKey(newSelectedKey)
      setFocusKey(newSelectedKey)
    }

    dispatchCustomElementEvent(
      { props: propsRef.current },
      'onChange',
      getEventArgs({ event, selectedKey: newSelectedKey })
    )

    if (
      propsRef.current.onOpenTabNavigationFn &&
      typeof window !== 'undefined'
    ) {
      try {
        propsRef.current.onOpenTabNavigationFn(newSelectedKey)
      } catch (e) {
        warn('Tabs: Failed to call onOpenTabNavigationFn callback:', e)
      }
    }

    if (sharedStateRef.current) {
      sharedStateRef.current.update(
        getEventArgs({ event, selectedKey: newSelectedKey })
      )
    }
  }

  // Scroll on open tab (handleVerticalScroll)
  // Use layout effect so scroll position settles before paint,
  // avoiding flicker and screenshot flakiness.
  const hasHandledVerticalScroll = useRef(false)
  useIsomorphicLayoutEffect(() => {
    if (!hasHandledVerticalScroll.current) {
      hasHandledVerticalScroll.current = true
      return
    }
    handleVerticalScroll()
  }, [selectedKey])

  const updateSelection = useCallback((animate = false) => {
    const tablist = tablistRef.current
    const selection = selectionRef.current
    const selectedTab = tablist?.querySelector<HTMLElement>(
      '.dnb-tabs__button.selected:not([aria-disabled="true"])'
    )

    if (!tablist || !selection || !selectedTab) {
      selection?.classList.remove('dnb-tabs__selection--visible')
      return
    }

    const tablistRect = tablist.getBoundingClientRect()
    const selectedTabRect = selectedTab.getBoundingClientRect()
    const badge = selectedTab.querySelector<HTMLElement>('.dnb-badge')
    const badgeMargin = badge
      ? parseFloat(window.getComputedStyle(badge).marginLeft) || 0
      : 0
    const width = badge
      ? badge.getBoundingClientRect().left -
        selectedTabRect.left -
        badgeMargin
      : selectedTabRect.width

    if (animate) {
      selection.classList.add('dnb-tabs__selection--animated')
    } else {
      selection.classList.remove('dnb-tabs__selection--animated')
    }

    selection.style.setProperty(
      '--tabs-selection-x',
      `${selectedTabRect.left - tablistRect.left + tablist.scrollLeft}px`
    )
    selection.style.setProperty('--tabs-selection-width', `${width}px`)
    selection.classList.add('dnb-tabs__selection--visible')
  }, [])

  useIsomorphicLayoutEffect(() => {
    updateSelection(previousSelectionKeyRef.current !== selectedKey)
    previousSelectionKeyRef.current = selectedKey
  }, [data, selectedKey, updateSelection])

  useIsomorphicLayoutEffect(() => {
    if (typeof ResizeObserver === 'undefined') {
      return undefined
    }

    // Focus spacing changes the tab positions without resizing the tablist.
    const observer = new ResizeObserver(() => updateSelection())
    tablistRef.current
      ?.querySelectorAll('.dnb-tabs__button__snap')
      .forEach((tab) => observer.observe(tab))

    return () => observer.disconnect()
  }, [data, updateSelection])

  const onResizeHandler = useCallback(() => {
    const scrollbarVisible = checkHasScrollbar()
    setHasScrollbar(scrollbarVisible)
    hasScrollbarRef.current = scrollbarVisible

    if (scrollbarVisible) {
      updateScrollNavigation()
      scrollToTab({ type: 'selected' })
    }

    updateSelection()
  }, [scrollToTab, updateScrollNavigation, updateSelection])

  // Synchronous shared state initialization (must happen during render, not in useEffect).
  // Use silent: true to avoid triggering subscribers during render, which would cause
  // "Cannot update a component while rendering a different component" errors.
  if (ownProps.id && !sharedStateRef.current) {
    sharedStateRef.current = createSharedState(
      ownProps.id,
      undefined,
      sharedStateStore
    )
    sharedStateRef.current.set(
      {
        key: selectedKey,
        selectedKey,
        focusKey,
        title: getCurrentTitle(selectedKey),
      },
      { silent: true }
    )
  }

  // A Tabs.Content that rendered before these Tabs is told the selected tab
  // after mount, and stops referencing it when these Tabs unmount.
  useEffect(() => {
    if (!ownProps.id) {
      return undefined // stop here
    }

    const sharedState = createSharedState(
      ownProps.id,
      undefined,
      sharedStateStore
    )
    sharedState.set(
      { ...sharedState.get(), key: selectedKeyRef.current },
      { forceSync: true }
    )

    return () => {
      sharedState.set({ ...sharedState.get(), key: null })
    }
  }, [ownProps.id, sharedStateStore])

  // Init on mount / window load
  useIsomorphicLayoutEffect(() => {
    let isMounted = true

    const init = () => {
      if (isMounted && tablistRef.current) {
        const scrollbarVisible = checkHasScrollbar()
        const hasLP = lastPositionRef.current > -1

        setHasScrollbar(scrollbarVisible)
        hasScrollbarRef.current = scrollbarVisible

        if (hasLP) {
          setLeftPosition(lastPositionRef.current)
        }

        if (scrollbarVisible) {
          updateScrollNavigation()
          scrollToTab({
            type: 'selected',
            behavior: hasLP ? 'smooth' : 'auto',
          })
        }

        if (
          hasLastUsedTab() !== null &&
          !propsRef.current.onOpenTabNavigationFn
        ) {
          setFocusOnTabButton()
        }
      }
    }

    if (document.readyState === 'complete') {
      init()
    } else if (typeof window !== 'undefined') {
      window.addEventListener('load', init)
    }

    void document.fonts?.ready.then(() => {
      if (isMounted) {
        onResizeHandler()
      }
    })
    document.fonts?.addEventListener('loadingdone', onResizeHandler)

    let resizeObserver: ResizeObserver | undefined
    if (tabsRef.current && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(onResizeHandler)
      resizeObserver.observe(tabsRef.current)
    }

    return () => {
      isMounted = false
      sharedStateRef.current = null
      resizeObserver?.disconnect()
      document.fonts?.removeEventListener('loadingdone', onResizeHandler)
      if (typeof window !== 'undefined') {
        window.removeEventListener('load', init)
      }
    }
    // Mount-only effect — all referenced functions either use refs for latest state
    // or are stable (useCallback with [] deps). Intentionally not re-run on updates.
  }, [])

  // Update shared state when props change selectedKey or data
  // Only fires for prop-driven changes, matching original componentDidUpdate behavior.
  // Uses layout effect so scroll button state settles before paint.
  const hasHandledPropChange = useRef(false)
  useIsomorphicLayoutEffect(() => {
    if (!hasHandledPropChange.current) {
      hasHandledPropChange.current = true
      return
    }
    if (sharedStateRef.current && propChangeRef.current) {
      propChangeRef.current = false
      onResizeHandler()
      sharedStateRef.current.update(getEventArgs({ selectedKey }))
    }
  }, [selectedKey, data])

  // Navigation handlers
  const focusFirstTab = (e: KeyboardEvent) => {
    const key = dataRef.current[0].key
    focusTab(key, e)
    scrollToTab({ type: 'focus' })
  }

  const focusLastTab = (e: KeyboardEvent) => {
    const d = dataRef.current
    const key = d[d.length - 1].key
    focusTab(key, e)
    scrollToTab({ type: 'focus' })
  }

  const focusPrevTab = (e: KeyboardEvent) => {
    focusTab(-1, e, 'step')
    scrollToTab({ type: 'focus' })
  }

  const focusNextTab = (e: KeyboardEvent) => {
    focusTab(+1, e, 'step')
    scrollToTab({ type: 'focus' })
  }

  const openPrevTab = (e: MouseEvent) => {
    openTab(-1, e, 'step')
    scrollToTab({ type: 'selected' })
  }

  const openNextTab = (e: MouseEvent) => {
    openTab(+1, e, 'step')
    scrollToTab({ type: 'selected' })
  }

  const onTablistKeyDownHandler = (e: KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowUp':
      case 'PageUp':
      case 'ArrowLeft':
        e.preventDefault()
        focusPrevTab(e)
        break
      case 'ArrowDown':
      case 'PageDown':
      case 'ArrowRight':
        e.preventDefault()
        focusNextTab(e)
        break
      case 'Home':
        e.preventDefault()
        focusFirstTab(e)
        break
      case 'End':
        e.preventDefault()
        focusLastTab(e)
        break
    }
  }

  const getCurrentKey = (event: SyntheticEvent) => {
    let currentKey: string | undefined
    try {
      const elem = getClosestParent(
        'dnb-tabs__button',
        event.target as HTMLElement
      ) as HTMLElement | null
      currentKey = elem?.dataset?.tabKey
    } catch (e) {
      warn('Tabs: Failed to get tab key from event target:', e)
    }
    return currentKey
  }

  const onMouseEnterHandler = (event: SyntheticEvent) => {
    const key = getCurrentKey(event)
    if (key) {
      dispatchCustomElementEvent(
        { props: propsRef.current },
        'onMouseEnter',
        getEventArgs({ event, selectedKey: key })
      )
    }
  }

  const onClickHandler = (event: SyntheticEvent) => {
    const key = getCurrentKey(event)
    // A disabled tab with a tooltip has no native `disabled`, so it still
    // receives clicks.
    const isDisabled = dataRef.current.some(
      (item) => item.key == key && item.disabled
    )
    if (isDisabled) {
      event.preventDefault()
      return
    }

    if (key) {
      const ret = dispatchCustomElementEvent(
        { props: propsRef.current },
        'onClick',
        getEventArgs({ event, selectedKey: key })
      )

      if (ret !== false) {
        openTab(key, event)
        scrollToTab({ type: 'selected' })
      }
    }
  }

  const onKeyUpHandler = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      try {
        const elem = document.getElementById(`${_id}-content`)
        elem.focus({ preventScroll: true })
      } catch (e) {
        warn(
          `Could not find the required <Tabs.Content id="${_id}-content" ... /> that provides role="tabpanel"`
        )
      }
    }
  }

  // Content rendering helper
  const getContent = (key: string | number) => {
    const { children, content: _content } = propsRef.current

    const contentToRender = children || _content
    let content = null

    if (contentToRender) {
      if (typeof contentToRender === 'object' && contentToRender[key]) {
        content = contentToRender[key]
      } else if (typeof contentToRender === 'function') {
        content = contentToRender(key)
      } else if (isValidElement(contentToRender)) {
        content = contentToRender
      }
    }

    if (!content) {
      let items = []

      if (Array.isArray(dataRef.current)) {
        items = dataRef.current
      } else if (Array.isArray(contentToRender)) {
        items = contentToRender
      }

      if (items) {
        content = items
          .filter(({ key: k }) => k && key && k == key)
          .reduce((acc, { content }) => content || acc, null)
      }
    }

    if (typeof content === 'function') {
      const Component = content
      content = <Component />
    }

    return content
  }

  // Resolve the selected tab's content once per render, so the tabpanel and the
  // aria-controls decision reuse the same result instead of evaluating
  // (potentially function-based) content twice.
  const selectedContent = getContent(selectedKeyRef.current)

  // Store render functions in refs for stable sub-component wrappers
  const renderWrapperRef =
    useRef<
      (p: PropsWithChildren<Record<string, unknown>>) => ReactElement
    >(null)
  const renderTabsListRef =
    useRef<
      (
        p: PropsWithChildren<
          { className?: string } & Record<string, unknown>
        >
      ) => ReactElement
    >(null)
  const renderContentRef = useRef<() => ReactElement>(null)
  const renderTabsRef =
    useRef<(p?: Record<string, unknown>) => ReactElement>(null)

  // Update render functions with latest state on every render
  const { className } = ownProps as TabsProps
  const { ...attributes } = filterProps(ownProps, tabsDefaultProps)

  const wrapperSpacingParams: Record<string, unknown> = useSpacing(
    ownProps,
    {
      ...attributes,
      className: clsx('dnb-tabs', className),
    }
  )

  const { prevButtonTitle, nextButtonTitle } =
    context.getTranslation?.(props)?.Tabs || {}

  renderWrapperRef.current = ({
    children,
    ...rest
  }: PropsWithChildren<Record<string, unknown>>) => {
    const params = { ...wrapperSpacingParams }

    validateDOMAttributes(ownProps, params)

    delete params.contentInnerSpace
    delete params.tabsInnerSpace

    return (
      <div {...params} {...rest}>
        {children}
      </div>
    )
  }

  renderTabsListRef.current = ({
    children,
    className: extraClassName,
    style,
    ...rest
  }: PropsWithChildren<
    { className?: string; style?: CSSProperties } & Record<string, unknown>
  >) => {
    const {
      align,
      tabsStyle,
      tabsInnerSpace,
      noBorder,
      navButtonEdge,
      breakout,
      skeleton,
    } = propsRef.current

    return (
      <div
        className={clsx(
          'dnb-tabs__tabs',
          align ? `dnb-tabs__tabs--${align}` : null,
          tabsStyle ? `dnb-section dnb-section--${tabsStyle}` : null,
          hasScrollbarRef.current && 'dnb-tabs--has-scrollbar',
          navButtonEdge && 'dnb-tabs--at-edge',
          noBorder && 'dnb-tabs__tabs--no-border',
          breakout && 'dnb-tabs__tabs--breakout',
          extraClassName
        )}
        style={
          tabsInnerSpace
            ? {
                paddingTop: `var(--spacing-${
                  tabsInnerSpace === true ? 'large' : tabsInnerSpace
                })`,
                ...style,
              }
            : style
        }
        {...rest}
        ref={tabsRef}
      >
        <ScrollNavButton
          onMouseDown={skeleton ? undefined : openPrevTab}
          skeleton={skeleton}
          icon="chevron_left"
          title={prevButtonTitle}
          className={clsx(
            hasScrollbarRef.current &&
              (typeof isFirstRef.current !== 'undefined' ||
                hasLastPosition()) &&
              'dnb-tabs__scroll-nav-button--visible',
            isFirstRef.current && 'dnb-tabs__scroll-nav-button--hide'
          )}
        />

        {children}

        <ScrollNavButton
          onMouseDown={skeleton ? undefined : openNextTab}
          skeleton={skeleton}
          icon="chevron_right"
          title={nextButtonTitle}
          className={clsx(
            hasScrollbarRef.current &&
              (typeof isLastRef.current !== 'undefined' ||
                hasLastPosition()) &&
              'dnb-tabs__scroll-nav-button--visible',
            isLastRef.current && 'dnb-tabs__scroll-nav-button--hide'
          )}
        />
      </div>
    )
  }

  renderContentRef.current = () => {
    const { preventRerender, keepInDOM } = propsRef.current
    const shouldOpenOnFind = ownProps.openOnFind ?? keepInDOM
    const currentSelectedKey = selectedKeyRef.current
    const currentData = dataRef.current

    let content
    if (preventRerender || keepInDOM || shouldOpenOnFind) {
      // Cached content rendering
      if (keepInDOM || shouldOpenOnFind) {
        cacheRef.current = Object.entries(currentData).reduce(
          (acc, [_idx, cur]) => {
            acc[cur.key] = {
              ...cur,
              content:
                cur.key == currentSelectedKey
                  ? selectedContent
                  : getContent(cur.key),
            }
            return acc
          },
          {}
        )
      } else if (preventRerender) {
        cacheRef.current = {
          ...(cacheRef.current || {}),
          [currentSelectedKey]: {
            content: selectedContent,
          },
        }
      }

      const cachedEntries = Object.entries(cacheRef.current).filter(
        ([, { content }]) => content
      )
      content = cachedEntries.length
        ? cachedEntries.map(([key, { content: cachedContent }]) => {
            const hide = key !== String(currentSelectedKey)
            return (
              <CachedContent
                key={key}
                tabKey={key}
                hidden={hide}
                openOnFind={shouldOpenOnFind}
                onBeforeMatch={(event) => openTab(key, event)}
              >
                {cachedContent}
              </CachedContent>
            )
          })
        : null
    } else {
      content = selectedContent
    }

    if (!sharedStateRef.current && !content) {
      warn(`No content was given to the Tabs component!
Tip: Check out other solutions like <Tabs.Content id="unique">Your content, outside of the Tabs component</Tabs.Content>
`)
    }

    return (
      <ContentWrapper
        id={_id}
        nested
        selectedKey={currentSelectedKey}
        contentStyle={propsRef.current.contentStyle}
        contentInnerSpace={propsRef.current.contentInnerSpace}
        animate={propsRef.current.keepInDOM}
      >
        {content}
      </ContentWrapper>
    )
  }

  renderTabsRef.current = (extraProps: Record<string, unknown> = {}) => {
    const mergedProps = propsRef.current
    const { label, skeleton, tabElement } = {
      ...mergedProps,
      ...extraProps,
    }
    const currentData = dataRef.current
    const currentFocusKey = focusKeyRef.current
    const currentSelectedKey = selectedKeyRef.current
    const currentContext = contextRef.current
    const isSkeleton =
      skeleton || (skeleton !== false && currentContext?.skeleton)

    const TabElement = tabElement || 'button'

    const tabs = currentData.map(
      ({ title, key, disabled = false, tooltip, to, href }) => {
        const itemParams: Record<string, unknown> = { to, href }
        const isFocus = currentFocusKey == key
        const isSelected = currentSelectedKey == key
        // Only reference a tabpanel that actually exists.
        if (isSelected && (Boolean(selectedContent) || hasTabPanel)) {
          itemParams['aria-controls'] = `${_id}-content`
        }

        if (disabled) {
          // Native `disabled` suppresses the hover events a tooltip needs.
          if (!tooltip) {
            itemParams.disabled = true
          }
          itemParams['aria-disabled'] = true
        }

        if (tooltip) {
          itemParams.ref = getTabRef(key)
        }

        if (TabElement === 'button') {
          itemParams.type = 'button'
        }

        skeletonDOMAttributes(itemParams, skeleton, currentContext)

        return (
          <div
            className={clsx(
              'dnb-tabs__button__snap',
              isFocus && 'focus',
              isSelected && 'selected'
            )}
            key={`tab-${key}`}
          >
            <TabElement
              role="tab"
              tabIndex={-1}
              id={`${_id}-tab-${key}`}
              aria-selected={isSelected}
              className={clsx(
                'dnb-tabs__button',
                isFocus && 'focus',
                isSelected && 'selected'
              )}
              onMouseEnter={onMouseEnterHandler}
              onClick={isSkeleton ? preventDefault : onClickHandler}
              onKeyUp={onKeyUpHandler}
              data-tab-key={key}
              {...itemParams}
            >
              <span
                className={clsx(
                  'dnb-tabs__button__title',
                  createSkeletonClass('font', skeleton, currentContext)
                )}
              >
                {title as ReactNode}
              </span>
              <Dummy>{title as ReactNode}</Dummy>
            </TabElement>
          </div>
        )
      }
    )

    // Rendered outside the tablist, which may only contain tabs
    const tooltips = currentData.map(
      ({ key, tooltip }) =>
        tooltip && (
          <Tooltip
            key={`tooltip-${key}`}
            id={`${_id}-tab-${key}-tooltip`}
            targetElement={getTabRef(key)}
          >
            {tooltip}
          </Tooltip>
        )
    )

    const params: Record<string, unknown> = {}
    if (label) {
      params['aria-label'] = label
    } else if (currentSelectedKey) {
      params['aria-labelledby'] = combineLabelledBy(
        params,
        `${_id}-tab-${currentSelectedKey}`
      )
    }
    return (
      <>
        <div
          role="tablist"
          className={clsx(
            'dnb-tabs__tabs__tablist',
            isSkeleton && 'dnb-tabs__tabs__tablist--skeleton'
          )}
          tabIndex={isSkeleton ? -1 : 0}
          onKeyDown={isSkeleton ? undefined : onTablistKeyDownHandler}
          onWheelCapture={onTablistWheelHandler}
          onScroll={updateScrollNavigation}
          ref={tablistRef}
          {...params}
        >
          {tabs}
          <span
            aria-hidden
            className="dnb-tabs__selection"
            ref={selectionRef}
          />
        </div>
        {tooltips}
      </>
    )
  }

  // Create stable sub-component wrappers that delegate to the render refs
  // This prevents React from unmounting/remounting when state changes
  const Wrapper = useMemo(() => {
    const C = (p: PropsWithChildren<Record<string, unknown>>) =>
      renderWrapperRef.current(p)
    C.displayName = 'TabsWrapper'
    return C
  }, [])

  const TabsList = useMemo(() => {
    const C = (
      p: PropsWithChildren<
        { className?: string } & Record<string, unknown>
      >
    ) => renderTabsListRef.current(p)
    C.displayName = 'TabsList'
    return C
  }, [])

  const Content = useMemo(() => {
    const C = () => renderContentRef.current()
    C.displayName = 'TabContent'
    return C
  }, [])

  const TabItems = useMemo(() => {
    const C = (p?: Record<string, unknown>) => renderTabsRef.current(p)
    C.displayName = 'Tabs'
    return C
  }, [])

  // here we reuse the component, if it has a custom renderer
  if (typeof props.render === 'function') {
    return props.render({
      Wrapper,
      Content,
      TabsList,
      Tabs: TabItems,
    })
  }

  return (
    <Wrapper>
      <TabsList>
        <TabItems />
      </TabsList>
      <Content />
    </Wrapper>
  )
}

TabsComponent.displayName = 'Tabs'

type TabsWithStatics = ((props: TabsProps) => ReactNode) & {
  Content: typeof CustomContent
  ContentWrapper: typeof ContentWrapper
}

const Tabs = Object.assign(memo(TabsComponent), {
  Content: CustomContent,
  ContentWrapper: ContentWrapper,
}) as TabsWithStatics

withComponentMarkers(Tabs, { _supportsSpacingProps: true })

export default Tabs

function CachedContent({
  tabKey,
  hidden,
  openOnFind,
  onBeforeMatch,
  children,
}: {
  tabKey: string
  hidden: boolean
  /**
   * If set to `true`, all tab content is rendered and inactive content remains findable by the browser's find-in-page feature. Matching content selects its tab. Defaults to the value of `keepInDOM`.
   */
  openOnFind?: boolean
  onBeforeMatch: (event: Event) => void
  /**
   * The content to render. Can be a function, returning the current tab content `(key) => ('Current tab')`, a React Component or an object with the keys and content `{key1: 'Current tab'}`.
   */
  children: ReactNode
}) {
  const elementRef = useRef<HTMLDivElement>(null)
  const canOpenOnFind = openOnFind && supportsOpenOnFind()

  useEffect(() => {
    const element = elementRef.current
    if (!element || !hidden) {
      return undefined
    }

    if (!canOpenOnFind) {
      // Undo a previous enhancement, which React does not track.
      element.setAttribute('hidden', '')
      return undefined
    }

    element.setAttribute('hidden', 'until-found')
    const handleBeforeMatch = (event: Event) => {
      element.removeAttribute('hidden')
      onBeforeMatch(event)
    }
    element.addEventListener('beforematch', handleBeforeMatch)

    return () => {
      element.removeEventListener('beforematch', handleBeforeMatch)
    }
  }, [canOpenOnFind, hidden, onBeforeMatch])

  return (
    <div
      ref={elementRef}
      data-tab-key={tabKey}
      hidden={hidden ? true : undefined} // Enhanced to hidden="until-found" after mount when openOnFind is enabled
      aria-hidden={hidden ? true : undefined}
      className={clsx(
        'dnb-tabs__cached',
        hidden && 'dnb-tabs__cached--hidden'
      )}
    >
      {children}
    </div>
  )
}

export const Dummy = ({
  children,
}: {
  /**
   * The content to render. Can be a function, returning the current tab content `(key) => ('Current tab')`, a React Component or an object with the keys and content `{key1: 'Current tab'}`.
   */
  children: ReactNode
}) => {
  /**
   * This is a dummy markup, to define a width of every tab
   * We use "aria-hidden" SPAN to simulate a wider width for each tab
   * There is also a CSS to make this work. Have a look in the styles: & > span[hidden] {...}
   */
  return (
    <span aria-hidden hidden className="dnb-dummy">
      {children}
    </span>
  )
}

const preventDefault = (event: SyntheticEvent) => event.preventDefault()

const ScrollNavButton = (
  props: Record<string, unknown> & { className?: string }
) => {
  return (
    <Button
      size="medium"
      variant="primary"
      tabIndex={-1}
      bounding
      aria-hidden
      {...props}
      className={clsx('dnb-tabs__scroll-nav-button', props.className)}
    />
  )
}
