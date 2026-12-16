import type { PropertiesTableProps } from '../../shared/types'

export const AccordionProperties: PropertiesTableProps = {
  id: {
    doc: 'A unique `id` that will be used on the button element. If you use `rememberState`, an id is required.',
    type: 'string',
    status: 'optional',
  },
  title: {
    doc: 'A title as a string or React element. It will be used as the button text.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  description: {
    doc: 'A description that appears below the title inside the accordion header.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  expanded: {
    doc: 'Use `true` or `false` to control the expanded/collapsed state of the accordion.',
    type: 'boolean',
    status: 'optional',
  },
  expandedSsr: {
    doc: 'If set to `true` the accordion will be expanded during SSR, which can be useful for SEO. It collapses right after hydration.',
    type: 'boolean',
    status: 'optional',
  },
  rememberState: {
    doc: 'If set to `true`, it will remember a changed state initiated by the user. It requires a unique `id`. It will store the state in the local storage.',
    type: 'boolean',
    status: 'optional',
  },
  flushRememberedState: {
    doc: 'If set to `true`, the saved (remembered) state will be removed and the initial component state will be used and set.',
    type: 'boolean',
    status: 'optional',
  },
  noAnimation: {
    doc: 'If set to `true`, the open and close animation will be omitted.',
    type: 'boolean',
    status: 'optional',
  },
  variant: {
    doc: 'Defines the used styling. `outlined`, `filled`, `plain` (no styling), `default`, or `tertiary` (renders a tertiary button). Defaults to `outlined`.',
    type: ['"default"', '"outlined"', '"filled"', '"plain"', '"tertiary"'],
    status: 'optional',
  },
  icon: {
    doc: 'Will replace the `chevron` icon. The icon will still rotate (by CSS). You can use an object to use two different icons, one for the closed state and one for the expanded state `{ closed, expanded }`.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  iconPosition: {
    doc: 'Will set the placement of the icon. Defaults to `left`, or `right` when `leftComponent` is set.',
    type: ['"left"', '"right"'],
    status: 'optional',
  },
  iconSize: {
    doc: 'Define a different icon size. Defaults to `medium` (1.5rem).',
    type: 'string',
    status: 'optional',
  },
  leftComponent: {
    doc: 'Will add a React element on the left side of the `title`, inside `AccordionHeaderContainer`. The icon then moves to the right, unless `iconPosition` is set.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  keepInDOM: {
    doc: 'If set to `true` the content will be present, even when the accordion is not expanded. Closed content stays hidden from assistive technology. Can be useful for SEO.',
    type: 'boolean',
    status: 'optional',
  },
  openOnFind: {
    doc: 'If set to `true` the collapsed content stays in the DOM and remains findable by the browser\'s find-in-page feature, using `hidden="until-found"`. When matching content is found, the accordion expands. Defaults to the value of `keepInDOM`.',
    type: 'boolean',
    status: 'optional',
  },
  preventRerender: {
    doc: "If set to `true` the accordion component will not re-render its content – can be useful for components you don't have control of storing the temporary state during an interaction.",
    type: 'boolean',
    status: 'optional',
  },
  preventRerenderConditional: {
    doc: 'Use this property together with `preventRerender` – and if it is set to `true`, the accordion component will re-render if the children are a new React element and do not match the previous one anymore.',
    type: 'boolean',
    status: 'optional',
  },
  singleContainer: {
    doc: 'If set to `true`, a group of accordions will be wrapped into a sidebar-looking menu for medium and larger screens.',
    type: 'boolean',
    status: 'optional',
  },
  element: {
    doc: 'Gives you the option to replace the used `button` element. Provide a React element, including a string (HTML element). Defaults to a `div` with all the needed accessibility features included.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  heading: {
    doc: 'If set to `true`, level 2 (h2) will be used. You can provide your own HTML heading (`h3`), or provide a `headingLevel` property.',
    type: ['boolean', 'React.ReactNode'],
    status: 'optional',
  },
  headingLevel: {
    doc: 'If `heading` is set to `true`, you can provide a numeric value to define a different heading level. Defaults to `2`.',
    type: ['"1"', '"2"', '"3"', '"4"', '"5"', '"6"'],
    status: 'optional',
  },
  disabled: {
    doc: 'If set to `true`, the accordion button will be disabled (dimmed).',
    type: 'boolean',
    status: 'optional',
  },
  skeleton: {
    doc: 'If set to `true`, an overlaying skeleton with animation will be shown. Set it to `false` to show the accordion as normal, also when a surrounding `Provider` or `Skeleton` turns on the skeleton.',
    type: 'boolean',
    status: 'optional',
  },
  contentRef: {
    doc: 'Send along a custom `React.Ref` for `.dnb-accordion__content`.',
    type: 'React.RefObject',
    status: 'optional',
  },
  children: {
    doc: 'The accordion content. It is wrapped in `Accordion.Content` unless it already contains one, and a default `Accordion.Header` is rendered unless it contains one.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  space: {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}

export const AccordionContentProperties: PropertiesTableProps = {
  connectedTo: {
    doc: 'Connects this standalone `Accordion.Content` with an `Accordion` component or a tertiary `Accordion` button using the same identifier.',
    type: 'string',
    status: 'optional',
  },
  id: {
    doc: 'Deprecated. Use `connectedTo` instead.',
    type: 'string',
    status: 'deprecated',
  },
  title: {
    doc: 'Provides a label for the content region in standalone tertiary mode. It is applied to both `aria-label` and `title`.',
    type: 'string',
    status: 'optional',
  },
  noAnimation: {
    doc: 'If set to `true`, the open and close animation will be omitted in standalone tertiary mode.',
    type: 'boolean',
    status: 'optional',
  },
  keepInDOM: {
    doc: 'If set to `true` the content will be present, even when the accordion is not expanded. In standalone tertiary mode, the content region stays mounted to preserve `aria-controls`.',
    type: 'boolean',
    status: 'optional',
  },
  openOnFind: {
    doc: "If set to `true`, collapsed standalone tertiary content remains findable by the browser's find-in-page feature.",
    type: 'boolean',
    status: 'optional',
  },
  children: {
    doc: 'Content displayed inside the accordion body.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  instance: {
    doc: 'A ref object that receives `{ setContainerHeight }`. Call `setContainerHeight()` to recalculate the height of the surrounding container in `singleContainer` mode, for example after the content changes.',
    type: 'React.RefObject',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}

export const AccordionProviderGroupProperties: PropertiesTableProps = {
  group: {
    doc: "Define a unique id, it will be used to 'group' several accordions into one.",
    type: 'string',
    status: 'optional',
  },
  allowCloseAll: {
    doc: 'If set to `true`, the group of accordions will allow all to close.',
    type: 'boolean',
    status: 'optional',
  },
  expandBehavior: {
    doc: 'Determines how many accordions can be expanded at once. Defaults to `single`.',
    type: ['"single"', '"multiple"'],
    status: 'optional',
  },
  expandedId: {
    doc: 'Define an `id` of a nested accordion that will get expanded.',
    type: 'string',
    status: 'optional',
  },
  collapseAllHandleRef: {
    doc: 'Ref handle to collapse all expanded accordions. Send in a ref and use `.current()` to collapse all accordions. Defaults to `undefined`.',
    type: 'React.RefObject<(() => void) | null | undefined>',
    status: 'optional',
  },
  children: {
    doc: 'The accordions to group.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  space: {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}

export const AccordionEvents: PropertiesTableProps = {
  onChange: {
    doc: "Will be called by user click interaction, or when expanded by a browser's find-in-page when `openOnFind` is set. Returns an object with a boolean state `expanded` inside `{ expanded, event }`.",
    type: 'function',
    status: 'optional',
  },
}
