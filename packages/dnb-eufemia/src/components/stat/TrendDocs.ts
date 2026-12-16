import type { PropertiesTableProps } from '../../shared/types'
import { NumberFormatNumberProperties } from '../number-format/NumberFormatDocs'
import {
  skeletonProperty,
  spacingProperties,
  elementProperty,
} from './StatDocsUtils'

export const TrendProperties: PropertiesTableProps = {
  value: {
    doc: 'Numeric or string value used to resolve the trend sign and tone. When omitted, the value is extracted from `children`.',
    type: ['number', 'string'],
    status: 'optional',
  },
  children: {
    doc: 'Trend value content, e.g. `+12.4%` or `-2.1%`.',
    type: ['React.ReactNode'],
    status: 'optional',
  },
  tone: {
    doc: 'Tone override for state styling.',
    type: ['"positive"', '"negative"', '"neutral"'],
    status: 'optional',
  },
  srLabel: NumberFormatNumberProperties.srLabel,
  skeleton: skeletonProperty,
  element: elementProperty,
  '[Space](/web/layout-and-typography/layout/space/properties)':
    spacingProperties,
}
