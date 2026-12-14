import type { PropertiesTableProps } from '../../../../shared/types'
import { ValueProperties } from '../ValueDocs'

const { label, transformLabel, help } = ValueProperties

export const CompositionProperties: PropertiesTableProps = {
  label,
  help,
  transformLabel,
  maxWidth: {
    doc: 'Use `small`, `medium` or `large` for predefined standard max widths. Defaults to `auto`.',
    type: ['"auto"', '"small"', '"medium"', '"large"'],
    status: 'optional',
  },
  gap: {
    doc: 'The gap between the different value blocks. Can be `xx-small`, `x-small`, `small`, `medium`, `large` or `false`. Defaults to `xx-small`.',
    type: [
      '"xx-small"',
      '"x-small"',
      '"small"',
      '"medium"',
      '"large"',
      'false',
    ],
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}
