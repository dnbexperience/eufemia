import type { PropertiesTableProps } from '../../../../shared/types'
import { ToggleProperties } from '../Toggle/ToggleDocs'

export const IndeterminateProperties: PropertiesTableProps = {
  dependencePaths: {
    doc: 'Provide an array with the related paths of other [Field.Toggle](/web/forms/base-fields/Toggle/) or [Field.Boolean](/web/forms/base-fields/Boolean/) fields.',
    type: 'array',
    status: 'required',
  },
  propagateIndeterminateState: {
    doc: 'When `checked`, the dependent checkboxes will always be set to "checked" when in indeterminate state. When `unchecked`, the dependent checkboxes will be set to "unchecked" when in indeterminate state. When "auto", the dependent checkboxes will get the inverted state from where the (this) parent checkbox is in. Defaults to `checked`.',
    type: ['"checked"', '"unchecked"', '"auto"'],
    status: 'optional',
  },
  ...ToggleProperties,
  valueOn: {
    ...ToggleProperties.valueOn,
    doc: 'Source data value when the checkbox is checked. Defaults to `true`.',
    status: 'optional',
  },
  valueOff: {
    ...ToggleProperties.valueOff,
    doc: 'Source data value when the checkbox is unchecked. Defaults to `false`.',
    status: 'optional',
  },
  size: {
    ...ToggleProperties.size,
    doc: 'The size of the checkbox. Can be `default`, `medium` or `large`.',
    type: ['"default"', '"medium"', '"large"'],
  },
  textOn: undefined,
  textOff: undefined,
  variant: undefined,
}

export const IndeterminateEvents: PropertiesTableProps = {
  onClick: {
    doc: 'Will be called on click.',
    type: '(value: unknown, { event: ClickEvent, preventDefault: () => void }) => void',
    status: 'optional',
  },
}
