import type { PropertiesTableProps } from '../../../shared/types'

export const FieldBlockSharedProperties: PropertiesTableProps = {
  label: {
    doc: 'Label text displayed above the field. Most fields already have a default label, so check the field translations for an existing label entry. Only set `label` when you need to override the default.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  labelDescription: {
    doc: 'Supporting text displayed below the label by default. Set `labelDescriptionInline` to `true` to display it on the same line as the label.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  labelDescriptionInline: {
    doc: 'If `true`, the `labelDescription` will be displayed on the same line as the label.',
    type: 'boolean',
    status: 'optional',
  },
  labelSrOnly: {
    doc: 'Use `true` to make the label only readable by screen readers.',
    type: 'boolean',
    status: 'optional',
  },
  labelSize: {
    doc: 'Define the font-size of the label based on the [font-size](/web/layout-and-typography/typography/font-size/) table.',
    type: ['"medium"', '"large"'],
    status: 'optional',
  },
  help: {
    doc: 'Provide help content for the field using `title` and `content` as a string or `React.ReactNode`. Additionally, you can set `open` to `true` to display the inline help, set `openOnFind` to `true` to open matching inline help from browser find-in-page, set the `breakout` property to `false` to disable the breakout of the inline help content, set `outset` to `false` to display the help text inline (inset) instead of the default outset behavior, or use `renderAs` set to `dialog` to render the content in a [Dialog](/web/components/dialog/) (recommended for larger amounts of content).',
    type: 'object',
    status: 'optional',
  },
  hideHelpButton: {
    doc: 'Set `true` when you render the inline help button outside the label (e.g. inside a checkbox suffix) so FieldBlock skips drawing the default label help button.',
    type: 'boolean',
    status: 'optional',
  },
  statusPosition: {
    doc: 'Controls where status messages (`error`, `warning`, `information`) are visually shown. Use `below` (default) or `above`.',
    type: ['"below"', '"above"'],
    status: 'optional',
  },
  layout: {
    doc: 'Layout for the label and input. Can be `horizontal` or `vertical`.',
    type: ['"horizontal"', '"vertical"'],
    status: 'optional',
  },
  layoutOptions: {
    doc: 'Use this to set additional options for the `horizontal` layout, e.g. `{ width: "medium" }`. You can also use a custom width `{number}rem`. Instead of a width, you can use a min/max width, e.g. `{ minWidth: "6rem", maxWidth: "12rem" }`.',
    type: 'object',
    status: 'optional',
  },
  width: {
    doc: 'Will set the width for the whole block. Use `small`, `medium`, `large` for predefined standard widths. You can also set a custom width `{number}rem` or use `stretch` or `false`.',
    type: ['string', 'false'],
    status: 'optional',
  },
  contentWidth: {
    doc: 'Will set the width for its contents. Use `small`, `medium`, `large` for predefined standard widths. You can also set a custom width `{number}rem` or use `stretch` or `false`.',
    type: ['string', 'false'],
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}

/** For internal use only */
export const FieldBlockProperties: PropertiesTableProps = {
  ...FieldBlockSharedProperties,
  labelSize: {
    doc: 'Define one of the following [heading sizes](/web/layout-and-typography/elements/heading/): `medium` or `large`.',
    type: ['"medium"', '"large"'],
    status: 'optional',
  },
  labelSuffix: {
    doc: 'Will append additional text to the label, like "(optional)" or "(recommended)", displayed in a secondary text color.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  labelHeight: {
    doc: 'Defines the height of a component (size property), so the label can be aligned correctly. Can be `default`, `small`, `medium`, `large`.',
    type: ['"default"', '"small"', '"medium"', '"large"'],
    status: 'optional',
  },
  info: {
    doc: 'Info message shown below the content by default. Use `statusPosition="above"` to show status messages above the content.',
    type: ['React.ReactNode', 'Array<React.ReactNode>'],
    status: 'optional',
  },
  warning: {
    doc: 'Warning message shown below the content by default. Use `statusPosition="above"` to show status messages above the content.',
    type: ['React.ReactNode', 'Array<React.ReactNode>'],
    status: 'optional',
  },
  error: {
    doc: 'Error message shown below the content by default. Use `statusPosition="above"` to show status messages above the content.',
    type: [
      'string',
      'React.Element',
      'Error',
      'FormError',
      'Array<string | React.Element | Error | FormError>',
    ],
    status: 'optional',
  },
  forId: {
    doc: 'The `id` of the form element the label belongs to. It is used as the `for` attribute of the label.',
    type: 'string',
    status: 'optional',
  },
  asFieldset: {
    doc: 'Use `true` when you have several form elements. This way a `fieldset` with a `legend` is used.',
    type: 'boolean',
    status: 'optional',
  },
  fieldsetRole: {
    doc: 'The `role` of the fieldset element, when a fieldset is used.',
    type: 'string',
    status: 'optional',
  },
  align: {
    doc: '`center` or `bottom` for aligning the contents vertically. Defaults to `bottom`.',
    type: ['"center"', '"bottom"'],
    status: 'optional',
  },
  children: {
    doc: 'The field or fields to render inside the block, next to the label and the status messages.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  contentClassName: {
    doc: 'Class name for the element that wraps the content (`children`).',
    type: 'string',
    status: 'optional',
  },
  fieldState: {
    doc: 'Shows the inline [SubmitIndicator](/web/forms/Form/SubmitIndicator/) with the given state, such as `pending` during async validation.',
    type: ['"pending"', '"complete"', '"success"', '"error"', '"abort"'],
    status: 'optional',
  },
  disableStatusSummary: {
    doc: 'Use `true` to disable the error summary.',
    type: 'boolean',
    status: 'optional',
  },
  composition: {
    doc: 'Use `true` for when you have more than one field wrapped.',
    type: 'true',
    status: 'optional',
  },
  disabled: {
    doc: 'Set `true` to make the inner [FormLabel](/web/components/form-label/) behave as disabled.',
    type: 'boolean',
    status: 'optional',
  },
}
