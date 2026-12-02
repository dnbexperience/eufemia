import { Table } from '@dnb/eufemia/src'
import { TableProperties } from '@dnb/eufemia/src/components/table/TableDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Table"
      components={{ Table }}
      initialValues={{
        striped: true,
        border: false,
        outline: false,
        size: 'medium',
        skeleton: false,
      }}
      properties={TableProperties}
    >
      <Table>
        <caption>Recent transactions</caption>
        <thead>
          <tr>
            <th scope="col">Description</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Groceries</td>
            <td>250 kr</td>
          </tr>
          <tr>
            <td>Transport</td>
            <td>120 kr</td>
          </tr>
          <tr>
            <td>Books</td>
            <td>180 kr</td>
          </tr>
        </tbody>
      </Table>
    </DemoPreview>
  )
}
