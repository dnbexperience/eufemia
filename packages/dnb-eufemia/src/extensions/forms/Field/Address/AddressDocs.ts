import type { PropertiesTableProps } from '../../../../shared/types'
import { StringProperties } from '../String/StringDocs'

export const AddressProperties: PropertiesTableProps = {
  element: {
    doc: 'Define the type of element. Defaults to `Field.String`.',
    type: 'React.ElementType',
    status: 'optional',
  },
  autocompleteProps: {
    doc: 'Properties forwarded to the given `element`, for use with an element that renders an [Autocomplete](/web/components/autocomplete/), such as the address suggestions from the [Bring connector](/web/forms/Connectors/Bring/). Not used by the default `Field.String`.',
    type: 'object',
    status: 'optional',
  },
  ...StringProperties,
}
