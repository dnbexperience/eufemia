import type { PropertiesTableProps } from '../../../../shared/types'
import { FieldProperties, getFieldEventsWithTypes } from '../FieldDocs'
import { StringProperties } from '../String/StringDocs'

export const PhoneNumberProperties: PropertiesTableProps = {
  listDriver: {
    doc: 'Opt in to a custom list renderer for the country-code selector. Use `createDrawerListVirtualization` from `@dnb/eufemia/fragments/drawer-list/Virtualization` for large data sets. Install the optional `@tanstack/react-virtual` peer dependency when using this driver.',
    type: 'DrawerListDriver',
    status: 'optional',
  },
  countries: {
    doc: 'List only a certain set of countries: `Scandinavia`, `Nordic`, `Europe` or `Prioritized` (all countries [sorted by priority](/web/forms/feature-fields/SelectCountry/#filter-or-prioritize-country-listing)). Defaults to `Prioritized`.',
    type: ['"Scandinavia"', '"Nordic"', '"Europe"', '"Prioritized"'],
    status: 'optional',
  },
  filterCountries: {
    doc: 'Use this property to filter out certain countries. The function receives the country object and should return a boolean. Returning `false` will omit the country.',
    type: 'function',
    status: 'optional',
  },
  pattern: {
    doc: 'Validation based on regex pattern for the combined E.164 value e.g. `pattern="^\\+47[49]\\d{7}$"`.',
    type: 'string',
    status: 'optional',
  },
  onBlurValidator: {
    doc: 'Custom validator function that runs when the user leaves the field. Defaults to a validator that shows an error when a Norwegian (+47) number has more than 8 digits (skipped when `numberMask` is set). Use `false` to disable it. Ignored when `pattern` or `schema` is given. See the general `onBlurValidator` property for the supported return values.',
    type: ['function', 'false'],
    status: 'optional',
  },
  omitCountryCodeField: {
    doc: 'If `true` is given, then everything related to country code is removed.',
    type: 'boolean',
    status: 'optional',
  },
  countryCodeFieldClassName: {
    doc: 'Class name for the country code component.',
    type: 'string',
    status: 'optional',
  },
  numberFieldClassName: {
    doc: 'Class name for the number component.',
    type: 'string',
    status: 'optional',
  },
  countryCodePlaceholder: {
    doc: 'Placeholder for the country code field.',
    type: 'string',
    status: 'optional',
  },
  countryCodeLabel: {
    doc: 'Label to show above / before the country code field. Use `false` to only show the default label to screen readers.',
    type: ['React.ReactNode', 'false'],
    status: 'optional',
  },
  numberLabel: {
    doc: 'Label to show above / before the number field. Defaults to the translated label from `PhoneNumber.numberLabel`. Use `false` to only show the default label to screen readers.',
    type: ['React.ReactNode', 'false'],
    status: 'optional',
  },
  numberMask: {
    doc: 'See property `mask` of the [InputMasked](/web/components/input-masked/properties) component.',
    type: 'Various',
    status: 'optional',
  },
  width: {
    doc: 'Use `stretch` to fill the available width, or `large` to make the number field wider when `omitCountryCodeField` is set.',
    type: ['"large"', '"stretch"'],
    status: 'optional',
  },
  label: {
    ...FieldProperties.label,
    doc: 'Label to show on the FieldBlock (wrapper around the phone number fields). Use `numberLabel` to customize the label for the number input field.',
  },
  labelDescription: {
    ...FieldProperties.labelDescription,
    doc: 'Description text shown below the label on the FieldBlock (wrapper around the phone number fields).',
  },
  labelSrOnly: FieldProperties.labelSrOnly,
  size: StringProperties.size,
  inputRef: {
    doc: 'By providing a `React.Ref` we can get the internally used phone number input element (DOM).',
    type: 'React.RefObject',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}

export const PhoneNumberSpecificEvents: PropertiesTableProps = {
  onChange: {
    doc: 'Callback on phone number and country code change. The combined value is only set when there is a phone number.',
    type: '(value?: string, additionalArgs?: { countryCode?: string, phoneNumber?: string, iso?: string }) => void',
    status: 'optional',
  },
  onCountryCodeChange: {
    doc: 'Callback on country code change.',
    type: '(value?: string) => void',
    status: 'optional',
  },
  onNumberChange: {
    doc: 'Callback on phone number change.',
    type: '(value?: string) => void',
    status: 'optional',
  },
}

export const PhoneNumberGeneralEvents = getFieldEventsWithTypes(
  { type: 'string', optional: true },
  { type: 'object' }
)
