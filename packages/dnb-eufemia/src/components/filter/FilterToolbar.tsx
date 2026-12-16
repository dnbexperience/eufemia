import type { ReactNode } from 'react'
import { clsx } from 'clsx'
import Flex from '../flex/Flex'

export type FilterToolbarProps = {
  /**
   * Custom CSS class name.
   */
  className?: string
  /**
   * Toolbar content — typically `Filter.Search` on the left and `Filter.Toolbar.Actions` grouping action buttons on the right.
   */
  children?: ReactNode
}

function FilterToolbar({ className, children }: FilterToolbarProps) {
  return (
    <div className={clsx('dnb-filter__toolbar', className)}>
      {children}
    </div>
  )
}

export type FilterToolbarActionsProps = {
  /**
   * Custom CSS class name.
   */
  className?: string
  /**
   * Action buttons or controls to display on the right side of the toolbar.
   */
  children?: ReactNode
}

function FilterToolbarActions({
  className,
  children,
}: FilterToolbarActionsProps) {
  return (
    <Flex.Horizontal
      layoutEngine="css"
      gap="medium"
      align="center"
      className={clsx('dnb-filter__toolbar-actions', className)}
    >
      {children}
    </Flex.Horizontal>
  )
}

FilterToolbar.Actions = FilterToolbarActions

export default FilterToolbar
