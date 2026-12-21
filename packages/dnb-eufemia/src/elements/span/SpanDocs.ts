import type { PropertiesTableProps } from '../../shared/types'
import { TypographyProperties } from '../typography/TypographyDocs'

export const SpanProperties: PropertiesTableProps = {
  ...TypographyProperties,
  ref: {
    doc: 'Ref forwarded to the `span` element.',
    type: 'React.Ref',
    status: 'optional',
  },
}
