import type { PropertiesTableProps } from '../../shared/types'
import { ButtonProperties } from '../button/ButtonDocs'
import { SpaceGlobalProperties } from '../space/SpaceDocs'

export const ToggleButtonProperties: PropertiesTableProps = {
  value: {
    doc: 'Defines the `value`. Use it to get the value during the `onChange` event listener callback in the **ToggleButtonGroup**.',
    type: ['string', 'number', 'object', 'Array'],
    status: 'optional',
  },
  text: {
    doc: 'The text shown in the ToggleButton.',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  children: {
    doc: 'The text shown in the ToggleButton when `text` is not set.',
    type: 'string',
    status: 'optional',
  },
  checked: {
    doc: 'Determine whether the ToggleButton is checked or not. The default will be `false`.',
    type: 'boolean',
    status: 'optional',
  },
  disabled: {
    doc: 'If set to `true`, the ToggleButton and its label will be disabled. Inherited from the ToggleButtonGroup if not set.',
    type: 'boolean',
    status: 'optional',
  },
  readOnly: {
    doc: 'If set to `true`, clicking the ToggleButton does not change its checked state. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  variant: {
    doc: 'Use `checkbox` or `radio` to show a checkbox or radio button in front of the text. Defaults to `default`.',
    type: ['"default"', '"checkbox"', '"radio"'],
    status: 'optional',
  },
  leftComponent: {
    doc: 'Custom content shown in front of the text, when `variant` is `default`.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  id: {
    doc: 'The `id` of the button element. Also used to connect the label, status and suffix to the button. If not given, a random ID is created.',
    type: 'string',
    status: 'optional',
  },
  title: {
    doc: 'The `title` of the input - describing it a bit further for accessibility reasons.',
    type: 'string',
    status: 'optional',
  },
  label: {
    doc: 'Use either the `label` property or provide a custom one.',
    type: 'string',
    status: 'optional',
  },
  labelDirection: {
    doc: 'To define the `label` layout direction on how the next element should be placed on. Can be either `vertical` or `horizontal`. Defaults to `vertical`.',
    type: ['"vertical"', '"horizontal"'],
    status: 'optional',
  },
  labelSrOnly: {
    doc: 'Use `true` to make the label only readable by screen readers.',
    type: 'boolean',
    status: 'optional',
  },
  icon: {
    doc: 'Icon to be included in the toggle button.',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  iconPosition: {
    doc: 'Position of the icon inside the toggle button. Set to `left` or `right`. Defaults to `right` if not set.',
    type: ['"left"', '"right"'],
    status: 'optional',
  },
  iconSize: {
    doc: 'Define icon width and height. Defaults to `16px`.',
    type: 'string',
    status: 'optional',
  },
  tooltip: ButtonProperties.tooltip,
  size: {
    doc: 'The size of the button. There is `default`, `small`, `medium` and `large`.',
    type: ['"default"', '"small"', '"medium"', '"large"'],
    status: 'optional',
  },
  status: {
    doc: 'Text with a status message. The style defaults to an error message. You can use `true` to only get the status color, without a message. A color change alone is not enough, so then show the message yourself, for example in a [FormStatus](/web/components/form-status/) or a [GlobalStatus](/web/components/global-status/).',
    type: ['"error"', '"information"', 'boolean'],
    status: 'optional',
  },
  statusState: {
    doc: 'Defines the state of the status. Can be `error`, `warning`, `information`, `success` or `marketing`. Defaults to `error`.',
    type: [
      '"error"',
      '"warning"',
      '"information"',
      '"success"',
      '"marketing"',
    ],
    status: 'optional',
  },
  statusProps: {
    doc: 'Use an object to define additional FormStatus properties.',
    type: 'object',
    status: 'optional',
  },
  globalStatus: {
    doc: 'The [configuration](/web/components/global-status/properties/#configuration-object) used for the target [GlobalStatus](/web/components/global-status).',
    type: 'object',
    status: 'optional',
  },
  suffix: {
    doc: 'Text describing the content of the ToggleButton more than the label. You can also send in a React component, so it gets wrapped inside the ToggleButton component.',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  skeleton: {
    doc: 'If set to `true`, an overlaying skeleton with animation will be shown.',
    type: 'boolean',
    status: 'optional',
  },
  top: SpaceGlobalProperties.top,
  right: SpaceGlobalProperties.right,
  bottom: SpaceGlobalProperties.bottom,
  left: SpaceGlobalProperties.left,
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}

export const ToggleButtonEvents: PropertiesTableProps = {
  onChange: {
    doc: 'Will be called on state changes made by the user. Returns a boolean and string `{ checked, value, event }`.',
    type: 'function',
    status: 'optional',
  },
  onKeyDown: {
    doc: 'Will be called when a key is pressed while the toggle button has focus. Call `event.preventDefault()` to keep the toggle button from toggling on Enter or Space.',
    type: '(event: React.KeyboardEvent<HTMLButtonElement>) => void',
    status: 'optional',
  },
  onKeyUp: {
    doc: 'Will be called when a key is released while the toggle button has focus.',
    type: '(event: React.KeyboardEvent<HTMLButtonElement>) => void',
    status: 'optional',
  },
}
