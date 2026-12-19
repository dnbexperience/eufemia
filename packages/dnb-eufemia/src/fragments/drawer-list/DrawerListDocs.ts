import type { PropertiesTableProps } from '../../shared/types'

export const DrawerListProperties: PropertiesTableProps = {
  data: {
    doc: 'The data we want to fill the list with. [Details on the type of {DATA} can be found below](#the-data-property). The data can be provided as an array or object. Or as a function that returns the data (called when user opens the list).',
    type: ['{DATA}', '() => {DATA}'],
    status: 'optional',
  },
  children: {
    doc: 'Accepts the same values as the `data` property. Will be ignored if `data` is used. Can also be a single React element, which is rendered instead of the options when there is no data.',
    type: ['{DATA}', 'React.Element'],
    status: 'optional',
  },
  id: {
    doc: 'Used as the base for the IDs of the list elements, such as `{id}-ul`. The list is labelled by the element with the ID `{id}-label`, or else `{id}`, if it exists. If not given, a random ID is created.',
    type: 'string',
    status: 'optional',
  },
  role: {
    doc: 'The `role` of the list (`ul`) element. With `menu`, the items get the `menuitem` role instead of `option`. Defaults to `listbox`.',
    type: 'string',
    status: 'optional',
  },
  open: {
    doc: 'If set to `true`, the DrawerList opens, and `false` closes it. Use it together with `onOpen` and `onClose` to control the visibility.',
    type: 'boolean',
    status: 'optional',
  },
  groups: {
    doc: 'An array of group titles for the list items. Only the first group can be `undefined`.',
    type: 'Array<React.ReactNode>',
    status: 'optional',
  },
  value: {
    doc: 'Define a preselected `data` entry. In order of priority, `value` can be set to: object key (if `data` is an object), `selectedKey` property (if `data` is an array), array index (if no `selectedKey`) or content (if `value` is a non-integer string).',
    type: ['string', 'number'],
    status: 'optional',
  },
  defaultValue: {
    doc: 'Define a startup value or handle a re-render without handling the state during the re-render by yourself. Defaults to `null`.',
    type: 'number',
    status: 'optional',
  },
  size: {
    doc: 'Should match the size of the element the DrawerList belongs to. Adjusts the offset of the list from the element and its alignment. Can be `default`, `small`, `medium` or `large`. Defaults to `default`.',
    type: ['"default"', '"small"', '"medium"', '"large"'],
    status: 'optional',
  },
  noDivider: {
    doc: 'Removes the divider line between options. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  direction: {
    doc: 'Defines the direction of how the drawer-list shows the options list. Can be `bottom` or `top`. Defaults to `auto`.',
    type: ['"auto"', '"top"', '"bottom"'],
    status: 'optional',
  },
  preventSelection: {
    doc: 'If set to `true`, the DrawerList will then not make any permanent selection.',
    type: 'boolean',
    status: 'optional',
  },
  focusable: {
    doc: 'If set to `true`, the element is then focusable by assertive technologies.',
    type: 'boolean',
    status: 'optional',
  },
  preventClose: {
    doc: 'If set to `true`, the DrawerList will not close on any events.',
    type: 'boolean',
    status: 'optional',
  },
  keepOpen: {
    doc: 'If set to `true`, the DrawerList will close on outside clicks, but not on selection.',
    type: 'boolean',
    status: 'optional',
  },
  independentWidth: {
    doc: 'If set to `true`, the DrawerList will handle its width and position independently of the parent element.',
    type: 'boolean',
    status: 'optional',
  },
  fixedPosition: {
    doc: 'If set to `true`, the DrawerList will be fixed in its scroll position by using CSS `position: fixed;`.',
    type: 'boolean',
    status: 'optional',
  },
  enableBodyLock: {
    doc: 'If set to `true`, the HTML body will get locked from scrolling when the Dropdown is open.',
    type: 'boolean',
    status: 'optional',
  },
  skipKeysearch: {
    doc: 'If set to `true`, typing will not search the items, neither by the first character nor by several characters typed in quick succession.',
    type: 'boolean',
    status: 'optional',
  },
  ignoreEvents: {
    doc: 'If set to `true`, all keyboard and mouse events will be ignored.',
    type: 'boolean',
    status: 'optional',
  },
  alignDrawer: {
    doc: "Use 'right' to change the options alignment direction. Only makes sense to use in combination with `preventSelection` - or if an independent width is used.",
    type: 'string',
    status: 'optional',
  },
  listClass: {
    doc: 'Define an HTML class that will be set on the list, alongside `dnb-drawer-list__list`.',
    type: 'string',
    status: 'optional',
  },
  portalClass: {
    doc: 'Define an HTML class that will be set on the DOM portal alongside `dnb-drawer-list__portal__style`. Can be useful to handle e.g. a custom `z-index` in relation to a header.',
    type: 'string',
    status: 'optional',
  },
  scrollable: {
    doc: 'Defines if the options list should be scrollable. The `max-height` is calculated from the available space, up to `70vh`. When `inline`, it is `50vh`.',
    type: 'boolean',
    status: 'optional',
  },
  noScrollAnimation: {
    doc: 'To disable scrolling animation.',
    type: 'boolean',
    status: 'optional',
  },
  noAnimation: {
    doc: 'To disable appear/disappear (show/hide) animation.',
    type: 'boolean',
    status: 'optional',
  },
  skipPortal: {
    doc: 'To disable the React Portal behavior.',
    type: 'boolean',
    status: 'optional',
  },
  inline: {
    doc: 'If set to `true`, the list is rendered in normal document flow instead of an absolute overlay, with a flat look instead of a floating card. Implies `skipPortal`. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  minHeight: {
    doc: 'Defines the minimum height (in `rem`) of the options list.',
    type: 'string',
    status: 'optional',
  },
  maxHeight: {
    doc: 'Defines the maximum height (in `rem`) of the options list.',
    type: 'string',
    status: 'optional',
  },
  pageOffset: {
    doc: 'Defines the available scrollable height. If scrolling should not change the height of the drawer-list, then set it to `0` (useful if the DrawerList is used in fixed positions in contrast to a scrollable page content).',
    type: 'string',
    status: 'optional',
  },
  observerElement: {
    doc: 'Set an HTML element, either as a selector or a DOM element. Can be used to send in an element which will be used to make the direction calculation on.',
    type: 'string',
    status: 'optional',
  },
  cacheHash: {
    doc: 'Set a `cacheHash` as a string to enable internal memorizing of the list to enhance rerendering performance. Components like Autocomplete are using this because of the huge data changes due to search and reorder.',
    type: 'string',
    status: 'optional',
  },
  wrapperElement: {
    doc: "Has to be an HTML Element, or a selector for one, ideally a parent element, used to calculate sizes and distances. Also used for the 'click outside' detection. Clicking on the `wrapperElement` will not trigger an outside click.",
    type: ['string', 'HTMLElement'],
    status: 'optional',
  },
  optionsRender: {
    doc: 'Has to be a function, returning the items again. See [example](/web/components/fragments/drawer-list#example-usage-of-optionsrender). This can be used to add additional options above the actual rendered list.',
    type: 'function',
    status: 'optional',
  },
  listDriver: {
    doc: 'Opt in to a custom list renderer. Use `createDrawerListVirtualization` from `@dnb/eufemia/fragments/drawer-list/Virtualization` to render large data sets without mounting every option. Install the optional `@tanstack/react-virtual` peer dependency when using this driver. Cannot be combined with `optionsRender`.',
    type: 'DrawerListDriver',
    status: 'optional',
  },
  suffix: {
    doc: 'Is not rendered by the DrawerList. Use `suffixValue` on the data items to show content to the right in a list item.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
  arrowPosition: {
    doc: 'Does nothing as there is no longer any arrow. Legacy docs: Position of the arrow on the popup drawer. Set to `left` or `right`. Defaults to `left` if not set.',
    type: 'string',
    status: 'deprecated',
  },
}

export const DrawerListEvents: PropertiesTableProps = {
  onPreChange: {
    doc: 'Will be called before `onChange`, this way you can return false to prevent selection and to prevent `onChange` execution.',
    type: 'function',
    status: 'optional',
  },
  onChange: {
    doc: 'Will be called on state changes made by the user.',
    type: 'function',
    status: 'optional',
  },
  onSelect: {
    doc: 'Will be called once the user focuses or selects an item by a click or keyboard navigation.',
    type: 'function',
    status: 'optional',
  },
  onItemMouseEnter: {
    doc: 'Will be called when the mouse enters a list item. Returns `{ item, data, event }` where `item` is the item index and `data` is the item data.',
    type: 'function',
    status: 'optional',
  },
  onResize: {
    doc: 'Will be called when the direction and max height of the open list are calculated, such as on open, scroll and resize. Returns `{ direction, maxHeight }`.',
    type: 'function',
    status: 'optional',
  },
  onOpen: {
    doc: 'Will be called once the user presses the drawer-list.',
    type: 'function',
    status: 'optional',
  },
  onClose: {
    doc: 'Will be called once the user presses the drawer-list again, or clicks somewhere else.',
    type: 'function',
    status: 'optional',
  },
}

export const DrawerListItem: PropertiesTableProps = {
  content: {
    doc: "Visual content in the list item. Don't put links, buttons or other interactive elements in it.",
    type: [
      'string',
      'React.ReactNode',
      'Array<(string | React.ReactNode)>',
    ],
    status: 'required',
  },
  disabled: {
    doc: 'Disables the list item from selection.',
    type: 'boolean',
    status: 'optional',
  },
  groupIndex: {
    doc: 'What group index in the `groups` property this item belongs to.',
    type: 'number',
    status: 'optional',
  },
  selectedKey: {
    doc: 'If set, can be used instead of array index by the `value` prop.',
    type: ['string', 'number'],
    status: 'optional',
  },
  selectedValue: {
    doc: 'Replaces the standard value output for selected item. Only used in some implementations (Dropdown, Autocomplete).',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  suffixValue: {
    doc: 'Content placed to the right in the list item.',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  searchContent: {
    doc: 'Content that Autocomplete searches in instead of `content`.',
    type: ['string', 'React.ReactNode', 'Array<string>'],
    status: 'optional',
  },
  ignoreEvents: {
    doc: 'If set to `true`, mouse events selected style will be disabled. Keyboard can still select.',
    type: 'boolean',
    status: 'optional',
  },
}
