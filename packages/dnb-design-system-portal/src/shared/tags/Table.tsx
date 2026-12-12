/**
 * Inline Tag
 *
 */

import { Children, cloneElement, isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import styled from '@emotion/styled'
import { Table as TableElement } from '@dnb/eufemia/src/components'
import { Tr } from '@dnb/eufemia/src'

const StyledTable = styled(TableElement)`
  td {
    white-space: nowrap;
  }

  /* Let text wrap on small screens, so more columns fit the screen */
  @media screen and (max-width: 40em) {
    td {
      white-space: normal;
    }

    td code {
      word-break: normal;
      overflow-wrap: break-word;
    }
  }

  /* Chromium breaks at <wbr> even inside white-space: nowrap */
  @media screen and (min-width: 40.00625em) {
    td wbr {
      display: none;
    }
  }
`

// Tables with more columns scroll anyway, so they do not get a minimum width
const NarrowStyledTable = styled(StyledTable)`
  @media screen and (max-width: 40em) {
    td {
      min-width: 6rem;
    }
  }
`

export default function Table({ children }) {
  // make sure we get the table children
  children =
    recursiveFind(children, (child) =>
      child.type === 'table'
        ? (child.props as { children?: ReactNode }).children
        : false
    ) || children

  const columnCount =
    recursiveFind(children, (child) =>
      child.type === 'tr' || child.type === Tr
        ? Children.toArray(child.props.children).filter(isValidElement)
            .length
        : false
    ) || 0

  children = recursiveMap(
    children,
    (child: ReactNode, isValid: boolean) => {
      if (!isValid && typeof child === 'string') {
        const checkChild = String(child).trim()
        if (checkChild.length === 0) {
          return null
        }

        if (!/\s/.test(checkChild)) {
          if (isLongPath(checkChild)) {
            return addPathBreaks(child, { keepSegments: true })
          }

          if (isLongIdentifier(checkChild)) {
            return addIdentifierBreaks(child)
          }

          // In wide tables, which scroll anyway, keep tokens like
          // "--token-color-text" from breaking at every hyphen
          if (checkChild.includes('-') && columnCount > 4) {
            return <span style={noWrapStyle}>{child}</span>
          }
        } else if (checkChild.split(/\s+/).some(isLongPath)) {
          return addPathBreaks(child)
        }
      }

      if (isValidElement(child)) {
        const htmlChild = child as ReactElement<
          React.HTMLAttributes<HTMLElement>
        >

        // Add Eufemia table classes to plain HTML elements from MDX
        if (child.type === 'tr') {
          child = cloneElement(htmlChild, {
            className: 'dnb-table__tr',
          })
        } else if (child.type === 'th') {
          child = cloneElement(htmlChild, {
            className: 'dnb-table__th',
          })
        } else if (child.type === 'td') {
          const tdChildren = getChildren(child as ChildWithChildren)
          if (tdChildren?.length === 1) {
            const text = String(tdChildren?.[0])
            if (
              text.startsWith('#') &&
              (text.length === 7 || text.length === 4)
            ) {
              // manipulate the colors, if provided
              return (
                <td
                  className="dnb-table__td"
                  aria-hidden
                  style={prepareStyleWithSameColor(text)}
                >
                  {text}
                </td>
              )
            }
          }

          child = cloneElement(htmlChild, {
            className: 'dnb-table__td',
          })
        }
      }

      return child
    }
  )

  const TableComponent = columnCount > 4 ? StyledTable : NarrowStyledTable

  return (
    <TableElement.ScrollView bottom="medium">
      <TableComponent border outline>
        {children}
      </TableComponent>
    </TableElement.ScrollView>
  )
}

type ChildWithChildren = ReactElement<{
  children?: ReactNode
}>

function getChildren(children: ChildWithChildren) {
  return recursiveMap(children.props.children, (child) => child)
}

function recursiveFind(
  children: ReactNode,
  func: (child: ChildWithChildren) => unknown
) {
  let found = null
  if (children) {
    Children.forEach(children, (child) => {
      if (!isValidElement(child)) {
        return
      }
      found = func(child as ChildWithChildren)
      if (found) {
        return found
      } else if (
        child.props &&
        (child.props as { children?: ReactNode }).children
      ) {
        found = recursiveFind(
          (child.props as { children: ReactNode }).children,
          func
        )
        if (found) {
          return found
        }
      }
    })
  }
  return found
}

function recursiveMap(
  children: ReactNode,
  func: ((child: ReactNode, isValid: boolean) => ReactNode) | null = null
): ReactNode[] {
  return Children.map(children, (child: ReactNode) => {
    if (!isValidElement(child)) {
      return func ? func(child, false) : child
    }

    const childWithChildren = child as ChildWithChildren
    if (childWithChildren.props.children) {
      child = cloneElement(
        childWithChildren,
        {},
        recursiveMap(childWithChildren.props.children, func)
      ) as ChildWithChildren
    }

    return func ? func(child, true) : child
  }) as ReactNode[]
}

const noWrapStyle = { whiteSpace: 'nowrap' } as const

// Long paths like "@dnb/eufemia/components/input" have no spaces to wrap at
function isLongPath(text: string) {
  return text.length > 20 && text.includes('/')
}

// Long names like "useNumberFormatWithParts" wrap at word boundaries
function isLongIdentifier(text: string) {
  return (
    text.length > 16 && !text.includes('-') && /[a-z][A-Z]|\./.test(text)
  )
}

// Splits after each match. Regex lookbehind would be simpler, but older
// Safari versions the portal supports cannot parse it.
function splitAfter(text: string, pattern: RegExp) {
  return text.replace(pattern, '$&\u0000').split('\u0000').filter(Boolean)
}

function addIdentifierBreaks(text: string) {
  return (
    <>
      {splitAfter(text, /[a-z0-9](?=[A-Z])|\./g).flatMap((part, i) =>
        i > 0 ? [<wbr key={`wbr${i}`} />, part] : [part]
      )}
    </>
  )
}

function addPathBreaks(text: string, { keepSegments = false } = {}) {
  return (
    <>
      {splitAfter(text, /\//g).flatMap((part, i) => {
        const segment = keepSegments ? (
          <span key={i} style={noWrapStyle}>
            {part}
          </span>
        ) : (
          part
        )
        return i > 0 ? [<wbr key={`wbr${i}`} />, segment] : [segment]
      })}
    </>
  )
}

function prepareStyleWithSameColor(hex: string) {
  return {
    color: hex,
    background: hex,
    fontFamily: 'var(--font-family-monospace)',
    width: 0,
  }
}
