/**
 * Web Pagination Provider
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
import type { ReactNode, RefObject } from 'react'
import { useIsomorphicLayoutEffect } from '../../shared/helpers/useIsomorphicLayoutEffect'
import Context from '../../shared/Context'
import { dispatchCustomElementEvent } from '../../shared/component-helper'
import {
  ContentObject,
  // , detectScrollDirection // NB: We do currently not use scroll direction handling
} from './PaginationHelpers'

import PaginationContext from './PaginationContext'

const PaginationProviderComponent = (props: any) => {
  const sharedContext = useContext(Context)

  const derived = useMemo(
    () => ({
      pageCountInternal:
        props.pageCount != null
          ? parseFloat(props.pageCount) || 1
          : undefined,
      parallelLoadCount: parseFloat(props.parallelLoadCount) || 1,
      minTime: parseFloat(props.minWaitTime) || 0,
      placeMakerBeforeContent: props.placeMarkerBeforeContent,
    }),
    [
      props.pageCount,
      props.parallelLoadCount,
      props.minWaitTime,
      props.placeMarkerBeforeContent,
    ]
  )
  const isPaginated = props.mode === 'pagination' && !props.useMarkerOnly
  const lastPage =
    isPaginated && derived.pageCountInternal > 0
      ? derived.pageCountInternal
      : Infinity

  // ---- Internal state ----
  const [items, setItemsState] = useState<ContentObject[]>(() => {
    if (typeof props.items === 'string' && props.items[0] === '[') {
      return JSON.parse(props.items)
    } else if (Array.isArray(props.items)) {
      return props.items
    }
    return []
  })
  const [isLoading, setIsLoading] = useState(false)
  const [hasEndedInfinity, setHasEndedInfinity] = useState(false)

  const initialPage =
    parseFloat(props.startupPage) || parseFloat(props.currentPage) || 1
  const [currentPageInternal, setCurrentPageInternal] = useState<
    number | undefined
  >(() => {
    if (isPaginated) {
      return Math.min(initialPage, lastPage)
    }
    if (props.currentPage != null) {
      return parseFloat(props.currentPage) || 1
    }
    return undefined
  })

  const [startupPage, setStartupPage] = useState<number>(() =>
    isPaginated
      ? currentPageInternal
      : parseFloat(props.startupPage) || currentPageInternal
  )

  const [lowerPage, setLowerPage] = useState<number | undefined>(() => {
    if (props.useMarkerOnly) {
      return (
        parseFloat(props.startupPage) || parseFloat(props.currentPage) || 1
      )
    }
    return undefined
  })

  const [upperPage, setUpperPage] = useState<number | undefined>(() => {
    if (props.useMarkerOnly) {
      const sp =
        parseFloat(props.startupPage) || parseFloat(props.currentPage) || 1
      return sp + (parseFloat(props.startupCount) || 1) - 1 || 1
    }
    return undefined
  })

  // ---- Refs ----
  const isMountedRef = useRef(false)
  const updateStackRef = useRef<Array<(() => void) | undefined>>([])
  const rerenderTimeoutRef =
    useRef<ReturnType<typeof setTimeout>>(undefined)
  const resetContentTimeoutRef =
    useRef<ReturnType<typeof setTimeout>>(undefined)
  const resetInfinityTimeoutRef =
    useRef<ReturnType<typeof setTimeout>>(undefined)
  const callOnPageUpdateTimeoutRef =
    useRef<ReturnType<typeof setTimeout>>(undefined)
  const pendingCallOnPageUpdateRef = useRef(false)
  const pendingSetItemsCbRef = useRef<(() => void) | null>(null)
  const pendingSetStateCbRef = useRef<(() => void) | null>(null)
  const itemsRef = useRef(items)
  const currentPageInternalRef = useRef(currentPageInternal)
  const startupPageRef = useRef(startupPage)

  // Keep refs in sync
  itemsRef.current = items
  currentPageInternalRef.current = currentPageInternal
  startupPageRef.current = startupPage

  // Ref for accessing latest props inside stable useCallback closures
  const propsRef = useRef(props)
  propsRef.current = props

  const lastPageRef = useRef(lastPage)
  lastPageRef.current = lastPage
  const isPaginatedRef = useRef(isPaginated)
  isPaginatedRef.current = isPaginated
  const pendingPageRef = useRef(
    initialPage > lastPage ? initialPage : undefined
  )
  const useStartupPageRef = useRef(
    isPaginated && parseFloat(props.startupPage) === initialPage
  )

  const prevPropsRef = useRef({
    currentPage: props.currentPage,
    internalContent: props.internalContent,
  })

  // ---- Methods ----
  const callOnPageUpdate = useCallback(() => {
    if (Array.isArray(updateStackRef.current)) {
      updateStackRef.current.forEach((cb) => {
        if (typeof cb === 'function') {
          cb()
        }
      })
      updateStackRef.current = []
    }
  }, [])

  const onPageUpdate = useCallback((fn: () => void) => {
    updateStackRef.current = updateStackRef.current || []
    updateStackRef.current.push(fn)
  }, [])

  const prefillItems = useCallback(
    (
      pageNumber: number,
      itemProps: Record<string, unknown> = {},
      existingItems = itemsRef.current
    ) => {
      const position =
        itemProps.position ||
        (pageNumber < currentPageInternalRef.current ? 'before' : 'after')

      if (isNaN(pageNumber)) {
        pageNumber = 1
      }

      const exists =
        existingItems.findIndex(
          ({ pageNumber: p }: ContentObject) => p === pageNumber
        ) > -1
      if (exists) {
        return existingItems
      }

      const obj = {
        pageNumber,
        position,
        skipObserver: false,
        ...itemProps,
      }

      switch (position) {
        case 'before':
          return [new ContentObject(obj), ...existingItems]
        case 'after':
          return [...existingItems, new ContentObject(obj)]
      }

      return undefined
    },
    []
  )

  const latestRequestRef = useRef(0)
  const appliedRequestByPageRef = useRef<Record<number, number>>({})

  const applyContent = useCallback(
    (
      newContent: unknown,
      content: ReactNode = null,
      position: string | null = null,
      request?: number
    ) => {
      if (!Array.isArray(newContent) && content) {
        newContent = [newContent, content]
      }

      const pageNumber = parseFloat(newContent[0]) || 1

      // A pending request can finish after its page has been removed.
      if (pageNumber > lastPageRef.current) {
        return
      }

      // In the bar, an older reply must not replace the content of a newer
      // reply for the same page, and only the latest request selects its page.
      let selectPage = true
      if (request !== undefined && isPaginatedRef.current) {
        if (request < appliedRequestByPageRef.current[pageNumber]) {
          return
        }
        appliedRequestByPageRef.current[pageNumber] = request
        selectPage = request === latestRequestRef.current
      }

      newContent = newContent[1]

      if (typeof newContent === 'function') {
        content = newContent()
      } else if (isValidElement(newContent)) {
        content = newContent
      }

      if (content) {
        let itemToPrepare = itemsRef.current.find(
          ({ pageNumber: p }: ContentObject) => p === pageNumber
        )
        let newItems: ContentObject[] | null = null

        // just to make sure we have a page we can put content inside
        if (!itemToPrepare) {
          newItems = prefillItems(pageNumber, {
            position,
          })
          itemToPrepare = newItems.find(
            ({ pageNumber: p }: ContentObject) => p === pageNumber
          )
        }

        if (itemToPrepare.content) {
          itemToPrepare.update(content)
        } else {
          itemToPrepare.insert(content)
        }

        const updatedItems = [...(newItems || itemsRef.current)]

        // Another response can arrive before the next render.
        itemsRef.current = updatedItems
        setItemsState(updatedItems)
        if (selectPage) {
          setCurrentPageInternal(pageNumber)
        }

        // Flag that callOnPageUpdate should run after state commits
        pendingCallOnPageUpdateRef.current = true
      }
    },
    [prefillItems]
  )

  const setContent = useCallback(
    (newContent: unknown, content?: ReactNode, position?: string) =>
      applyContent(newContent, content, position),
    [applyContent]
  )

  const resetContent = useCallback(() => {
    clearTimeout(resetContentTimeoutRef.current)
    resetContentTimeoutRef.current = setTimeout(() => {
      setItemsState([])
    }, 10) // we have to be two tick after "rerender"
  }, [])

  const resetInfinity = useCallback(
    (pageNumber: number = startupPageRef.current) => {
      const newLowerPage = pageNumber
      const newUpperPage =
        pageNumber + parseFloat(propsRef.current.startupCount) - 1
      const newCurrentPageInternal = pageNumber

      setItemsState([])
      setHasEndedInfinity(true)
      setLowerPage(newLowerPage)
      setUpperPage(newUpperPage)
      setCurrentPageInternal(newCurrentPageInternal)

      // startInfinity
      setHasEndedInfinity(false)
    },
    // Uses propsRef to stay stable — registered externally via resetPaginationHandler on mount only.
    []
  )

  // Handle the onEnd dispatch after hasEndedInfinity becomes true
  const endInfinityDispatchRef = useRef(false)
  const endInfinityHandler = useCallback(() => {
    setHasEndedInfinity(true)
    endInfinityDispatchRef.current = true
  }, [])

  const setItems = useCallback(
    (newItems: ContentObject[], cb?: () => void) => {
      setItemsState(newItems)
      if (typeof cb === 'function') {
        // Store callback to run after state commits via useEffect
        pendingSetItemsCbRef.current = cb
      }
    },
    []
  )

  const setStateHandler = useCallback(
    (
      state: Partial<{
        items: ContentObject[]
        isLoading: boolean
        hasEndedInfinity: boolean
        currentPageInternal: number
        startupPage: number
        lowerPage: number | undefined
        upperPage: number | undefined
        skipObserver: boolean
      }>,
      cb?: () => void
    ) => {
      if ('items' in state) {
        setItemsState(state.items)
      }
      if ('isLoading' in state) {
        setIsLoading(state.isLoading)
      }
      if ('hasEndedInfinity' in state) {
        setHasEndedInfinity(state.hasEndedInfinity)
      }
      if ('currentPageInternal' in state) {
        pendingPageRef.current = undefined
        useStartupPageRef.current = false
        setCurrentPageInternal(state.currentPageInternal)
      }
      if ('startupPage' in state) {
        setStartupPage(state.startupPage)
      }
      if ('lowerPage' in state) {
        setLowerPage(state.lowerPage)
      }
      if ('upperPage' in state) {
        setUpperPage(state.upperPage)
      }
      if (typeof cb === 'function') {
        // Store callback to run after state commits via useEffect
        pendingSetStateCbRef.current = cb
      }
    },
    []
  )

  const updatePageContent = useCallback(
    (pageNumber?: number) => {
      const pn =
        pageNumber !== undefined
          ? pageNumber
          : currentPageInternalRef.current

      let potentialElement = propsRef.current.internalContent
      const request = ++latestRequestRef.current

      const setRequestContent = (
        newContent: unknown,
        content?: ReactNode,
        position?: string
      ) => applyContent(newContent, content, position, request)

      if (typeof propsRef.current.internalContent === 'function') {
        potentialElement = propsRef.current.internalContent({
          updatePageContent,
          setContent: setRequestContent,
          resetContent,
          resetInfinity,
          endInfinity: endInfinityHandler,
          setItems,
          prefillItems,
          setState: setStateHandler,
          onPageUpdate,
          ...propsRef.current,
          items: itemsRef.current,
          currentPageInternal: currentPageInternalRef.current,
          startupPage: startupPageRef.current,
          isLoading,
          hasEndedInfinity,
          lowerPage,
          upperPage,
          pageNumber: pn,
          page: pn,
        })
      }

      if (potentialElement && isValidElement(potentialElement)) {
        setRequestContent([pn, potentialElement])
      }

      return setRequestContent
    },
    [
      applyContent,
      resetContent,
      resetInfinity,
      endInfinityHandler,
      setItems,
      prefillItems,
      setStateHandler,
      onPageUpdate,
      isLoading,
      hasEndedInfinity,
      lowerPage,
      upperPage,
    ]
  )

  // Handle the onEnd dispatch after hasEndedInfinity becomes true.
  // Use useIsomorphicLayoutEffect so the callback fires before paint.
  useIsomorphicLayoutEffect(() => {
    if (hasEndedInfinity && endInfinityDispatchRef.current) {
      endInfinityDispatchRef.current = false
      const pageNumber = currentPageInternalRef.current + 1
      dispatchCustomElementEvent({ props: propsRef.current }, 'onEnd', {
        pageNumber,
        updatePageContent,
        setContent,
        resetContent,
        resetInfinity,
        endInfinity: endInfinityHandler,
        setItems,
        prefillItems,
        setState: setStateHandler,
        onPageUpdate,
        ...propsRef.current,
        items: itemsRef.current,
        currentPageInternal: currentPageInternalRef.current,
        startupPage: startupPageRef.current,
      })
    }
  }, [
    hasEndedInfinity,
    updatePageContent,
    setContent,
    resetContent,
    resetInfinity,
    endInfinityHandler,
    setItems,
    prefillItems,
    setStateHandler,
    onPageUpdate,
  ])

  // ---- Run pending callbacks after state commits ----
  // Use useIsomorphicLayoutEffect so callbacks fire before paint.
  useIsomorphicLayoutEffect(() => {
    if (pendingCallOnPageUpdateRef.current) {
      pendingCallOnPageUpdateRef.current = false
      callOnPageUpdate()
    }
    if (pendingSetItemsCbRef.current) {
      const cb = pendingSetItemsCbRef.current
      pendingSetItemsCbRef.current = null
      cb()
    }
    if (pendingSetStateCbRef.current) {
      const cb = pendingSetStateCbRef.current
      pendingSetStateCbRef.current = null
      cb()
    }
  })

  // ---- Sync items prop ----
  useIsomorphicLayoutEffect(() => {
    if (typeof props.items === 'string' && props.items[0] === '[') {
      setItemsState(JSON.parse(props.items))
    } else if (Array.isArray(props.items)) {
      setItemsState(props.items)
    }
  }, [props.items])

  // ---- Sync currentPage prop to currentPageInternal ----
  useIsomorphicLayoutEffect(() => {
    if (
      props.currentPage != null &&
      typeof currentPageInternalRef.current === 'undefined'
    ) {
      setCurrentPageInternal(parseFloat(props.currentPage) || 1)
    }
  }, [props.currentPage])

  // ---- Derive startupPage from currentPage when not yet set ----
  // When startupPage is not a number (e.g. currentPage was initially null),
  // re-derive once currentPage arrives.
  useIsomorphicLayoutEffect(() => {
    if (typeof startupPageRef.current !== 'number') {
      const derived =
        parseFloat(props.startupPage) ||
        parseFloat(props.currentPage) ||
        currentPageInternalRef.current
      if (typeof derived === 'number' && !isNaN(derived)) {
        setStartupPage(derived)
      }
    }
  }, [props.startupPage, props.currentPage])

  // ---- Handle resetContentHandler prop ----
  useIsomorphicLayoutEffect(() => {
    if (props.resetContentHandler === true) {
      setItemsState([])
    }
  }, [props.resetContentHandler])

  // ---- Handle resetPaginationHandler prop for useMarkerOnly ----
  useIsomorphicLayoutEffect(() => {
    if (props.useMarkerOnly && props.resetPaginationHandler === true) {
      setLowerPage(undefined)
      setUpperPage(undefined)
    }
  }, [props.useMarkerOnly, props.resetPaginationHandler])

  // ---- Handle useMarkerOnly lowerPage/upperPage ----
  useIsomorphicLayoutEffect(() => {
    if (props.useMarkerOnly) {
      const sp =
        startupPageRef.current || parseFloat(props.currentPage) || 1
      setLowerPage((prev) => {
        if (typeof prev === 'undefined') {
          return sp
        }
        const cur = parseFloat(props.currentPage)
        if (!isNaN(cur) && cur < prev) {
          return cur
        }
        return prev
      })
      setUpperPage((prev) => {
        if (typeof prev === 'undefined') {
          return sp + (parseFloat(props.startupCount) || 1) - 1 || 1
        }
        return prev
      })
    }
  }, [props.useMarkerOnly, props.currentPage, props.startupCount])

  // ---- Rerender handler ----
  useEffect(() => {
    if (props.rerender) {
      const rerenderFn = ({
        current: store,
      }: RefObject<{
        pageNumber: number
        content: ReactNode
      } | null>) => {
        if (store && store.pageNumber > 0) {
          clearTimeout(rerenderTimeoutRef.current)
          rerenderTimeoutRef.current = setTimeout(
            () => setContent(store.pageNumber, store.content),
            1
          )
        }
      }
      props.rerender.current = rerenderFn
    }
  }, [props.rerender, setContent])

  // ---- Initial setup ----
  // Use useIsomorphicLayoutEffect to populate initial content before paint.
  useIsomorphicLayoutEffect(() => {
    const {
      setContentHandler,
      resetContentHandler,
      resetPaginationHandler,
      endInfinityHandler: endInfinityHandlerProp,
    } = props

    // update the callback handlers
    if (typeof setContentHandler === 'function') {
      setContentHandler(setContent)
    }
    if (typeof resetContentHandler === 'function') {
      resetContentHandler(resetContent)
    }
    if (typeof resetPaginationHandler === 'function') {
      resetPaginationHandler(resetInfinity)
    }
    if (typeof endInfinityHandlerProp === 'function') {
      endInfinityHandlerProp(endInfinityHandler)
    }

    if (props.store && props.store.current) {
      const store = props.store.current
      setContent(store.pageNumber, store.content)
    }

    isMountedRef.current = true

    updatePageContent(
      startupPageRef.current || currentPageInternalRef.current
    )

    return () => {
      clearTimeout(rerenderTimeoutRef.current)
      clearTimeout(resetContentTimeoutRef.current)
      clearTimeout(resetInfinityTimeoutRef.current)
      clearTimeout(callOnPageUpdateTimeoutRef.current)
      isMountedRef.current = false
    }
  }, [])

  // Sync page and content when props change
  useIsomorphicLayoutEffect(() => {
    const prev = prevPropsRef.current
    const currentPageChanged = props.currentPage !== prev.currentPage
    const controlledPage = parseFloat(props.currentPage)
    let nextPage = currentPageChanged
      ? controlledPage
      : currentPageInternal

    if (isPaginated) {
      let requestedPage = pendingPageRef.current ?? currentPageInternal
      if (currentPageChanged) {
        useStartupPageRef.current = false
        requestedPage = controlledPage || currentPageInternal
      } else if (
        useStartupPageRef.current &&
        pendingPageRef.current == null &&
        currentPageInternal > lastPage
      ) {
        // Once the startup page is removed, honor the currentPage prop.
        useStartupPageRef.current = false
        requestedPage = controlledPage || currentPageInternal
      }

      nextPage = Math.min(requestedPage || 1, lastPage)
      pendingPageRef.current =
        requestedPage > lastPage ? requestedPage : undefined
    }

    if (
      isPaginated ? nextPage !== currentPageInternal : currentPageChanged
    ) {
      setCurrentPageInternal(nextPage)
      const setRequestContent = updatePageContent(nextPage)

      // The bar changed the page on its own. Without children, only
      // onChange can load the content of the new page.
      if (
        isPaginated &&
        !currentPageChanged &&
        propsRef.current.internalContent == null
      ) {
        dispatchCustomElementEvent(
          { props: propsRef.current },
          'onChange',
          {
            pageNumber: nextPage,
            ...propsRef.current,
            setContent: setRequestContent,
          }
        )
      }
    } else if (props.internalContent !== prev.internalContent) {
      updatePageContent()
    }

    prevPropsRef.current = {
      currentPage: props.currentPage,
      internalContent: props.internalContent,
    }
  })

  // ---- useMarkerOnly callOnPageUpdate ----
  useEffect(() => {
    if (props.useMarkerOnly) {
      clearTimeout(callOnPageUpdateTimeoutRef.current)
      callOnPageUpdateTimeoutRef.current = setTimeout(callOnPageUpdate, 1) // because of rerender possibility
    }
  })

  // ---- Build context value ----
  // Note: props (full object) is intentionally in the dep array here.
  // The context value must reflect the latest props for consumers,
  // and it is recreated every render.
  const contextValue = useMemo(
    () => ({
      ...sharedContext,
      pagination: {
        updatePageContent,
        setContent,
        resetContent,
        resetInfinity,
        endInfinity: endInfinityHandler,
        setItems,
        prefillItems,
        setState: setStateHandler,
        onPageUpdate,
        ...props,
        ...derived,
        items,
        isLoading,
        hasEndedInfinity,
        currentPageInternal,
        startupPage,
        lowerPage,
        upperPage,
      },
    }),
    [
      sharedContext,
      updatePageContent,
      setContent,
      resetContent,
      resetInfinity,
      endInfinityHandler,
      setItems,
      prefillItems,
      setStateHandler,
      onPageUpdate,
      props,
      derived,
      items,
      isLoading,
      hasEndedInfinity,
      currentPageInternal,
      startupPage,
      lowerPage,
      upperPage,
    ]
  )

  return (
    <PaginationContext value={contextValue}>
      {props.children}
    </PaginationContext>
  )
}

const PaginationProvider = memo(PaginationProviderComponent)

export default PaginationProvider
