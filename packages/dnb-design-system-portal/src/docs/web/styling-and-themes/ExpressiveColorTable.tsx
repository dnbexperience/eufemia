import type { CSSProperties } from 'react'
import { Td, Th, Tr } from '@dnb/eufemia/src'
import palette from '@dnb/eufemia/src/style/themes/sbanken/sbanken-theme-expressive-colors.scss?raw'
import { basicComponents } from '../../../shared/tags'
import Table from '../../../shared/tags/Table'

const MDXCode = basicComponents.code
const colors = Array.from(
  palette.matchAll(/^\s*(--expressive-sbanken-[\w-]+):\s*([^;]+);/gm)
)

const swatchStyle: CSSProperties = {
  display: 'inline-block',
  width: '1rem',
  height: '1rem',
  marginInlineEnd: '0.5rem',
  border: '1px solid var(--token-color-stroke-neutral-subtle)',
  borderRadius: 'var(--token-radius-sm)',
  verticalAlign: 'middle',
}

export default function ExpressiveColorTable() {
  return (
    <Table>
      <caption className="dnb-sr-only">Sbanken Expressive palette</caption>
      <thead>
        <Tr>
          <Th scope="col">CSS variable</Th>
          <Th scope="col">Value</Th>
        </Tr>
      </thead>
      <tbody>
        {colors.map(([, name, value]) => (
          <Tr key={name}>
            <Td>
              <MDXCode>{name}</MDXCode>
            </Td>
            <Td>
              <span
                aria-hidden
                style={{ ...swatchStyle, backgroundColor: value }}
              />
              <MDXCode>{value}</MDXCode>
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  )
}
