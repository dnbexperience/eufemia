import type { PropertiesTableProps } from '../../shared/types'

export const TooltipProperties: PropertiesTableProps = {
  children: {
    doc: 'Provide a string or a React Element to be shown as the tooltip content.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  tooltip: {
    doc: 'The tooltip content, as an alternative to `children`, which it takes precedence over. When it is a `Tooltip` element, its properties are used.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  id: {
    doc: 'The `id` of the tooltip content element. It is also the base for the `id` of the hidden description that the target references with `aria-describedby`. Defaults to a generated `id`.',
    type: 'string',
    status: 'optional',
  },
  open: {
    doc: 'Controls visibility. When provided as a boolean, Tooltip is controlled and ignores DOM events (hover/focus/touch). `true` keeps it visible; `false` keeps it hidden. When not provided (undefined), the Tooltip uses default hover/focus behavior.',
    type: 'boolean',
    status: 'optional',
  },
  placement: {
    doc: 'Defines the offset position to the target element the arrow appears. Can be `top`, `right`, `left` and `bottom`. Defaults to `top`.',
    type: ['"top"', '"right"', '"left"', '"bottom"'],
    status: 'optional',
  },
  align: {
    doc: 'Defines the offset alignment to the target element the arrow appears. Can be `left`, `center` and `right`. Defaults to `center`.',
    type: ['"left"', '"center"', '"right"', 'null'],
    status: 'optional',
  },
  arrow: {
    doc: 'Defines the direction where the arrow appears. Can be `center`, `top`, `right`, `bottom` and `left`. Defaults to `center`.',
    type: ['"center"', '"top"', '"right"', '"bottom"', '"left"'],
    status: 'optional',
  },
  portalRootClass: {
    doc: 'CSS class name applied to the Tooltip portal root element. Has effect only when not using `skipPortal`.',
    type: 'string',
    status: 'optional',
  },
  skipPortal: {
    doc: 'Skip rendering the tooltip in a React Portal. When `true`, the tooltip renders inline in the DOM tree instead of being portaled to document.body. Useful for cases where you need the tooltip to be part of the same DOM hierarchy for styling or event handling. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  keepInDOM: {
    doc: 'Keep the tooltip portal mounted in the DOM even when closed. When `true`, the tooltip remains in the DOM when inactive. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  omitDescribedBy: {
    doc: 'Set to `true` to omit the `aria-describedby` attribute on the target element. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  showDelay: {
    doc: 'Define the delay (in milliseconds) until the tooltip should show up after the initial hover / active state. Defaults to `300`.',
    type: 'number',
    status: 'optional',
  },
  hideDelay: {
    doc: 'Define the delay (in milliseconds) until the tooltip should disappear after initial visibility. Defaults to `500`.',
    type: 'number',
    status: 'optional',
  },
  size: {
    doc: 'Defines the spacing size of the tooltip. Can be `large` or `default`. Defaults to `default`.',
    type: ['"default"', '"large"'],
    status: 'optional',
  },
  targetElement: {
    doc: 'Provide an element directly as a `React.ReactNode` or a `React.Ref` that will be wrapped and rendered.',
    type: ['React.ReactNode', 'React.RefObject'],
    status: 'optional',
  },
  targetSelector: {
    doc: 'Specify a vanilla HTML selector by a string as the target element.',
    type: 'string',
    status: 'optional',
  },
  targetRefreshKey: {
    doc: 'Forces the tooltip to re-evaluate the target position when the provided key changes.',
    type: 'unknown',
    status: 'optional',
  },
  triggerOffset: {
    doc: 'Adjust the pixel gap between the tooltip content and its trigger. Use positive values to place the tooltip further away (e.g., to match custom spacing). Defaults to `16`.',
    type: 'number',
    status: 'optional',
  },
  noAnimation: {
    doc: 'Set to `true` if no fade-in animation should be used.',
    type: 'boolean',
    status: 'optional',
  },
  fixedPosition: {
    doc: 'If set to `true`, the Tooltip will be fixed in its scroll position by using CSS `position: fixed;`. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  contentRef: {
    doc: 'Ref forwarded to the outer `.dnb-tooltip` element.',
    type: 'React.RefObject',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}
