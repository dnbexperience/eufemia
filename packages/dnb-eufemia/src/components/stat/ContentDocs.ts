import type { PropertiesTableProps } from '../../shared/types'
import { skeletonProperty, spacingProperties } from './StatDocsUtils'

export const ContentProperties: PropertiesTableProps = {
  children: {
    doc: 'Content value area. Typically contains `Stat.Number`, `Stat.Currency`, `Stat.Percent`, `Stat.Text`, `Stat.Trend`, or `Stat.Info`.',
    type: ['React.ReactNode'],
    status: 'optional',
  },
  direction: {
    doc: 'Layout direction for the content items.',
    type: ['"horizontal"', '"vertical"'],
    defaultValue: '"horizontal"',
    status: 'optional',
  },
  element: {
    doc: 'Define the HTML element of the component. Defaults to `dd` inside `Stat.Root`, and to `span` otherwise.',
    type: ['string', 'React.ElementType'],
    status: 'optional',
  },
  skeleton: skeletonProperty,
  '[Space](/web/layout-and-typography/layout/space/properties)':
    spacingProperties,
}
