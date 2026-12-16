import type { PropertiesTableProps } from '../../shared/types'

export const BlockquoteProperties: PropertiesTableProps = {
  noBackground: {
    doc: 'Hides the blockquote background by making it transparent.',
    type: 'boolean',
    status: 'optional',
  },
  direction: {
    doc: 'Determines the flow direction of the content inside of blockquote. Can be either `horizontal` or `vertical`. Defaults to `horizontal`.',
    type: ['"horizontal"', '"vertical"'],
    status: 'optional',
  },
  ref: {
    doc: 'Ref forwarded to the `blockquote` element.',
    type: 'React.Ref',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}
