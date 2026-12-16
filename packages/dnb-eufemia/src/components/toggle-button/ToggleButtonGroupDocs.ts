import type { PropertiesTableProps } from '../../shared/types'
import { SpaceGlobalProperties } from '../space/SpaceDocs'

export const ToggleButtonGroupProperties: PropertiesTableProps = {
  value: {
    doc: 'Defines the pre-selected ToggleButton button. The value has to match the one provided in the ToggleButton button. Use a string value.',
    type: 'string',
    status: 'optional',
  },
  values: {
    doc: 'Defines the pre-selected ToggleButton buttons in `multiselect` mode. The values have to match the one provided in the ToggleButton buttons. Use array, either as JS or JSON string.',
    type: 'array',
    status: 'optional',
  },
  multiselect: {
    doc: 'Defines if the ToggleButtons should act as a multi-selectable list of toggle buttons. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  disabled: {
    doc: 'If set to `true`, all ToggleButton buttons in the group will be disabled. A ToggleButton can override it with its own `disabled` property.',
    type: 'boolean',
    status: 'optional',
  },
  readOnly: {
    doc: 'Is not passed on to the ToggleButton buttons. Set `readOnly` on each ToggleButton to keep its checked state from changing.',
    type: 'boolean',
    status: 'optional',
  },
  layoutDirection: {
    doc: 'Define the layout direction of the ToggleButton buttons. Can be either `column` or `row`. Defaults to `row`.',
    type: ['"column"', '"row"'],
    status: 'optional',
  },
  id: {
    doc: 'The `id` of the element that wraps the ToggleButton buttons. Also used to connect the label, status and suffix to the group. If not given, a random ID is created.',
    type: 'string',
    status: 'optional',
  },
  name: {
    doc: 'The name of the group. It is not set as a `name` attribute on the buttons. Defaults to a random name.',
    type: 'string',
    status: 'optional',
  },
  title: {
    doc: 'The `title` of group, describing it a bit further for accessibility reasons.',
    type: 'string',
    status: 'optional',
  },
  status: {
    doc: 'Uses the `form-status` component to show failure messages.',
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
  vertical: {
    doc: 'Will force both `direction` and `labelDirection` to be `vertical` if set to `true`.',
    type: 'boolean',
    status: 'optional',
  },
  variant: {
    doc: 'Use `checkbox` or `radio` to show a checkbox or radio button in front of the text of every button. With `radio`, the group gets the `radiogroup` role. Defaults to `default`.',
    type: ['"default"', '"checkbox"', '"radio"'],
    status: 'optional',
  },
  leftComponent: {
    doc: 'Custom content shown in front of the text of every button, when `variant` is `default`.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  size: {
    doc: 'The size of the buttons. There is `default`, `small`, `medium` and `large`.',
    type: ['"default"', '"small"', '"medium"', '"large"'],
    status: 'optional',
  },
  suffix: {
    doc: 'Text describing the content of the ToggleButtonGroup more than the label. You can also send in a React component, so it gets wrapped inside the ToggleButtonGroup component.',
    type: 'string',
    status: 'optional',
  },
  children: {
    doc: 'The ToggleButton buttons of the group.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  skeleton: {
    doc: 'If set to `true`, an overlaying skeleton with animation will be shown on the label and all buttons. Set it to `false` to show them as normal, also when a surrounding `Provider` or `Skeleton` turns on the skeleton.',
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

export const ToggleButtonGroupEvents: PropertiesTableProps = {
  onChange: {
    doc: 'Will be called once a ToggleButton button changes the state. Returns an object `{ value, values, event }`. <br /><br /> **NB**: `values` is only available if `multiselect` is used / true.',
    type: 'function',
    status: 'optional',
  },
}
