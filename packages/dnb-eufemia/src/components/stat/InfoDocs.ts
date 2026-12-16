import type { PropertiesTableProps } from '../../shared/types'
import {
  skeletonProperty,
  spacingProperties,
  elementProperty,
} from './StatDocsUtils'

export const InfoProperties: PropertiesTableProps = {
  children: {
    doc: 'Additional descriptive information.',
    type: ['React.ReactNode'],
    status: 'optional',
  },
  variant: {
    doc: 'Info color style variant.',
    type: ['"plain"', '"subtle"', '"prominent"'],
    defaultValue: '"subtle"',
    status: 'optional',
  },
  skeleton: skeletonProperty,
  element: elementProperty,
  '[Space](/web/layout-and-typography/layout/space/properties)':
    spacingProperties,
}
