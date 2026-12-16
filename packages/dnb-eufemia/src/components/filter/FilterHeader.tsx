import type { ReactNode } from 'react'
import { clsx } from 'clsx'

export type FilterHeaderProps = {
  /**
   * Custom CSS class name.
   */
  className?: string
  /**
   * Filter controls like `Filter.Toolbar`, `Filter.Panel`, and `Filter.ActiveFilters`.
   */
  children?: ReactNode
}

function FilterHeader({ className, children }: FilterHeaderProps) {
  return (
    <div className={clsx('dnb-filter__header', className)}>{children}</div>
  )
}

export default FilterHeader
