import type { PropertiesTableProps } from '../../shared/types'
import { NumberFormatNumberProperties } from '../number-format/NumberFormatDocs'
import {
  skeletonProperty,
  spacingProperties,
  elementProperty,
} from './StatDocsUtils'

export const RatingProperties: PropertiesTableProps = {
  value: {
    doc: 'Rating value used to colorize stars.',
    type: ['number'],
    defaultValue: '0',
    status: 'optional',
  },
  max: {
    doc: 'Total number of items to render. Defaults to `5` for `stars` and `7` for `progressive`. Values above `20` are clamped and a warning is emitted.',
    type: ['number'],
    defaultValue: '5 (stars), 7 (progressive)',
    status: 'optional',
  },
  variant: {
    doc: 'Visual variant.',
    type: ['"stars"', '"progressive"'],
    defaultValue: '"stars"',
    status: 'optional',
  },
  srLabel: NumberFormatNumberProperties.srLabel,
  skeleton: skeletonProperty,
  element: elementProperty,
  '[Space](/web/layout-and-typography/layout/space/properties)':
    spacingProperties,
}
