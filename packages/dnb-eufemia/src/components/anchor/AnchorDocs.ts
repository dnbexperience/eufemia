import type { PropertiesTableProps } from '../../shared/types'

export const AnchorProperties: PropertiesTableProps = {
  element: {
    doc: 'Define what HTML or React element should be used (e.g. `element={Link}`). Defaults to semantic `a` element.',
    type: 'React.Element',
    status: 'optional',
  },
  href: {
    doc: 'Relative or absolute url. Values using a script-executing protocol (`javascript:` or `vbscript:`) are removed for security reasons.',
    type: 'string',
    status: 'optional',
  },
  to: {
    doc: 'Use this property only if you are using a router Link component as the `element` that uses the `to` property to declare the navigation url. Values using a script-executing protocol (`javascript:` or `vbscript:`) are removed for security reasons.',
    type: 'string',
    status: 'optional',
  },
  target: {
    doc: 'Defines the opening method. Use `_blank` to open a new browser window/tab.',
    type: 'string',
    status: 'optional',
  },
  targetBlankTitle: {
    doc: 'The title shown as a tooltip when target is set to `_blank`.',
    type: 'string',
    status: 'optional',
  },
  tooltip: {
    doc: 'Provide a string or a React Element to be shown as the tooltip content.',
    type: 'string',
    status: 'optional',
  },
  icon: {
    doc: '[Primary Icons](/collections/icons) can be set as a string (e.g. `icon="chevron_right"`), other icons should be set as React elements.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  iconPosition: {
    doc: '`left` (default) or `right`. Places icon to the left or to the right of the text.',
    type: ['"left"', '"right"'],
    status: 'optional',
  },
  noAnimation: {
    doc: 'Removes animations if set to `true`. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  noHover: {
    doc: 'Removes hover effects if set to `true`. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  noStyle: {
    doc: 'Removes styling if set to `true`. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  noUnderline: {
    doc: 'Removes underline if set to `true`. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  noIcon: {
    doc: 'Removes icons if set to `true`. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  noLaunchIcon: {
    doc: 'Removes launch icon if set to `true`. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  inheritFont: {
    doc: 'Set to `true` to inherit the font family from the parent element instead of using the action font. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  disabled: {
    doc: 'Disables the Anchor (no navigation, no hover). A custom `element`, such as a router `Link`, keeps its `href` or `to`, so the browser menu can still open it in a new tab. Keep a short reason nearby (e.g. using the `tooltip` property).',
    type: 'boolean',
    status: 'optional',
  },
  skeleton: {
    doc: 'If set to `true`, an overlaying skeleton with animation will be shown.',
    type: 'boolean',
    status: 'optional',
  },
  ref: {
    doc: 'Ref forwarded to the rendered anchor element.',
    type: 'React.Ref<HTMLAnchorElement>',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `left` or `right` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}
