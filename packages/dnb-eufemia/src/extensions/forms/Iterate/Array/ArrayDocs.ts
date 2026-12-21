import type { PropertiesTableProps } from '../../../../shared/types'
import { DataValueWritePropsProperties } from '../../hooks/DataValueWritePropsDocs'

export const ArrayProperties: PropertiesTableProps = {
  layoutEngine: {
    doc: 'Select the internal Flex layout engine. Defaults to `css`. Use `legacy` as a temporary compatibility fallback for custom integrations that depend on the previous wrapper-based layout.',
    type: ['"css"', '"legacy"'],
    defaultValue: `'css'`,
    status: 'optional',
  },
  value: {
    doc: 'The data to iterate over. Alternatively, you can use the `path` property.',
    type: 'array',
    status: 'optional',
  },
  defaultValue: {
    doc: 'The default data to iterate over. Will not take precedence over the path value given in the data context.',
    type: 'array',
    status: 'optional',
  },
  path: {
    doc: 'A path (JSON Pointer) to the array to iterate over.',
    type: 'string',
    status: 'optional',
  },
  itemPath: {
    doc: 'A path (JSON Pointer) to nested array items.',
    type: 'string',
    status: 'optional',
  },
  required: {
    doc: "If the array is required. It does not automatically inherit the `required` property in the same way that `Field.*` components do. You may provide a custom error message to give the user a more useful message than the default one: `errorMessages={{ 'Field.errorRequired': 'Custom message' }}`.",
    type: 'boolean',
    status: 'optional',
  },
  errorMessages: {
    doc: "Custom error messages for the validation states, e.g. `errorMessages={{ 'Field.errorRequired': 'Custom message' }}`.",
    type: 'object',
    status: 'optional',
  },
  minItems: {
    doc: 'The minimum amount of items required to iterate over.',
    type: 'number',
    status: 'optional',
  },
  maxItems: {
    doc: 'The maximum amount of items to iterate over before showing the error.',
    type: 'number',
    status: 'optional',
  },
  limit: {
    doc: 'Limit the number of rendered items to iterate over. Defaults to `undefined`.',
    type: 'number',
    status: 'optional',
  },
  reverse: {
    doc: 'When `true` it will reverse the order of the items.',
    type: 'boolean',
    status: 'optional',
  },
  countPath: {
    doc: 'A path (JSON Pointer) to the array length.',
    type: 'string',
    status: 'optional',
  },
  countPathTransform: {
    doc: 'Transforms each item value when the array is created from `countPath`. Receives an object with the item `value` and `index`, and the returned value is used as the item value.',
    type: 'function',
    status: 'optional',
  },
  countPathLimit: {
    doc: 'Will limit the iterate amount by given "countPathLimit" value.',
    type: 'number',
    status: 'optional',
  },
  withoutFlex: {
    doc: 'When `true` it will omit the Flex.Stack wrapper so it can be used for tables and lists.',
    type: 'boolean',
    status: 'optional',
  },
  animate: {
    doc: 'When `true` it will animate the height of the items.',
    type: 'boolean',
    status: 'optional',
  },
  placeholder: {
    doc: 'Will be shown if the value or data context value is empty.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  emptyValue: {
    doc: 'Will be used to compare the value in order to show the placeholder.',
    type: 'unknown',
    status: 'optional',
  },
  containerMode: {
    doc: 'Defines the container mode for all nested containers. Can be `view`, `edit` or `auto`. When using `auto`, it will automatically open if there is an error in the container, or if the item value is empty (`undefined`, `null`, an empty string or an empty object). When a new item is added, the item before it will change to `view` mode, if it had no validation errors. Defaults to `auto`.',
    type: ['"view"', '"edit"', '"auto"'],
    status: 'optional',
  },
  onChangeValidator: DataValueWritePropsProperties.onChangeValidator,
  schema: {
    doc: 'Custom JSON Schema or Zod schema for validating the array value. It is replaced by an internal schema when `minItems` or `maxItems` is given.',
    type: ['object', 'ZodSchema'],
    status: 'optional',
  },
  validateInitially: DataValueWritePropsProperties.validateInitially,
  validateContinuously: DataValueWritePropsProperties.validateContinuously,
  children: {
    doc: '`React.ReactNode` or a function so you can get the current value as the first function parameter, and the index as the second parameter as well as the array of internal items as the third parameter.',
    type: ['React.ReactNode', 'function'],
    status: 'required',
  },
  '[Flex.Stack](/web/layout-and-typography/layout/flex/stack/properties)':
    {
      doc: 'All Flex.Stack properties.',
      type: 'Various',
      status: 'optional',
    },
}

export const ArrayEvents: PropertiesTableProps = {
  onChange: {
    doc: 'Will be called when the array value changes, e.g. when a nested field was changed by the user or an item was added or removed, with the new array value as the first argument.',
    type: 'function',
    status: 'optional',
  },
}
