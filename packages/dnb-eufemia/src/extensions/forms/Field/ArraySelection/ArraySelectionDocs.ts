import type { PropertiesTableProps } from '../../../../shared/types'

export const ArraySelectionProperties: PropertiesTableProps = {
  variant: {
    doc: 'Choice of UI feature.',
    type: ['"checkbox"', '"button"', '"checkbox-button"'],
    defaultValue: '"checkbox"',
    status: 'optional',
  },
  optionsLayout: {
    doc: 'Layout for the list of options.',
    type: ['"horizontal"', '"vertical"'],
    defaultValue: '"vertical"',
    status: 'optional',
  },
  children: {
    doc: 'For providing `<Field.Option>` components. Can also be a render function that receives `{ value, options }`, where `options` are from `data` or `dataPath` and may include additional custom properties.',
    type: ['React.ReactNode', 'function'],
    status: 'optional',
  },
  size: {
    doc: 'The size of the options. Can be `default`, `medium` or `large`. The button variants also support `small`. Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).',
    type: ['"default"', '"small"', '"medium"', '"large"'],
    defaultValue: '"default"',
    status: 'optional',
  },
  width: {
    doc: 'Will set the width of the options. Use `small`, `medium` or `large` for predefined standard widths, `stretch` to fill available width. You can also set a custom width `{number}rem`.',
    type: ['string', 'false'],
    status: 'optional',
  },
  data: {
    doc: 'Data to be used for the component. The object needs to have a `value` and a `title` property.',
    type: 'array',
    status: 'optional',
  },
  dataPath: {
    doc: 'The path to the context data (Form.Handler). The context data object needs to have a `value` and a `title` property. The generated options will be placed above given JSX based children. When `children` is a function, the generated options are instead provided as `options` to the function.',
    type: 'string',
    status: 'optional',
  },
  errorMessages: {
    doc: 'Custom error messages for each type of error, overriding default messages. The messages can be a `React.ReactNode` or a string.',
    type: 'object',
    status: 'optional',
  },
}
