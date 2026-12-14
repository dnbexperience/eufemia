import type { PropertiesTableProps } from '../../../../shared/types'
import { ValueProperties } from '../ValueDocs'

export const ValueProviderProperties: PropertiesTableProps = {
  ...ValueProperties,
  overwriteProps: {
    doc: 'Overwrite properties of nested Value.* components. The keys are matched against the last segment of the `path` of each Value component, e.g. `{ firstName: { label: "Name" } }`.',
    type: 'object',
    status: 'optional',
  },
  children: {
    doc: 'Contents.',
    type: 'React.ReactNode',
    status: 'required',
  },
}
