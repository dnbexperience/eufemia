import {
  DatePickerProperties,
  DatePickerEvents,
} from '../../../../components/date-picker/DatePickerDocs'
import type { PropertiesTableProps } from '../../../../shared/types'
import { datePickerPropKeys } from './datePickerPropKeys'

// Build the subset of DatePickerProperties that Field.Date forwards,
// using datePickerPropKeys as the source of truth.
// Event props (on*) are documented in DateEvents, not here.
const datePickerProperties = datePickerPropKeys.reduce((acc, key) => {
  if (DatePickerProperties[key]) {
    acc[key] = DatePickerProperties[key]
  }

  return acc
}, {} as PropertiesTableProps)

// `range`, `showInput`, `showCancelButton` and `showResetButton` inherit from `DatePickerProperties`
// Since they require `Field.Date` specific documentation, due to them having different default values
export const DateProperties: PropertiesTableProps = {
  range: {
    ...DatePickerProperties.range,
    doc:
      'Defines if the Date field should support a value of two dates (starting and ending date). ' +
      'The `value` needs to be a string containing two dates, separated by a pipe character (`|`) (`2024-09-01|2024-09-30`) when this is set to `true`. ' +
      'A range with only one date is stored as `2024-09-01|` or `|2024-09-30`, and an empty range as `undefined`. ' +
      'Defaults to `false`.',
  },
  rangeSingleCalendar: {
    ...DatePickerProperties.rangeSingleCalendar,
  },
  showInput: {
    ...DatePickerProperties.showInput,
    doc: 'If the input fields with the mask should be visible. Defaults to `true`.',
  },
  showCancelButton: {
    ...DatePickerProperties.showCancelButton,
    doc: 'If set to `true`, a cancel button will be shown. You can change the default text by using `cancelButtonText="Avbryt"`. Defaults to `true`. If the `range` property is `true`, then the cancel button is shown.',
  },
  showResetButton: {
    ...DatePickerProperties.showResetButton,
    doc: 'If set to `true`, a reset button will be shown. You can change the default text by using `resetButtonText="Tilbakestill"`. When clicked, the field resets to the initial `value` or `defaultValue`. If no initial value was provided, the field is cleared. Defaults to `true`.',
  },
  ...datePickerProperties,
  size: {
    ...DatePickerProperties.size,
    doc: `${DatePickerProperties.size.doc} Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).`,
  },
  pattern: {
    doc: 'Validation based on regex pattern. It is tested against the date value, such as `2024-09-01` (or `2024-09-01|2024-09-30` when `range` is `true`). Ignored when `schema` is given.',
    type: 'string',
    status: 'optional',
  },
  onBlurValidator: {
    doc: 'Custom validator function that is triggered when the user leaves a field (e.g., blurring a text input or closing a dropdown). The function can be either asynchronous or synchronous. The first parameter is the value, and the second parameter returns an object containing { errorMessages, connectWithPath, validators }. Defaults to validating invalid dates, and dates against `minDate` and `maxDate`, using `dateValidator`. Can be disabled using `false`.',
    type: 'function',
    status: 'optional',
  },
}
// Filter out the events that are handled by `useFieldProps`
const { onChange, onBlur, onFocus, ...datePickerEvents } = DatePickerEvents

export const DateEvents: PropertiesTableProps = {
  ...datePickerEvents,
  onType: {
    doc: 'Will be called when the user types in the input field. Receives an object containing e.g. `date`, `startDate`, `endDate`, `isValid` and `event`.',
    type: 'function',
    status: 'optional',
  },
}
