import { useContext, useEffect, useRef } from 'react'
import type { ReactNode, Ref, RefObject, TableHTMLAttributes } from 'react'
import { clsx } from 'clsx'
import Context from '../../shared/Context'
import Provider from '../../shared/Provider'
import { useSpacing } from '../space/SpacingUtils'
import { createSkeletonClass } from '../skeleton/SkeletonHelper'
import {
  extendPropsWithContext,
  validateDOMAttributes,
  warn,
} from '../../shared/component-helper'
import ScrollView from './TableScrollView'
import { TableContext } from './TableContext'
import { useStickyColumn } from './TableStickyColumn'

import type {
  TableStickyHeaderProps,
  TableStickyHeaderSetup,
} from './TableStickyHeader'
import type { TableStickyColumnProps } from './TableStickyColumn'
import type { SkeletonShow } from '../skeleton/Skeleton'
import type { LocaleProps, SpacingProps } from '../../shared/types'
import { useHandleOddEven } from './TableTr'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import useCombinedRef from '../../shared/helpers/useCombinedRef'

export type TableSizes = 'large' | 'medium' | 'small'
export type TableVariants = 'generic'

export { ScrollView }

export type TableProps = {
  /**
   * The content of the component.
   */
  children: ReactNode

  /**
   * Custom `className` on the component root.
   */
  className?: string

  /**
   * If set to `true`, an overlaying skeleton with animation will be shown.
   */
  skeleton?: SkeletonShow

  /**
   * Spacing size inside the table header and data.
   * Default: `"large"`
   */
  size?: TableSizes

  /**
   * The style variant of the table. Only `generic` is available.
   * Default: `"generic"`
   */
  variant?: TableVariants

  /**
   * Use `true` to show borders between table data cells. Use `"horizontal"` to show only horizontal borders between rows.
   * Default: `false`
   */
  border?: boolean | 'horizontal'

  /**
   * Use `true` to show an outline border around the table.
   * Default: `false`
   */
  outline?: boolean

  /**
   * Use `false` to disable alternating row background colors (striped rows).
   * Default: `true`
   */
  striped?: boolean

  /**
   * Defines how the Table should look. Use `accordion` for an accordion-like table. Use `navigation` for a navigation table.
   * Default: `null`
   */
  mode?: 'accordion' | 'navigation'

  /**
   * Defines where the chevron will be placed, should only be used together with `mode="accordion"`.
   * Default: `"left"`
   */
  accordionChevronPlacement?: 'left' | 'right'

  /**
   * If set to `true`, the table will behave with a fixed table layout, using: `table-layout: fixed;`. Use e.g. CSS `width: 40%` on a table column to define the width.
   * Default: `null`
   */
  fixed?: boolean

  /**
   * Ref handle to collapse all expanded accordion rows. Send in a ref and use `.current()` to collapse all rows.
   * Default: `undefined`
   */
  collapseAllHandleRef?: RefObject<() => void>
} & TableStickyHeaderProps &
  TableStickyColumnProps

export type TableAllProps = TableProps &
  Omit<TableHTMLAttributes<HTMLTableElement>, 'border'> &
  LocaleProps &
  SpacingProps & {
    ref?: Ref<HTMLElement>
  }

const tableDefaultProps: Partial<TableAllProps> = {
  size: 'large',
  variant: 'generic',
}

const Table = (componentProps: TableAllProps) => {
  const context = useContext(Context)

  const allProps = extendPropsWithContext(
    componentProps,
    tableDefaultProps,
    {
      skeleton: context?.skeleton,
    },
    context?.Table
  )

  const {
    className,
    children,
    size,
    skeleton,
    variant,
    sticky,
    stickyOffset,
    stickyColumn,
    fixed,
    border,
    outline,
    striped,
    mode,
    accordionChevronPlacement,
    collapseAllHandleRef,
    ref,
    ...props
  } = allProps

  const elementRef = useRef<HTMLTableElement>(undefined)
  const stickyOffsetRef = useRef(stickyOffset)
  const updateStickyOffset =
    useRef<(offset: TableStickyHeaderProps['stickyOffset']) => void>(
      undefined
    )

  useEffect(() => {
    stickyOffsetRef.current = stickyOffset
    updateStickyOffset.current?.(stickyOffset)
  }, [stickyOffset])

  useEffect(() => {
    const table = elementRef.current
    if (!sticky || !table) {
      return undefined
    }

    let canceled = false
    let cleanup: ReturnType<TableStickyHeaderSetup>

    const start = (setup: TableStickyHeaderSetup) => {
      const apply = (offset: typeof stickyOffset) => {
        if (cleanup) {
          if (cleanup.setOffset?.(offset)) {
            return
          }
          cleanup()
        }
        cleanup = setup(table, offset)
      }

      apply(stickyOffsetRef.current)
      updateStickyOffset.current = apply
    }

    if (typeof sticky === 'function') {
      start(sticky)
    } else {
      import('./TableStickyHeader.js').then(
        ({ setupStickyHeader }) => {
          if (!canceled) {
            start((table, offset) =>
              setupStickyHeader(table, offset, sticky)
            )
          }
        },
        (error) => {
          if (!canceled) {
            warn('Could not enable Sticky mode in table:', String(error))
          }
        }
      )
    }

    return () => {
      canceled = true
      updateStickyOffset.current = undefined
      if (cleanup) {
        cleanup()
      }
    }
  }, [sticky])

  useStickyColumn(elementRef, allProps)
  const mergedRef = useCombinedRef(elementRef, ref)

  const { trCountRef, rerenderAlias, lastRows, onHiddenChange } =
    useHandleOddEven({
      children,
      tableRef: elementRef,
    })
  const collapseTrCallbacks = useRef<(() => void)[]>([])

  useEffect(() => {
    if (collapseAllHandleRef) {
      const mutableCollapseAllHandleRef =
        collapseAllHandleRef as RefObject<() => void>
      mutableCollapseAllHandleRef.current = () => {
        collapseTrCallbacks.current.forEach((callback) => callback())
      }
    }
  }, [collapseAllHandleRef])

  const skeletonClasses = createSkeletonClass('font', skeleton, context)

  validateDOMAttributes(allProps, props)

  const tableProps = useSpacing(allProps, {
    ...props,
    ref: mergedRef,
    className: clsx(
      'dnb-table',
      variant && `dnb-table__variant--${variant}`,
      size && `dnb-table__size--${size}`,
      sticky && 'dnb-table--sticky',
      stickyColumn && `dnb-table--sticky-column-${stickyColumn}`,
      fixed && 'dnb-table--fixed',
      border && 'dnb-table--border',
      typeof border === 'string' && `dnb-table--border-${border}`,
      border === false && 'dnb-table--no-border',
      outline && 'dnb-table--outline',
      striped === false && 'dnb-table--no-striped',
      mode === 'accordion' && 'dnb-table--accordion',
      mode === 'navigation' && 'dnb-table--navigation',
      skeletonClasses,
      className
    ),
  })

  return (
    <Provider skeleton={Boolean(skeleton)}>
      <TableContext
        value={{
          trCountRef,
          rerenderAlias,
          lastRows,
          onHiddenChange,
          collapseTrCallbacks,
          allProps: {
            ...allProps,
            ...context.getTranslation(componentProps).Table,
          },
        }}
      >
        <table {...tableProps}>{children}</table>
      </TableContext>
    </Provider>
  )
}

withComponentMarkers(Table, { _supportsSpacingProps: true })

export default Table
export { useTableKeyboardNavigation } from './useTableKeyboardNavigation'
export { default as Th } from './TableTh'
export { default as Td } from './TableTd'
export { default as Tr } from './TableTr'
export { useTableHighlight } from './useTableHighlight'

Table.ScrollView = ScrollView
