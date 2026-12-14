import Table, { Td, Th, Tr } from '@dnb/eufemia/src/components/Table'
import type { TableSizes } from '@dnb/eufemia/src/components/Table'
import { TableProperties } from '@dnb/eufemia/src/components/table/TableDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <ComponentPreview
      component="Table"
      code={(element) => elementCode(element, { Table, Td, Th, Tr })}
      sourceImports={[
        "import Table, { Td, Th, Tr } from '@dnb/eufemia/components/Table'",
      ]}
      initialValues={{
        size: '' as TableSizes | '',
        border: '',
        striped: true,
        outline: false,
        skeleton: false,
      }}
      properties={TableProperties}
      controls={{
        size: {
          options: {
            '': 'Default (large)',
            medium: 'Medium',
            small: 'Small',
          },
        },
        border: {
          options: {
            '': 'Default',
            all: 'All',
            horizontal: 'Horizontal',
            none: 'None',
          },
        },
      }}
    >
      {({ border, size, ...values }) => (
        <Table
          {...values}
          {...(size ? { size } : {})}
          border={
            border === ''
              ? undefined
              : border === 'horizontal'
                ? border
                : border === 'all'
          }
        >
          <caption>Recent transactions</caption>
          <thead>
            <Tr>
              <Th scope="col">Description</Th>
              <Th scope="col">Amount</Th>
            </Tr>
          </thead>
          <tbody>
            <Tr>
              <Td>Groceries</Td>
              <Td>250 kr</Td>
            </Tr>
            <Tr>
              <Td>Transport</Td>
              <Td>120 kr</Td>
            </Tr>
            <Tr>
              <Td>Books</Td>
              <Td>180 kr</Td>
            </Tr>
          </tbody>
        </Table>
      )}
    </ComponentPreview>
  )
}
