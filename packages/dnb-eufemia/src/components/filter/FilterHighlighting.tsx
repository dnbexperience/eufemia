import { useContext } from 'react'
import {
  useSharedState,
  useSharedStateStore,
} from '../../shared/helpers/useSharedState'
import { useHighlightText } from '../../shared/helpers/highlightText'
import type { FilterState } from './FilterContext'
import { FilterContext, FilterConnectedIdContext } from './FilterContext'

export type FilterHighlightingProps = {
  /**
   * Text to highlight based on the current search value.
   */
  children: string
  /**
   * Links to a `Filter.Root` by its `id`. When omitted, the id is inherited from the nearest `Filter.Root` or `Filter.Content`.
   */
  connectedTo?: string
}

function FilterHighlighting({
  children,
  connectedTo,
}: FilterHighlightingProps) {
  const context = useContext(FilterContext)
  const connectedId = useContext(FilterConnectedIdContext)
  const resolvedId = connectedTo ?? connectedId ?? context?.id
  const store = useSharedStateStore()
  const { data } = useSharedState<FilterState>(
    resolvedId,
    undefined,
    undefined,
    { store }
  )

  const search = data?.search ?? context?.state?.search ?? ''

  const highlight = useHighlightText({
    search,
    className: 'dnb-filter__highlighting',
    tag: 'mark',
  })

  return highlight(children, children)
}

export default FilterHighlighting
