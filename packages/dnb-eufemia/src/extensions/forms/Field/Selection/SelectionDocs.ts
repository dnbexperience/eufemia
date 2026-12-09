import type { PropertiesTableProps } from '../../../../shared/types'

export const SelectionProperties: PropertiesTableProps = {
  listDriver: {
    doc: 'Opt in to a custom list renderer for the Dropdown and Autocomplete variants. Use `createDrawerListVirtualization` from `@dnb/eufemia/fragments/drawer-list/Virtualization` for large data sets. Install the optional `@tanstack/react-virtual` peer dependency when using this driver.',
    type: 'DrawerListDriver',
    status: 'optional',
  },
  variant: {
    doc: 'Choice of UI feature. Defaults to `dropdown`.',
    type: [
      '"dropdown"',
      '"autocomplete"',
      '"button"',
      '"radio"',
      '"radio-button"',
    ],
    status: 'optional',
  },
  autoSelectSingleOption: {
    doc: 'Automatically selects the only enabled option when the field is empty. Options without a value or matching `emptyValue` are ignored. Uses normal field change handling, including validation and callbacks. Existing values are preserved, including when more options become available. Disabled fields and Autocomplete with `preventSelection` are not automatically selected. Enable only when the complete option list is available. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  value: {
    doc: 'Defines the `value`. When using variant `radio`, `button` or `radio-button`, value has to be a `string`.',
    type: ['number', 'string'],
    status: 'optional',
  },
  placeholder: {
    doc: 'Text shown in the Dropdown or Autocomplete when no option is selected.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  transformSelection: {
    doc: 'Transform the displayed selection for Dropdown and Autocomplete variant. Use it to display a different value than the one in the data set. The first parameter is the properties of the Option component or data item. You can return a `React.ReactNode` that will be displayed in the selection.',
    type: 'function',
    status: 'optional',
  },
  optionsLayout: {
    doc: 'Layout for the list of options. Can be `horizontal` or `vertical`.',
    type: ['"horizontal"', '"vertical"'],
    status: 'optional',
  },
  width: {
    doc: '`small`, `medium` or `large` for predefined standard widths, `stretch` to fill available width. The dropdown variant adds space for its icon to the small width. You can also set a custom width `{number}rem`.',
    type: ['string', 'false'],
    status: 'optional',
  },
  data: {
    doc: 'Data to be used for the component. The object needs to have a `value` and a `title` property. Provide the Dropdown or Autocomplete data in the format documented here: [Dropdown](/web/components/dropdown) and [Autocomplete](/web/components/autocomplete) documentation.',
    type: 'array',
    status: 'optional',
  },
  groups: {
    doc: 'An array of group titles for the list items. Only the first group can be `undefined`.',
    type: 'Array<React.ReactNode>',
    status: 'optional',
  },
  dataPath: {
    doc: 'The path to the context data (Form.Handler). The context data object needs to have a `value` and a `title` property. The generated options will be placed above given JSX based children. When `children` is a function, the generated options are instead provided as `options` to the function.',
    type: 'string',
    status: 'optional',
  },
  autocompleteProps: {
    doc: "Forward any additional properties to the [Autocomplete](/web/components/autocomplete/) component. Event handlers run together with the field's own, see [how given attributes are merged](/web/forms/about-fields/#how-given-attributes-are-merged). `onType` will additionally provide the `value` parameter with `emptyValue` support in addition to the internal `dataContext`.",
    type: 'object',
    status: 'optional',
  },
  dropdownProps: {
    doc: "Forward any additional properties to the [Dropdown](/web/components/dropdown/) component. Event handlers run together with the field's own, see [how given attributes are merged](/web/forms/about-fields/#how-given-attributes-are-merged).",
    type: 'object',
    status: 'optional',
  },
  size: {
    doc: 'The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default` / `null`. Also, if you define a number like `size="2"` then it will be forwarded as the input element attribute. Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).',
    type: ['"small"', '"default"', '"medium"', '"large"'],
    status: 'optional',
  },
  children: {
    doc: 'For providing [Field.Option](/web/forms/base-fields/Option/) components and other children. Can also be a render function that receives `{ value, options }`, where `options` are from `data` or `dataPath` and may include additional custom properties.',
    type: ['React.ReactNode', 'function'],
    status: 'optional',
  },
}
