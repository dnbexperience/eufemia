import type { PropertiesTableProps } from '../../../../shared/types'
import { FieldBlockProperties } from '../../FieldBlock/FieldBlockDocs'

export const CompositionProperties: PropertiesTableProps = {
  label: FieldBlockProperties.label,
  labelDescription: FieldBlockProperties.labelDescription,
  labelDescriptionInline: FieldBlockProperties.labelDescriptionInline,
  labelSrOnly: FieldBlockProperties.labelSrOnly,
  labelSize: FieldBlockProperties.labelSize,
  width: {
    ...FieldBlockProperties.width,
    doc: 'Will set the width of the contents (the fields). Use `small`, `medium`, `large` for predefined standard widths. You can also set a custom width `{number}rem` or use `stretch`. When given, the block itself stretches and the value is used as `contentWidth`, replacing a given `contentWidth`.',
  },
  contentWidth: FieldBlockProperties.contentWidth,
  disabled: FieldBlockProperties.disabled,
  error: {
    doc: 'Error message shown below the fields.',
    type: [
      'string',
      'React.ReactElement',
      'Error',
      'FormError',
      'Array<string | React.ReactElement | Error | FormError>',
    ],
    status: 'optional',
  },
  warning: {
    doc: 'Warning message shown below the fields.',
    type: ['React.ReactNode', 'Array<React.ReactNode>'],
    status: 'optional',
  },
  info: {
    doc: 'Info message shown below the fields.',
    type: ['React.ReactNode', 'Array<React.ReactNode>'],
    status: 'optional',
  },
  help: FieldBlockProperties.help,
  align: {
    doc: '`center` or `bottom` for aligning the contents vertically. Defaults to `bottom`.',
    type: ['"center"', '"bottom"'],
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}
