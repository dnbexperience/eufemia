import { Td, Th, Tr } from '@dnb/eufemia/src'
import palette from '@dnb/eufemia/src/style/themes/sbanken/sbanken-theme-expressive-colors.scss?raw'
import { basicComponents } from '../../../shared/tags'
import Table from '../../../shared/tags/Table'
import ColorValue from './ColorValue'

const MDXCode = basicComponents.code
const colors = Array.from(
  palette.matchAll(/^\s*(--expressive-sbanken-[\w-]+):\s*([^;]+);/gm)
)

export default function ExpressiveColorTable() {
  return (
    <Table>
      <caption className="dnb-sr-only">Sbanken Expressive palette</caption>
      <thead>
        <Tr>
          <Th>CSS variable</Th>
          <Th>Value</Th>
        </Tr>
      </thead>
      <tbody>
        {colors.map(([, name, value]) => (
          <Tr key={name}>
            <Td>
              <MDXCode>{name}</MDXCode>
            </Td>
            <Td>
              <ColorValue value={value} />
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  )
}
