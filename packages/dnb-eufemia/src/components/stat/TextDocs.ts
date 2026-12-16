import type { PropertiesTableProps } from '../../shared/types'
import {
  pickNumberFormatProps,
  skeletonProperty,
  spacingProperties,
} from './StatDocsUtils'
import { NumberFormatNumberProperties } from '../number-format/NumberFormatDocs'

export const TextProperties: PropertiesTableProps = {
  children: {
    doc: 'Custom visible content rendered using Stat value typography.',
    type: ['React.ReactNode'],
    status: 'optional',
  },
  fontSize: {
    doc: 'Typography size for the text content. Defaults to `basis`.',
    type: [
      '"x-small"',
      '"small"',
      '"basis"',
      '"medium"',
      '"large"',
      '"x-large"',
      '"xx-large"',
    ],
    status: 'optional',
  },
  fontWeight: {
    doc: 'Typography weight for the text content.',
    type: ['"light"', '"regular"', '"medium"', '"bold"'],
    status: 'optional',
  },
  colorizeBySign: {
    doc: 'If `true`, text color follows a signed child value when possible. You can also pass a number directly to control the tone for custom content.',
    type: ['boolean', 'number'],
    defaultValue: 'false',
    status: 'optional',
  },
  ...pickNumberFormatProps(NumberFormatNumberProperties, ['srLabel']),
  skeleton: skeletonProperty,
  '[Space](/web/layout-and-typography/layout/space/properties)':
    spacingProperties,
}
