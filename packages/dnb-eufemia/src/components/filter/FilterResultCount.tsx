import { useContext, useRef } from 'react'
import { clsx } from 'clsx'
import SharedContext from '../../shared/Context'
import { FilterContext, FilterConnectedIdContext } from './FilterContext'
import type { FilterState } from './FilterContext'
import {
  useSharedState,
  useSharedStateStore,
} from '../../shared/helpers/useSharedState'
import { useSpacing } from '../space/SpacingUtils'
import type { SpacingProps } from '../../shared/types'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import P from '../../elements/P'
import HeightAnimation from '../HeightAnimation'
import Skeleton from '../skeleton/Skeleton'

export type FilterResultCountProps = {
  /**
   * Links to a `Filter.Root` by its `id`. Reads `resultCount` from the shared filter state.
   */
  connectedTo?: string
  /**
   * The number of results to display. When omitted, falls back to the `resultCount` from the linked `connectedTo` or nearest `Filter.Root`.
   */
  resultCount?: number
  /**
   * When `true`, the result count is always visible even when no filters or search text are active. By default, the count is only shown when filters are active.
   */
  alwaysVisible?: boolean
  /**
   * Custom message to display instead of the default translated text.
   */
  children?: string
  /**
   * Custom CSS class name.
   */
  className?: string
} & SpacingProps

function FilterResultCount({
  connectedTo,
  resultCount: resultCountProp,
  alwaysVisible,
  children,
  className,
  ...spacingRest
}: FilterResultCountProps) {
  const sharedContext = useContext(SharedContext)
  const { resultCountMessage } = sharedContext.getTranslation({}).Filter
  const context = useContext(FilterContext)
  const connectedId = useContext(FilterConnectedIdContext)
  const resolvedId = connectedTo ?? connectedId ?? context?.id
  const store = useSharedStateStore()
  const { data: sharedData } = useSharedState<FilterState>(
    resolvedId,
    undefined,
    undefined,
    { store }
  )

  const resultCount =
    resultCountProp ?? sharedData?.resultCount ?? context?.resultCount

  const isLoading =
    sharedData?.resultLoading ?? context?.resultLoading ?? false

  const hasActiveFilters =
    context?.behavior === 'manual'
      ? context.appliedState.search.length > 0 ||
        Object.keys(context.appliedState.filters).length > 0
      : (context?.hasActiveFilters ??
        Boolean(
          sharedData?.search ||
          (sharedData?.filters &&
            Object.keys(sharedData.filters).length > 0)
        ))

  const spacingProps = useSpacing(spacingRest, {
    className: clsx('dnb-filter__result-count', className),
  })

  const isVisible =
    (resultCount !== undefined || isLoading) &&
    (alwaysVisible || hasActiveFilters)

  const lastVisibleResultCountRef = useRef<number | undefined>(undefined)

  if (isVisible && resultCount !== undefined) {
    lastVisibleResultCountRef.current = resultCount
  }

  const displayedResultCount = isVisible
    ? resultCount
    : (lastVisibleResultCountRef.current ?? resultCount)

  const message =
    children ||
    resultCountMessage.replace('%s', String(displayedResultCount ?? 0))

  return (
    <HeightAnimation
      open={isVisible}
      className="dnb-filter__result-count-wrapper"
    >
      <Skeleton show={isLoading}>
        <P top="small" {...spacingProps}>
          {message}
        </P>
      </Skeleton>
    </HeightAnimation>
  )
}

withComponentMarkers(FilterResultCount, {
  _supportsSpacingProps: true,
})

export default FilterResultCount
