import type { PropertiesTableProps } from '../../shared/types'
import { SharedValueProperties } from './StatDocsUtils'

export const PercentProperties: PropertiesTableProps = {
  children: {
    doc: 'The value to format, as an alternative to `value`. Only used when `value` is not set.',
    type: ['string', 'number'],
    status: 'optional',
  },
  ...SharedValueProperties,
  compact: {
    ...SharedValueProperties.compact,
    doc: 'Has no effect. `Stat.Percent` does not shorten the value.',
  },
}
