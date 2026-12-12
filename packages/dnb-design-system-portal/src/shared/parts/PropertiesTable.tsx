import type { CSSProperties, ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import styled from '@emotion/styled'
import { Table, Td, Th, Tr } from '@dnb/eufemia/src'
import { useHandleSortState } from '@dnb/eufemia/src/components/table/useHandleSortState'
import type { PropertiesTableProps } from '@dnb/eufemia/src/shared/types'
import basicComponents from '../tags/markdownComponents'

const components = {
  ...basicComponents,
  p: ({ node, ...props }) => <span {...props} />,
}

const StyledTable = styled(Table)`
  td:not(.description):not(.type) {
    white-space: nowrap;
  }

  /* Stack each row on small screens, so the description stays visible */
  @media screen and (max-width: 40em) {
    &&& {
      --table-border: none;
    }

    thead,
    tbody {
      display: block;
    }

    tr {
      display: flex;
      flex-wrap: wrap;
    }

    /* The hidden cell borders reach 1px past each cell, so clip them, or the table scrolls sideways */
    tbody tr {
      overflow-x: clip;
      border-top: var(--table-border-width) solid var(--table-border-color);
      background-color: var(--table-td-background);
    }

    /* Fit the longest monospaced property name, so all rows align */
    &&& :is(th, td):first-of-type {
      flex: 0 0 auto;
      width: min(
        calc(var(--property-chars, 12) * 0.525em + 0.5em + 2rem + 2px),
        100%
      );
    }

    /* The type moves below the property when there is no room */
    &&& :is(th, td).type,
    &&& th:nth-of-type(2) {
      flex: 1 1 8rem;
    }

    &&& th.default-value,
    &&& th.description {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      overflow: hidden;
      clip-path: inset(50%);
    }

    /* "anywhere" also lets long tokens shrink the cell, so it fits the screen */
    &&& td {
      white-space: normal;
      overflow-wrap: anywhere;
    }

    &&& td.default-value,
    &&& td.description {
      flex: 1 0 100%;
      padding-top: 0;
    }

    td.default-value:empty {
      display: none;
    }

    td.default-value:has(> code)::before {
      content: 'Default: ';
      content: 'Default: ' / '';
    }
  }
`

const stringColor =
  'color-mix(in srgb, var(--token-color-text-error) 60%, var(--token-color-text-neutral))'

const colors = {
  type: {
    default: 'var(--token-color-text-positive)',
    primitive: 'var(--token-color-text-positive)',
    string: stringColor,
  },
  value: {
    default: 'var(--token-color-text-positive)',
    undefined: 'var(--token-color-text-neutral)',
    string: stringColor,
  },
}

export const FormattedCode = ({
  variant,
  strikethrough,
  children,
  style = {},
  ...rest
}: {
  variant?: 'prop' | 'type' | 'value'
  strikethrough?: boolean
  style?: CSSProperties
  children?: ReactNode
}) => {
  if (strikethrough) {
    style.textDecoration = 'line-through'
  }
  if (typeof children === 'string') {
    switch (variant) {
      case 'prop': {
        break // add prop name styling at a future date with color 'var(--color-indigo)'
      }
      case 'type': {
        style.color = isString(children)
          ? colors.type.string
          : isPrimitive(children)
            ? colors.type.primitive
            : colors.type.default
        style.background = 'none'
        style.boxShadow = 'none'
        break
      }
      case 'value': {
        style.color = isString(children)
          ? colors.value.string
          : children === 'undefined' || children === 'null'
            ? colors.value.undefined
            : colors.value.default
        style.background = 'none'
        style.boxShadow = 'none'
        break
      }
    }
    return components.code({
      children: formatIfMarkdown(children),
      style,
      ...rest,
    })
  }
  return components.code({ children, style, ...rest })
}

export default function PropertiesTable({
  props,
  valueType = 'string',
  omit,
  pick,
  showDefaultValue = false,
}: {
  props: PropertiesTableProps
  valueType?: unknown
  omit?: string[]
  pick?: string[]
  showDefaultValue: boolean
}) {
  const { sortState, sortHandler, activeSortName } = useHandleSortState(
    {
      property: {
        direction: 'off',
      },
    },
    {
      direction: 'off',
      modes: ['asc', 'desc', 'off'],
    }
  )

  const entries = Object.entries(props || {}).filter(([key, props]) => {
    if (!props) {
      return false
    }
    if (pick && !pick.includes(key)) {
      return false
    }
    if (omit && omit.includes(key)) {
      return false
    }
    return true
  })

  if (activeSortName === 'property') {
    const direction = sortState.property.reversed ? -1 : 1
    entries.sort(
      ([a], [b]) =>
        direction *
        sortablePropertyName(a).localeCompare(sortablePropertyName(b))
    )
  }

  // At least 7 characters, so the "Property" header and its sort icon fit
  const propertyChars = Math.max(
    7,
    ...entries.map(([key]) => getVisiblePropertyName(key).length)
  )

  const tableRows = entries.map(([key, props]) => {
    const { type, defaultValue, doc, status } = props

    return (
      <Tr key={key} role="row">
        <Td role="cell">
          <FormattedCode
            variant="prop"
            strikethrough={status === 'deprecated'}
          >
            {key}
          </FormattedCode>
        </Td>
        <Td className="type" role="cell">
          {(Array.isArray(type) ? type : [type])
            .map((t) => {
              if (typeof t === 'string') {
                if (String(t).includes('{valueType}')) {
                  if (Array.isArray(valueType)) {
                    return valueType
                      .map((t, i) => {
                        return (
                          <FormattedCode key={t + i} variant="type">
                            {t}
                          </FormattedCode>
                        )
                      })
                      .reduce((prev, curr) => (
                        <>
                          {prev} <br /> {curr}
                        </>
                      ))
                  }

                  t = valueType as string
                }

                return (
                  <FormattedCode key={t} variant="type">
                    {t}
                  </FormattedCode>
                )
              }
            })
            .reduce((prev, curr) => (
              <>
                {prev} <br /> {curr}
              </>
            ))}
        </Td>
        {showDefaultValue && (
          <Td className="default-value" role="cell">
            {defaultValue ? (
              <FormattedCode variant="value">{defaultValue}</FormattedCode>
            ) : (
              status === 'required' && 'REQUIRED'
            )}
          </Td>
        )}
        <Td className="description" role="cell">
          {(!showDefaultValue || status === 'deprecated') && (
            <em>({status}) </em>
          )}
          <ReactMarkdown
            // @ts-expect-error -- strictFunctionTypes
            components={components}
            remarkPlugins={[remarkGfm]}
          >
            {doc}
          </ReactMarkdown>
        </Td>
      </Tr>
    )
  })

  return (
    <Table.ScrollView bottom="medium">
      <StyledTable
        outline
        border
        // Keep the table semantics when CSS stacks the rows on small screens
        role="table"
        style={{ '--property-chars': propertyChars } as CSSProperties}
      >
        <thead>
          <Tr role="row">
            <Th
              noWrap
              sortable
              active={sortState.property.active}
              reversed={sortState.property.reversed}
              role="columnheader"
            >
              <Th.SortButton
                text="Property"
                title="Sort by property name"
                onClick={sortHandler.property}
              />
            </Th>
            <Th role="columnheader">Type</Th>
            {showDefaultValue && (
              <Th className="default-value" role="columnheader">
                Default value
              </Th>
            )}
            <Th className="description" role="columnheader">
              Description
            </Th>
          </Tr>
        </thead>
        <tbody>{tableRows}</tbody>
      </StyledTable>
    </Table.ScrollView>
  )
}

function isString(str: string) {
  return ["'", '"', '`'].includes(str.substring(0, 1))
}

function isPrimitive(type: string) {
  return [
    'boolean',
    'true',
    'false',
    'number',
    'bigint',
    'string',
    'symbol',
  ].includes(typeWithoutArray(type))
}

function typeWithoutArray(type: string) {
  if (type.endsWith('[]')) {
    return type.slice(0, -2)
  } else if (type.startsWith('Array<') && type.endsWith('>')) {
    return type.slice(6, -1)
  }
  return type
}

function sortablePropertyName(name: string): string {
  const match = name.match(/^\[([^\]]+)\]/)
  return match ? match[1] : name
}

function getVisiblePropertyName(name: string): string {
  return name.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
}

export function formatIfMarkdown(name: string): ReactNode | string {
  if (name.includes('](')) {
    return (
      // @ts-expect-error -- strictFunctionTypes
      <ReactMarkdown components={components}>{name}</ReactMarkdown>
    )
  }

  return name
}
