import {
  Children,
  Fragment,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type {
  ReactNode,
  RefObject,
  SyntheticEvent,
  TableHTMLAttributes,
} from 'react'
import { clsx } from 'clsx'
import { TableAccordionHead } from './table-accordion/TableAccordionHead'
import { TableNavigationHead } from './table-navigation/TableNavigationHead'
import { TableAccordionContentRow } from './table-accordion/TableAccordionContent'
import { TableContext } from './TableContext'
import { TableTrContext } from './TableTrContext'

export type TableTrClickInfo = {
  trElement: HTMLTableRowElement | null
}

export type TableTrProps = {
  /**
   * Override the automatic variant of the current row. The next row one will continue with the opposite.
   */
  variant?: 'even' | 'odd'

  /**
   * If set to `true`, the inherited header text will not wrap to new lines.
   * Default: `false`
   */
  noWrap?: boolean

  /**
   * Vertical alignment of all cell content in the row.
   */
  verticalAlign?: 'top' | 'middle' | 'bottom'

  /**
   * If set to `true`, all `<Td>` and `<Th>` cells in the row receive a highlighted background.
   * Default: `false`
   */
  highlight?: boolean

  /**
   * Use `true` to render the `<Tr>` initially as expanded.
   * Default: `false`
   */
  expanded?: boolean

  /**
   * Use `true` to disable the `<Tr>` to be accessible as an interactive element.
   * Default: `false`
   */
  disabled?: boolean

  /**
   * Use `true` to disable the expand/collapse animation.
   * Default: `false`
   */
  noAnimation?: boolean

  /**
   * When `true`, keeps the accordion content in the DOM when closed. Defaults to `false`.
   * Default: `false`
   */
  keepInDOM?: boolean

  /**
   * When `true`, keeps collapsed accordion content findable by the browser's find-in-page feature. Defaults to the value of `keepInDOM`.
   */
  openOnFind?: boolean

  /**
   * Will emit when user clicks/expands or on keydown space/enter (in `mode="accordion"` and `mode="navigation"`) in the table row. The second argument is an object with `trElement` (the `HTMLTableRowElement`).
   */
  onClick?: (event: SyntheticEvent, info: TableTrClickInfo) => void

  /**
   * Will emit when table row is expanded. Returns an object with the table row as the target: `{ target }`.
   */
  onOpen?: ({ target }: { target: HTMLTableRowElement }) => void

  /**
   * Will emit when table row is closed (after it was open). Returns an object with the table row as the target: `{ target }`.
   */
  onClose?: ({ target }: { target: HTMLTableRowElement }) => void

  /**
   * The content of the component.
   */
  children: ReactNode
}

export default function Tr(
  componentProps: TableTrProps &
    Omit<TableHTMLAttributes<HTMLTableRowElement>, 'onClick'>
) {
  const {
    variant,
    noWrap,
    verticalAlign,
    highlight,
    className: _className,
    ...restProps
  } = componentProps

  const { currentVariant, isLast, count } = useHandleTrVariant({
    variant,
    hidden: restProps.hidden,
  })

  const className = clsx(
    'dnb-table__tr',
    currentVariant && `dnb-table__tr--${currentVariant}`,
    isLast && 'dnb-table__tr--last',
    noWrap && 'dnb-table--no-wrap',
    verticalAlign && `dnb-table__tr--vertical-align-${verticalAlign}`,
    _className
  )

  const tableContext = useContext(TableContext)
  const trContext = highlight ? { highlight } : null

  if (tableContext?.allProps?.mode === 'accordion') {
    return (
      <TableTrContext value={trContext}>
        <TableAccordionHead
          count={count}
          className={className}
          {...restProps}
        />
      </TableTrContext>
    )
  }
  if (tableContext?.allProps?.mode === 'navigation') {
    return (
      <TableTrContext value={trContext}>
        <TableNavigationHead className={className} {...restProps} />
      </TableTrContext>
    )
  }

  const {
    expanded,
    disabled,
    noAnimation,
    keepInDOM,
    openOnFind,
    onClick,
    onOpen,
    onClose,
    ...trProps
  } = restProps

  return (
    <TableTrContext value={trContext}>
      <tr role="row" className={className} {...trProps} />
    </TableTrContext>
  )
}

function useHandleTrVariant({ variant, hidden }) {
  const tableContext = useContext(TableContext)

  /**
   * Handle odd/even
   */
  const countRef = tableContext?.trCountRef.current
  const lastRenderAliasRef = useRef(null)
  const hasIncrementedRef = useRef(false)

  // The count gives odd/even, and rows with an explicit variant can share it.
  // The row number is unique, so it finds the last row.
  const increment = useCallback(() => {
    if (typeof countRef === 'undefined') {
      return { count: 0, row: 0 }
    }
    if (
      !variant ||
      (variant === 'even' && countRef.count % 2 === 1) ||
      (variant === 'odd' && countRef.count % 2 === 0)
    ) {
      countRef.count++
    }
    countRef.rows++
    if (!hidden) {
      countRef.last = countRef.rows
    }

    return { count: countRef.count, row: countRef.rows }
  }, [countRef, variant, hidden])

  // When the table can't see the rows in its children, it can't see this change either
  const isHidden = Boolean(hidden)
  const isHiddenRef = useRef(isHidden)
  const onHiddenChange = tableContext?.onHiddenChange
  useEffect(() => {
    if (isHiddenRef.current !== isHidden) {
      isHiddenRef.current = isHidden
      onHiddenChange?.()
    }
  }, [isHidden, onHiddenChange])

  const [{ count, row }, setCount] = useState(() => {
    // Guard against StrictMode double-invocation of useState initializer.
    // Refs persist across StrictMode's double-calls, so the second call
    // returns the current count without re-incrementing.
    if (hasIncrementedRef.current) {
      return { count: countRef?.count ?? 0, row: countRef?.rows ?? 0 }
    }

    hasIncrementedRef.current = true
    return increment()
  })

  useEffect(() => {
    if (lastRenderAliasRef.current === null) {
      // Initial mount - useState already handled the count
      lastRenderAliasRef.current = tableContext?.rerenderAlias
      return // stop here
    }

    if (lastRenderAliasRef.current !== tableContext?.rerenderAlias) {
      lastRenderAliasRef.current = tableContext?.rerenderAlias
      hasIncrementedRef.current = false
    }

    if (!hasIncrementedRef.current) {
      hasIncrementedRef.current = true
      setCount(increment())
    }
  }, [tableContext?.rerenderAlias, increment])

  /**
   * Find out the current odd/even when "accordionContent" is used.
   * Because we have now an additional "tr" element.
   * Then the CSS can't figure out the correct nth element (nth-of-type)
   * and we need to set it manually (nth-child and nth-of-type do not respect classes, so we can't ignore this one).
   */
  let currentVariant = variant
  if (!currentVariant) {
    currentVariant = count % 2 ? 'odd' : 'even'
  }
  // The last row that is not hidden in each tbody draws the line under it.
  // Until the rows are counted, no row is marked, since each row would count as the last one when it renders.
  // With every row marked, the CSS of the line under each tbody would make every change of a row slow in Chromium.
  const isLast = row > 0 && Boolean(tableContext?.lastRows.includes(row))
  return {
    currentVariant,
    isLast,
    count,
  }
}

/**
 * Handle odd/even on re-render and StrictMode
 */
export function useHandleOddEven({
  children,
  tableRef,
}: {
  /**
   * The content of the component.
   */
  children: ReactNode
  tableRef: RefObject<HTMLTableElement | null>
}) {
  // Create this ref in order to "auto" set even/odd class in tr elements
  const trCountRef = useRef({ count: 0, rows: 0, last: 0 })

  // When the rows can be seen in the children, the last row that is not hidden in each tbody is known from the first render,
  // also when a row is hidden or shown, which does not count the rows again.
  const rows = useMemo(() => getRows(children), [children])

  // Otherwise they are found in the table after all Tr effects have settled.
  // Reading countRef during render is unreliable because each Tr
  // mutates it via increment(), so intermediate renders see partial values.
  const [settled, setSettled] = useState(() => ({
    key: rows?.key ?? null,
    lasts: rows?.lasts ?? [],
  }))

  // A row inside a component can be hidden or shown without a new render of the table
  const [hiddenAlias, setHiddenAlias] = useState({})
  const onHiddenChange = useCallback(() => setHiddenAlias({}), [])

  // When the alias changes, all tr's will rerender and get a new even/odd color
  // This is useful, when one tr gets removed
  const [rerenderAlias, setRerenderAlias] = useState({})

  const forceRerender = useCallback(() => {
    trCountRef.current.count = 0
    trCountRef.current.rows = 0
    trCountRef.current.last = 0
    setRerenderAlias({})
  }, [])

  // Recount only when rows are added, removed or moved,
  // so a re-render with the same rows stays a single render
  const rowsKeyRef = useRef<string | null>(null)
  const isRecountingRef = useRef(false)
  const isMounted = useRef(false)
  useEffect(() => {
    const rowsKey = rows?.key ?? null
    if (
      isMounted.current &&
      (rowsKey === null || rowsKey !== rowsKeyRef.current)
    ) {
      isRecountingRef.current = true
      forceRerender()
    }
    rowsKeyRef.current = rowsKey
    isMounted.current = true
  }, [children, rows, forceRerender])

  // Runs after all child (Tr) effects, so trCountRef.current is final.
  // The dependency array is required: without it the effect runs after every
  // commit and would loop indefinitely when the Table lives inside content
  // that re-renders on its own (e.g. an infinity-scrolled Pagination), since
  // each re-render mutates trCountRef.current and setSettled would
  // trigger yet another render.
  useEffect(() => {
    // The count was just reset, so keep the total until the rows have counted again
    if (isRecountingRef.current) {
      isRecountingRef.current = false
      return // stop here
    }

    // The rows have counted themselves after a recount, or when a component renders them.
    // Setting the same count would render once more.
    const key = rows?.key ?? null
    const lasts = rows?.lasts ??
      getLastRowsInTable(tableRef.current, trCountRef.current.rows) ?? [
        trCountRef.current.last,
      ]
    if (
      (!rows || key !== settled.key) &&
      (key !== settled.key || String(lasts) !== String(settled.lasts))
    ) {
      setSettled({ key, lasts })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- With settled, its own update would run it again (see above)
  }, [children, rerenderAlias, hiddenAlias])

  // Until the rows have counted again after they were added, removed or moved, keep the settled count
  const lastRows =
    rows && rows.key === settled.key ? rows.lasts : settled.lasts

  return {
    trCountRef,
    rerenderAlias,
    lastRows,
    onHiddenChange: rows ? undefined : onHiddenChange,
    setRerenderAlias,
  }
}

/**
 * Returns the numbers of the last Tr rows that are not hidden, in each tbody and in the table, like getRows,
 * but from the rows in the table, for when they can't be seen in the children.
 * Returns null when the table has other rows than the counted ones, because the numbers would not match.
 */
function getLastRowsInTable(
  table: HTMLTableElement | null,
  count: number
): number[] | null {
  if (!table) {
    return null
  }

  let row = 0
  let last = 0
  const lasts: number[] = []

  for (const section of Array.from(table.children)) {
    let lastInTbody = 0

    for (const tr of Array.from(section.children) as HTMLElement[]) {
      if (
        tr.tagName === 'TR' &&
        tr.classList.contains('dnb-table__tr') &&
        !tr.classList.contains('dnb-table__tr__accordion-content')
      ) {
        row++
        if (!tr.hidden) {
          last = row
          lastInTbody = row
        }
      }
    }

    if (section.tagName === 'TBODY' && lastInTbody > 0) {
      lasts.push(lastInTbody)
    }
  }

  if (row !== count) {
    return null
  }

  if (last > 0 && !lasts.includes(last)) {
    lasts.push(last)
  }

  return lasts
}

/**
 * Returns a key that changes when Tr rows are added, removed or moved,
 * and the numbers of the last Tr rows that are not hidden, in each tbody and in the table, like "increment" in useHandleTrVariant.
 * Returns null when another component may render rows, because they can't be seen here.
 */
function getRows(
  children: ReactNode
): { key: string; lasts: number[] } | null {
  let rowsKey = ''
  let row = 0
  let last = 0
  let lastInTbody = 0
  const lasts: number[] = []
  let hasHiddenRows = false

  const collect = (nodes: ReactNode) => {
    // The keys from toArray include the position in nested arrays, like React uses to keep rows
    Children.toArray(nodes).forEach((node) => {
      if (hasHiddenRows || !isValidElement(node)) {
        return
      }

      const {
        variant,
        hidden,
        children: nodeChildren,
      } = node.props as {
        /**
         * Override the automatic variant of the current row. The next row one will continue with the opposite.
         */
        variant?: TableTrProps['variant']
        hidden?: boolean
        /**
         * The content of the component.
         */
        children?: ReactNode
      }

      if (node.type === Tr) {
        rowsKey += `${node.key}:${variant}|`

        row++
        if (!hidden) {
          last = row
          lastInTbody = row
        }
      } else if (
        node.type === Fragment ||
        node.type === 'thead' ||
        node.type === 'tbody' ||
        node.type === 'tfoot'
      ) {
        rowsKey += `${String(node.type)}:${node.key}(`
        if (node.type === 'tbody') {
          lastInTbody = 0
          collect(nodeChildren)
          if (lastInTbody > 0) {
            lasts.push(lastInTbody)
          }
        } else {
          collect(nodeChildren)
        }
        rowsKey += ')'
      } else if (typeof node.type !== 'string') {
        hasHiddenRows = true
      }
    })
  }

  collect(children)

  if (last > 0 && !lasts.includes(last)) {
    lasts.push(last)
  }

  return hasHiddenRows ? null : { key: rowsKey, lasts }
}

Tr.AccordionContent = TableAccordionContentRow
