import type { PropertiesTableProps } from '../../shared/types'
import { skeletonProperty, spacingProperties } from './StatDocsUtils'

export const LabelProperties: PropertiesTableProps = {
  children: {
    doc: 'Label content.',
    type: ['React.ReactNode'],
    status: 'optional',
  },
  srOnly: {
    doc: 'If `true`, hides the label visually while keeping it available for screen readers.',
    type: ['boolean'],
    defaultValue: 'false',
    status: 'optional',
  },
  fontWeight: {
    doc: 'Typography weight for the label.',
    type: ['"light"', '"regular"', '"medium"', '"bold"'],
    defaultValue: '"regular"',
    status: 'optional',
  },
  fontSize: {
    doc: 'Typography size for the label. Line-height is derived from the shared heading/text scale.',
    type: [
      '"x-small"',
      '"small"',
      '"basis"',
      '"medium"',
      '"large"',
      '"x-large"',
      '"xx-large"',
    ],
    defaultValue: '"basis"',
    status: 'optional',
  },
  variant: {
    doc: 'Label color style variant.',
    type: ['"plain"', '"subtle"'],
    defaultValue: '"plain"',
    status: 'optional',
  },
  element: {
    doc: 'Define the HTML element of the component. Defaults to `dt` inside `Stat.Root`, and to `span` otherwise.',
    type: ['string', 'React.ElementType'],
    status: 'optional',
  },
  skeleton: skeletonProperty,
  '[Space](/web/layout-and-typography/layout/space/properties)':
    spacingProperties,
}
