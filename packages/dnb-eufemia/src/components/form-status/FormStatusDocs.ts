import type { PropertiesTableProps } from '../../shared/types'

export const FormStatusProperties: PropertiesTableProps = {
  text: {
    doc: 'The status message. Prefer plain text that explains the status and how to resolve it. React content supports inline links and grouped messages. Custom content or actions beyond the documented patterns need a use case approved by DNB UX.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  children: {
    doc: 'Alternative to `text`, with the same usage guidance. Supports inline links and the grouped messages rendered by FieldBlock. Custom content or actions beyond the documented patterns need a use case approved by DNB UX.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  role: {
    doc: 'The `role` attribute for accessibility. Defaults to `status` when `state` is `information`, otherwise `alert`.',
    type: 'string',
    status: 'optional',
  },
  state: {
    doc: 'Defines the visual appearance of the status. These are the statuses `error`, `warning`, `information`, `success` and `marketing`. The default status is `error`.',
    type: [
      '"error"',
      '"warning"',
      '"information"',
      '"success"',
      '"marketing"',
    ],
    status: 'optional',
  },
  size: {
    doc: 'Defines the appearance size. Available sizes are `default` and `large`. The default size is `default`.',
    type: ['"default"', '"large"'],
    status: 'optional',
  },
  icon: {
    doc: 'The icon shown before the status message. The default icon is selected by `state`. Keep this default unless DNB UX has approved a use case for replacing or removing it.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  iconSize: {
    doc: 'The size of the icon. Defaults to `medium`. Keep this default unless DNB UX has approved a use case for a different size.',
    type: 'string',
    status: 'optional',
  },
  variant: {
    doc: 'As of now, there is the `plain` and the `outlined` variant. Defaults to `plain`.',
    type: ['"plain"', '"outlined"'],
    status: 'optional',
  },
  stretch: {
    doc: 'If set to `true`, then the FormStatus will be 100% in available `width`. **NB:** Only use this on independent status messages.',
    type: 'boolean',
    status: 'optional',
  },
  show: {
    doc: 'Set to `false` to hide the status. The change is only animated when `noAnimation` is `false`. Defaults to `true`.',
    type: 'boolean',
    status: 'optional',
  },
  noAnimation: {
    doc: '~~Use `true` to omit the animation on content visibility. Defaults to `false`.~~ **NB:** Animation is disabled as of now.',
    type: 'boolean',
    status: 'optional',
  },
  globalStatus: {
    doc: 'The [configuration](/web/components/global-status/properties/#configuration-object) used for the target [GlobalStatus](/web/components/global-status).',
    type: 'Various',
    status: 'optional',
  },
  shellSpace: {
    doc: 'Use it to set an inner margin. It supports the same properties as [Space](/web/layout-and-typography/layout/space/properties). Useful for animation.',
    type: ['string', 'object'],
    status: 'optional',
  },
  skeleton: {
    doc: 'If set to `true`, an overlaying skeleton with animation will be shown.',
    type: 'boolean',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}
