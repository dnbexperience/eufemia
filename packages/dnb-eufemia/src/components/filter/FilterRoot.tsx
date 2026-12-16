import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { clsx } from 'clsx'
import {
  SharedStateScopeContext,
  useSharedState,
  useSharedStateStore,
} from '../../shared/helpers/useSharedState'
import SharedContext from '../../shared/Context'
import type {
  FilterChangeState,
  FilterState,
  FilterValue,
} from './FilterContext'
import { FilterContext } from './FilterContext'
import { useSpacing } from '../space/SpacingUtils'
import type { SpacingProps } from '../../shared/types'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

export type FilterRootProps = {
  /**
   * Unique identifier that links the filter UI to `Filter.useFilter(id)` consumers via shared state.
   */
  id?: string
  /**
   * Accessible name for the search landmark. Give each Filter.Root a descriptive name when a page contains multiple search landmarks. Defaults to the translated Filter label.
   */
  'aria-label'?: string
  /**
   * Controls when filter changes are emitted. `"realtime"` (default) emits on every change. `"manual"` buffers filter changes internally until the user clicks Apply in the panel. Search input is always emitted in real time.
   */
  behavior?: 'realtime' | 'manual'
  /**
   * Pre-selected filters to apply on mount. The panel and relevant filter accordions open automatically. Keys should match the filter key format (e.g. `/type/card`).
   */
  defaultFilters?: Record<string, FilterValue>
  /**
   * Controls whether the filter panel is open on mount. When `true`, the panel opens even without active filters. When `false`, the panel stays closed even with `defaultFilters` or URL-restored filters. Defaults to opening automatically when filters are present.
   */
  defaultPanelOpen?: boolean
  /**
   * The number of matching results. Passed to child components that can display the count.
   */
  resultCount?: number
  /**
   * When `true`, the result count shows a skeleton loading state. Use this while fetching result counts asynchronously.
   */
  resultLoading?: boolean
  /**
   * Called whenever the applied filter state changes. Receives a `FilterChangeState` object with `search` and `filters`. When `behavior="manual"`, this is called immediately for search changes and applied filter removals, while draft panel filter changes are only emitted when the user applies them.
   */
  onChange?: (state: FilterChangeState) => void
  /**
   * Custom CSS class name applied to the root element.
   */
  className?: string
  /**
   * Inline styles applied to the root element. Use e.g. `maxWidth` to control the width of the filter.
   */
  style?: CSSProperties
  /**
   * Filter sub-components like `Filter.Search`, `Filter.Panel`, `Filter.ActiveFilters`, etc.
   */
  children?: ReactNode
} & SpacingProps

const initialState: FilterState = {
  search: '',
  filters: {},
}

function toChangeState({
  search,
  filters,
}: FilterChangeState): FilterChangeState {
  return { search, filters }
}

function deriveAccordionState(
  filters: Record<string, FilterValue>
): Record<string, boolean> {
  const keys = new Set<string>()

  for (const key of Object.keys(filters)) {
    const lastSlash = key.lastIndexOf('/')
    if (lastSlash > 0) {
      keys.add(key.slice(0, lastSlash))
    }
  }

  const state: Record<string, boolean> = {}
  for (const k of Array.from(keys)) {
    state[k] = true
  }

  return state
}

function FilterRoot({
  id,
  'aria-label': ariaLabelProp,
  behavior = 'realtime',
  defaultFilters,
  defaultPanelOpen,
  resultCount,
  resultLoading,
  onChange,
  className,
  style,
  children,
  ...spacingRest
}: FilterRootProps) {
  const sharedContext = useContext(SharedContext)
  const { ariaLabel } = sharedContext.getTranslation({}).Filter

  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const hasDefaultFilters =
    defaultFilters && Object.keys(defaultFilters).length > 0

  const defaultAccordionState = useMemo(() => {
    if (!hasDefaultFilters) {
      return {}
    }

    return deriveAccordionState(defaultFilters)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const accordionStateId = id ? `${id}__accordion` : undefined

  const store = useSharedStateStore()
  const { data: savedAccordionState, extend: extendAccordionState } =
    useSharedState<Record<string, boolean>>(
      accordionStateId,
      defaultAccordionState,
      undefined,
      { store }
    )

  const accordionStateRef = useRef<Record<string, boolean>>(
    savedAccordionState ?? defaultAccordionState
  )

  const defaultState = useMemo<FilterState>(
    () =>
      defaultFilters
        ? { search: '', filters: defaultFilters }
        : initialState,
    [defaultFilters]
  )

  const { data, get, extend } = useSharedState<FilterState>(
    id,
    defaultState,
    undefined,
    { store }
  )

  const isManual = behavior === 'manual'
  const [localState, setLocalState] = useState<FilterState>(defaultState)

  const committedState = id ? (data ?? defaultState) : localState
  const committedStateRef = useRef(committedState)
  committedStateRef.current = committedState

  const getCommittedState = useCallback(() => {
    return id ? (get() ?? defaultState) : committedStateRef.current
  }, [defaultState, get, id])

  const updateCommittedState = useCallback(
    (nextState: FilterState | Partial<FilterState>) => {
      if (id) {
        extend(nextState)
      } else {
        const next = { ...committedStateRef.current, ...nextState }
        committedStateRef.current = next
        setLocalState(next)
      }
    },
    [extend, id]
  )

  const [draftState, setDraftState] = useState<FilterState>(
    () => data ?? defaultState
  )
  const draftRef = useRef(draftState)
  draftRef.current = draftState

  // Apply defaultFilters on mount — ensures they are set even when
  // useFilter initializes the shared state to empty before FilterRoot renders.
  useEffect(() => {
    if (hasDefaultFilters) {
      updateCommittedState({ filters: defaultFilters })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const updates: Partial<FilterState> = {}

    if (resultLoading !== undefined) {
      updates.resultLoading = resultLoading
    }

    if (resultCount !== undefined) {
      updates.resultCount = resultCount
    }

    if (Object.keys(updates).length > 0) {
      updateCommittedState(updates)
    }
  }, [resultLoading, resultCount, updateCommittedState])

  const state = isManual ? draftState : committedState

  const setSearch = useCallback(
    (search: string) => {
      if (isManual) {
        const filters = getCommittedState().filters

        setDraftState((prev) => ({ ...prev, search }))
        updateCommittedState({ search })
        onChangeRef.current?.({ search, filters })
      } else {
        updateCommittedState({ search })
        const filters = getCommittedState().filters
        onChangeRef.current?.({ search, filters })
      }
    },
    [getCommittedState, isManual, updateCommittedState]
  )

  const setFilter = useCallback(
    (filterKey: string, value: FilterValue | undefined) => {
      if (isManual) {
        setDraftState((prev) => {
          const next = { ...prev.filters }

          if (value === undefined) {
            delete next[filterKey]
          } else {
            next[filterKey] = value
          }

          return { ...prev, filters: next }
        })
      } else {
        const latest = getCommittedState()
        const next = { ...latest.filters }

        if (value === undefined) {
          delete next[filterKey]
        } else {
          next[filterKey] = value
        }

        updateCommittedState({ filters: next })
        onChangeRef.current?.(toChangeState({ ...latest, filters: next }))
      }
    },
    [getCommittedState, isManual, updateCommittedState]
  )

  const getFilter = useCallback(
    (filterKey: string) => {
      return state.filters[filterKey]
    },
    [state.filters]
  )

  const submitFilterRemoval = useCallback(
    (filterKey: string) => {
      const committed = getCommittedState()
      const nextAppliedFilters = { ...committed.filters }
      delete nextAppliedFilters[filterKey]

      const draft = draftRef.current
      const nextDraftFilters = { ...draft.filters }
      delete nextDraftFilters[filterKey]

      const nextDraftState = {
        ...draft,
        filters: nextDraftFilters,
      }

      const nextAppliedState = {
        search: committed.search,
        filters: nextAppliedFilters,
      }

      setDraftState(nextDraftState)
      updateCommittedState(nextAppliedState)
      onChangeRef.current?.(toChangeState(nextAppliedState))
    },
    [getCommittedState, updateCommittedState]
  )

  const removeFilter = useCallback(
    (filterKey: string) => {
      if (isManual) {
        const appliedFilters = getCommittedState().filters

        if (
          Object.prototype.hasOwnProperty.call(appliedFilters, filterKey)
        ) {
          submitFilterRemoval(filterKey)
        } else {
          setFilter(filterKey, undefined)
        }
      } else {
        setFilter(filterKey, undefined)
      }
    },
    [getCommittedState, isManual, setFilter, submitFilterRemoval]
  )

  const removeAppliedFilter = useCallback(
    (filterKey: string) => {
      if (isManual) {
        submitFilterRemoval(filterKey)
      } else {
        removeFilter(filterKey)
      }
    },
    [isManual, removeFilter, submitFilterRemoval]
  )

  const clearFilters = useCallback(() => {
    const latest = isManual ? draftRef.current : getCommittedState()
    const nextState = { ...latest, filters: {} }

    if (isManual) {
      setDraftState(nextState)
    }

    updateCommittedState({
      search: nextState.search,
      filters: nextState.filters,
    })
    onChangeRef.current?.(toChangeState(nextState))
  }, [getCommittedState, isManual, updateCommittedState])

  const replaceFilters = useCallback(
    (filters: Record<string, FilterValue>) => {
      if (isManual) {
        setDraftState((prev) => ({ ...prev, filters }))
      } else {
        updateCommittedState({ filters })
        const latest = getCommittedState()
        onChangeRef.current?.(toChangeState({ ...latest, filters }))
      }
    },
    [getCommittedState, isManual, updateCommittedState]
  )

  const resetFilters = useCallback(() => {
    const next = { search: '', filters: {} }

    if (isManual) {
      setDraftState(next)
    }

    updateCommittedState(next)

    onChangeRef.current?.(next)
  }, [isManual, updateCommittedState])

  const commitFilters = useCallback(() => {
    const draft = draftRef.current
    updateCommittedState({ search: draft.search, filters: draft.filters })
    onChangeRef.current?.(toChangeState(draft))
  }, [updateCommittedState])

  const revertFilters = useCallback(() => {
    const committed = getCommittedState()
    setDraftState({
      search: committed.search,
      filters: committed.filters,
    })
  }, [getCommittedState])

  const hasActiveFilters =
    state.search.length > 0 || Object.keys(state.filters).length > 0

  const [panelOpen, setPanelOpen] = useState(
    defaultPanelOpen ?? !!hasDefaultFilters
  )
  const panelButtonRef = useRef<HTMLButtonElement | null>(null)

  // When filters are already present on mount (e.g. restored from URL by
  // useQueryLocator), open the panel and the affected accordions.
  useEffect(() => {
    if (defaultPanelOpen !== undefined || hasDefaultFilters) {
      return // stop here — explicit defaultPanelOpen or defaultFilters already handles this
    }

    const current = getCommittedState()
    const filters = current?.filters ?? {}

    if (Object.keys(filters).length > 0) {
      setPanelOpen(true)

      const accordionState = deriveAccordionState(filters)
      accordionStateRef.current = {
        ...accordionStateRef.current,
        ...accordionState,
      }
      extendAccordionState(accordionState)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const getAccordionOpen = useCallback((filterKey: string) => {
    return accordionStateRef.current[filterKey]
  }, [])

  const setAccordionOpen = useCallback(
    (filterKey: string, open: boolean) => {
      accordionStateRef.current[filterKey] = open
      extendAccordionState({ [filterKey]: open })
    },
    [extendAccordionState]
  )

  // The applied state is the committed shared state, separate from the local draft in manual mode
  const appliedState = committedState
  const resolvedResultCount = resultCount ?? committedState.resultCount
  const resolvedResultLoading =
    resultLoading ?? committedState.resultLoading

  const contextValue = useMemo(
    () => ({
      id,
      behavior,
      state,
      appliedState,
      setSearch,
      setFilter,
      getFilter,
      removeFilter,
      removeAppliedFilter,
      clearFilters,
      replaceFilters,
      resetFilters,
      commitFilters,
      revertFilters,
      hasActiveFilters,
      resultCount: resolvedResultCount,
      resultLoading: resolvedResultLoading,
      panelOpen,
      setPanelOpen,
      panelButtonRef,
      getAccordionOpen,
      setAccordionOpen,
    }),
    [
      id,
      behavior,
      state,
      appliedState,
      setSearch,
      setFilter,
      getFilter,
      removeFilter,
      removeAppliedFilter,
      clearFilters,
      replaceFilters,
      resetFilters,
      commitFilters,
      revertFilters,
      hasActiveFilters,
      resolvedResultCount,
      resolvedResultLoading,
      panelOpen,
      setPanelOpen,
      panelButtonRef,
      getAccordionOpen,
      setAccordionOpen,
    ]
  )

  const spacingProps = useSpacing(spacingRest, {
    className: clsx('dnb-filter', className),
    style,
  })

  return (
    <SharedStateScopeContext value={store}>
      <FilterContext value={contextValue}>
        <div
          {...spacingProps}
          role="search"
          aria-label={ariaLabelProp ?? ariaLabel}
        >
          {children}
        </div>
      </FilterContext>
    </SharedStateScopeContext>
  )
}

withComponentMarkers(FilterRoot, { _supportsSpacingProps: true })

export default FilterRoot
