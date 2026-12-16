import type { PropertiesTableProps } from '../../shared/types'

export const CodeProperties: PropertiesTableProps = {
  ref: {
    doc: 'Ref forwarded to the `code` element.',
    type: 'React.Ref',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}
