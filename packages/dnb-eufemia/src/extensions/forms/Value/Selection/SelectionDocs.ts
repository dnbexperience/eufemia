import type { PropertiesTableProps } from '../../../../shared/types'

export const SelectionProperties: PropertiesTableProps = {
  dataPath: {
    doc: 'The path to the context data (Form.Handler). The context data object needs to have a `value` and a `title` property. The `title` of the item that matches the `value` will be displayed.',
    type: 'string',
    status: 'optional',
  },
}
