import type { PropertiesTableProps } from '../../shared/types'

export const SidebarMenuRootProperties: PropertiesTableProps = {
  controllerId: {
    doc: 'Named controller shared with other applications in the same window.',
    type: 'string',
    status: 'optional',
  },
  children: {
    doc: 'Declarative menu content composed with SidebarMenu.Item, SidebarMenu.Accordion, SidebarMenu.Group, SidebarMenu.Section, SidebarMenu.Header, and SidebarMenu.Divider.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  openItems: {
    doc: 'Controlled array of open accordion ids. Selected ancestors are only opened automatically when this property is not provided.',
    type: 'Array<string>',
    status: 'optional',
  },
  defaultOpenItems: {
    doc: 'Accordion ids that are initially open.',
    type: 'Array<string>',
    defaultValue: '[]',
    status: 'optional',
  },
  openItemsStorageKey: {
    doc: "Storage key used to persist the user's open accordion state between route navigations.",
    type: 'string',
    status: 'optional',
  },
  openItemsStorage: {
    doc: 'Storage used with openItemsStorageKey. Session storage is recommended for navigation UI state.',
    type: ['"session"', '"local"'],
    defaultValue: '"session"',
    status: 'optional',
  },
  scrollPositionStorageKey: {
    doc: "Storage key used to persist the nearest ScrollView's vertical position between route navigations.",
    type: 'string',
    status: 'optional',
  },
  scrollPositionStorage: {
    doc: 'Storage used with scrollPositionStorageKey. Session storage is recommended for navigation UI state.',
    type: ['"session"', '"local"'],
    defaultValue: '"session"',
    status: 'optional',
  },
  scrollSelectedItemIntoView: {
    doc: 'Whether an off-screen selected item is positioned within the nearest ScrollView or browser viewport.',
    type: 'boolean',
    defaultValue: 'true',
    status: 'optional',
  },
  openOnFind: {
    doc: "Keeps collapsed accordion content searchable and opens it when matched by the browser's find-in-page functionality.",
    type: 'boolean',
    defaultValue: 'true',
    status: 'optional',
  },
  activeSection: {
    doc: 'Controlled id of the visible section.',
    type: 'string',
    status: 'optional',
  },
  defaultActiveSection: {
    doc: 'Id of the initially visible section. Defaults to the section marked defaultActive, then the first section.',
    type: 'string',
    status: 'optional',
  },
  sectionLabel: {
    doc: 'Screen-reader label for the section dropdown. Defaults to the localized SidebarMenu label.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  selectedItem: {
    doc: 'Controlled id of the selected item or page accordion. A selected page accordion opens when selection initializes or changes, regardless of stored open state, and can then be collapsed manually. Its ancestor accordions and section open automatically, but ancestors can remain collapsed with medium-weight labels to indicate that they contain the current page.',
    type: 'string',
    status: 'optional',
  },
  defaultSelectedItem: {
    doc: 'Id of the initially selected item or page accordion.',
    type: 'string',
    status: 'optional',
  },
  '[nav attributes]': {
    doc: 'Standard HTML attributes are supported. Provide aria-label or aria-labelledby to name the navigation landmark.',
    type: 'Various',
    status: 'optional',
  },
}

export const SidebarMenuDataProperties: PropertiesTableProps = {
  controllerId: {
    doc: 'Named content controller shared with other applications in the same window.',
    type: 'string',
    status: 'optional',
  },
  data: {
    doc: 'Recursive items used to render a menu from data.',
    type: 'Array<SidebarMenuItemData>',
    status: 'optional',
  },
  sections: {
    doc: 'Top-level switchable sections and their recursive items.',
    type: 'Array<SidebarMenuSectionData>',
    status: 'optional',
  },
  ...Object.fromEntries(
    Object.entries(SidebarMenuRootProperties).filter(
      ([name]) => name !== 'children'
    )
  ),
}

export const SidebarMenuRootEvents: PropertiesTableProps = {
  onOpenItemsChange: {
    doc: 'Called whenever an accordion opens or closes with all open accordion ids.',
    type: '(openItems: string[]) => void',
    status: 'optional',
  },
  onActiveSectionChange: {
    doc: 'Called when a section toggle is selected.',
    type: '(sectionId: string) => void',
    status: 'optional',
  },
  onSelectedItemChange: {
    doc: 'Called when a leaf item is selected.',
    type: '(itemId: string) => void',
    status: 'optional',
  },
}

export const SidebarMenuResizeHandleProperties: PropertiesTableProps = {
  targetRef: {
    doc: 'Ref to the element being resized. The handle reads this element’s rendered width when dragging starts or an arrow key is pressed.',
    type: 'React.RefObject<HTMLElement>',
    status: 'required',
  },
  cssProperty: {
    doc: 'CSS custom property that receives the new width as a pixel value, for example `--sidebar-width: 336px`. Use this property in the CSS that sizes the sidebar.',
    type: 'string',
    defaultValue: '"--sidebar-menu-width"',
    status: 'optional',
  },
  scopeSelector: {
    doc: 'Selector passed to `targetRef.current.closest()` to find where `cssProperty` is set. Use a shared layout ancestor when the sidebar and adjacent content both depend on the width. When omitted, the property is set on the referenced sidebar element.',
    type: 'string',
    status: 'optional',
  },
  minWidth: {
    doc: 'Smallest width the handle can write, in pixels. Use layout CSS for any additional responsive constraints.',
    type: 'number',
    defaultValue: '240',
    status: 'optional',
  },
  maxWidth: {
    doc: 'Largest width the handle can write, in pixels.',
    type: 'number',
    defaultValue: '560',
    status: 'optional',
  },
  collapseThreshold: {
    doc: 'Width in pixels at which continued pointer dragging calls onCollapse. Defaults to half of minWidth.',
    type: 'number',
    defaultValue: 'minWidth / 2',
    status: 'optional',
  },
  step: {
    doc: 'Number of pixels added or removed when pressing ArrowRight or ArrowLeft.',
    type: 'number',
    defaultValue: '16',
    status: 'optional',
  },
  largeStep: {
    doc: 'Number of pixels added or removed when pressing Shift together with ArrowRight or ArrowLeft.',
    type: 'number',
    defaultValue: '48',
    status: 'optional',
  },
  '[button attributes]': {
    doc: 'Standard button attributes are supported. Set `aria-controls` to the id of the resized sidebar. The default accessible label is "Resize sidebar".',
    type: 'Various',
    status: 'optional',
  },
}

export const SidebarMenuResizeHandleEvents: PropertiesTableProps = {
  onCollapse: {
    doc: 'Called when pointer dragging reaches collapseThreshold. Below minWidth, the handle applies resistance to communicate that continued dragging can collapse the sidebar.',
    type: '() => void',
    status: 'optional',
  },
}

export const SidebarMenuResponsiveProviderProperties: PropertiesTableProps =
  {
    children: {
      doc: 'Content that uses the responsive navigation, such as `ResponsiveAside`, `ResponsiveDrawer`, and `Toggle`.',
      type: 'React.ReactNode',
      status: 'required',
    },
    controllerId: {
      doc: 'Named controller shared with other applications in the same window.',
      type: 'string',
      status: 'optional',
    },
    scopeId: {
      doc: 'Unique scope for generated first-paint CSS and Toggle buttons outside this provider. Give Toggle the same scopeId to connect it. Set this when server and client render under different surrounding trees.',
      type: 'string',
      status: 'optional',
    },
    drawerAt: {
      doc: 'Maximum viewport width at which the Drawer is used. Above it, the inline navigation is shown. Use an Eufemia breakpoint name, or an em or rem value.',
      type: ['MediaQuerySizes', '`${number}em`', '`${number}rem`'],
      defaultValue: '"medium"',
      status: 'optional',
    },
    breakpoint: {
      doc: 'Deprecated. Use `drawerAt` instead.',
      type: ['MediaQuerySizes', '`${number}em`', '`${number}rem`'],
      status: 'deprecated',
    },
    compactAt: {
      doc: 'Maximum viewport width at which the inline menu becomes an icon rail that expands over adjacent content on hover or with its toggle button. Use an Eufemia breakpoint name, or an em or rem value.',
      type: ['MediaQuerySizes', '`${number}em`', '`${number}rem`'],
      status: 'optional',
    },
    compactOffset: {
      doc: 'Additional viewport width added to the compactAt threshold.',
      type: ['`${number}em`', '`${number}rem`'],
      defaultValue: '"0em"',
      status: 'optional',
    },
    styleNonce: {
      doc: 'CSP nonce forwarded to first-paint CSS generated for a custom breakpoint.',
      type: 'string',
      status: 'optional',
    },
    open: {
      doc: 'Controlled Drawer state.',
      type: 'boolean',
      status: 'optional',
    },
    defaultOpen: {
      doc: 'Initial uncontrolled Drawer state.',
      type: 'boolean',
      defaultValue: 'false',
      status: 'optional',
    },
    inlineCollapsed: {
      doc: 'Controlled collapsed state of the inline navigation.',
      type: 'boolean',
      status: 'optional',
    },
    defaultInlineCollapsed: {
      doc: 'Initial uncontrolled collapsed state of the inline navigation.',
      type: 'boolean',
      defaultValue: 'false',
      status: 'optional',
    },
    inlineCollapsedStorageKey: {
      doc: "Storage key used to remember inline dismissal across navigation and reloads. A stored boolean takes precedence over defaultInlineCollapsed. Controlled inlineCollapsed does not read or write storage. Compact hover expansion and the Drawer's open state are not persisted.",
      type: 'string',
      status: 'optional',
    },
    inlineCollapsedStorage: {
      doc: 'Storage used with inlineCollapsedStorageKey. Use local when the choice should survive browser restarts.',
      type: ['"session"', '"local"'],
      defaultValue: '"session"',
      status: 'optional',
    },
  }

export const SidebarMenuResponsiveInlineProperties: PropertiesTableProps =
  {
    showToggle: {
      doc: 'Adds the full-width embedded toggle and sidebar surface. Keep an external Toggle or ResponsiveTrigger available to restore dismissed navigation. Without compactAt or showToggle, children render directly with display: contents. Compact mode retains its toggle independently.',
      type: 'boolean',
      defaultValue: 'false',
      status: 'optional',
    },
    expandedWidth: {
      doc: 'Width of the full inline menu.',
      type: 'CSSProperties["width"]',
      defaultValue: '"18rem"',
      status: 'optional',
    },
    compactWidth: {
      doc: 'Width reserved while the inline menu is compact. Values below 4rem use the 4rem minimum.',
      type: 'CSSProperties["width"]',
      defaultValue: '"4rem"',
      status: 'optional',
    },
    children: {
      doc: 'The inline navigation content. It is hidden when the Drawer is used.',
      type: 'React.ReactNode',
      status: 'required',
    },
    '[HTML attributes]': {
      doc: 'Supports HTML attributes for the responsive inline wrapper.',
      type: 'Various',
      status: 'optional',
    },
  }

export const SidebarMenuResponsiveAsideProperties: PropertiesTableProps = {
  showToggle: {
    doc: 'Shows the embedded full-width toggle. Keep an external Toggle or ResponsiveTrigger available to restore dismissed navigation. Compact mode retains its toggle independently.',
    type: 'boolean',
    defaultValue: 'true',
    status: 'optional',
  },
  id: {
    doc: 'Id used by ResponsiveTrigger inlineControls and the resize divider. Generated when omitted.',
    type: 'string',
    status: 'optional',
  },
  expandedWidth: {
    doc: 'Width of the full inline sidebar.',
    type: 'CSSProperties["width"]',
    defaultValue: '"18rem"',
    status: 'optional',
  },
  compactWidth: {
    doc: 'Width reserved while the inline sidebar is compact. Values below 4rem use the 4rem minimum.',
    type: 'CSSProperties["width"]',
    defaultValue: '"4rem"',
    status: 'optional',
  },
  resizable: {
    doc: 'Enables ResizeHandle for the full inline sidebar. Below minWidth, the content retains that minimum width and ScrollView provides horizontal overflow instead of rewrapping labels. Dragging past the collapse threshold dismisses the sidebar.',
    type: 'boolean',
    defaultValue: 'false',
    status: 'optional',
  },
  scrollViewProps: {
    doc: 'Properties forwarded to the internal ScrollView.',
    type: 'ScrollViewAllProps',
    status: 'optional',
  },
  contentProps: {
    doc: 'Properties forwarded to the content wrapper inside ScrollView.',
    type: 'HTMLAttributes<HTMLDivElement>',
    status: 'optional',
  },
  resizeHandleProps: {
    doc: 'Properties forwarded to ResizeHandle except targetRef, scopeSelector, and cssProperty.',
    type: 'SidebarMenuResizeHandleProps',
    status: 'optional',
  },
  onWidthChange: {
    doc: 'Called when the width reserved by the inline sidebar changes.',
    type: '(width: number) => void',
    status: 'optional',
  },
  children: {
    doc: 'The navigation content, rendered inside the internal ScrollView.',
    type: 'React.ReactNode',
    status: 'required',
  },
  '[HTML attributes]': {
    doc: 'Supports HTML attributes for the aside element.',
    type: 'Various',
    status: 'optional',
  },
}

export const SidebarMenuResponsiveShellProperties: PropertiesTableProps = {
  '[HTML attributes]': {
    doc: 'Supports HTML attributes for the responsive two-column layout wrapper. The style property can override its grid defaults.',
    type: 'Various',
    status: 'optional',
  },
}

export const SidebarMenuResponsiveProviderEvents: PropertiesTableProps = {
  onOpenChange: {
    doc: 'Called whenever the responsive Drawer opens or closes.',
    type: '(open: boolean) => void',
    status: 'optional',
  },
  onInlineCollapsedChange: {
    doc: 'Called whenever the inline navigation collapses or restores.',
    type: '(collapsed: boolean) => void',
    status: 'optional',
  },
}

export const SidebarMenuToggleProperties: PropertiesTableProps = {
  size: {
    doc: 'Sets the button size. When omitted, an icon-only toggle uses `medium` and a toggle with text uses `default`. Icon-only secondary toggles have the same dimensions at `default` and `large`.',
    type: 'ButtonSize',
    status: 'optional',
  },
  iconSize: {
    doc: 'Sets the icon size. The built-in icon defaults to 24px in `large` buttons, in icon-only `default` buttons, and in tertiary buttons with the icon on top. It defaults to 16px otherwise. Custom icons follow Button sizing.',
    type: 'IconSize',
    status: 'optional',
  },
  scopeId: {
    doc: 'scopeId of the ResponsiveProvider to control. Allows the toggle to render outside the provider, including across separate React roots and independently bundled Eufemia copies in the same window. Without it, the surrounding provider is used. The toggle is disabled until its provider mounts, including during server rendering.',
    type: 'string',
    status: 'optional',
  },
  controls: {
    doc: 'Overrides the `aria-controls` value used at or below `drawerAt`, which tells assistive technology which Drawer the toggle opens. It does not change which Drawer opens. Defaults to the `ResponsiveDrawer` id of the connected provider, so you rarely need it.',
    type: 'string',
    status: 'optional',
  },
  inlineControls: {
    doc: 'Id of the inline navigation. Defaults to the ResponsiveAside id in the same provider. The embedded toggle controls its own inline content.',
    type: 'string',
    status: 'optional',
  },
  '[Button properties]': {
    doc: 'Supports Button properties except aria-expanded, aria-haspopup, and aria-controls, which are managed automatically. The default variant is secondary and the default icon is sidebar. Icon-only buttons use a localized accessible label. Calling event.preventDefault() in onClick cancels toggling. Place the toggle inside ResponsiveProvider or connect it using scopeId.',
    type: 'Various',
    status: 'optional',
  },
}

export const SidebarMenuResponsiveTriggerProperties: PropertiesTableProps =
  {
    'aria-label': {
      doc: 'Accessible name for an icon-only trigger. Defaults to the localized open or close label. Use an application-specific label when it clarifies which navigation opens. Visible text or children provide the name when present.',
      type: 'string',
      status: 'optional',
    },
    tooltip: {
      doc: 'Shows an Eufemia tooltip on hover and keyboard focus. For an icon-only trigger, use the same text as aria-label. Omit title to avoid an additional native browser tooltip.',
      type: 'React.ReactNode',
      status: 'optional',
    },
    controls: {
      doc: 'Overrides the `aria-controls` value used at or below `drawerAt`, which tells assistive technology which Drawer the trigger opens. It does not change which Drawer opens. Defaults to the `ResponsiveDrawer` id in the same provider, so you rarely need it.',
      type: 'string',
      status: 'optional',
    },
    inlineControls: {
      doc: 'Id of the inline navigation restored by the trigger. Defaults to the generated ResponsiveAside id in the same provider. Set it when ResponsiveAside uses a custom id.',
      type: 'string',
      status: 'optional',
    },
    '[Button properties]': {
      doc: 'Supports Button properties except aria-expanded and aria-haspopup, which are managed by the responsive navigation.',
      type: 'Various',
      status: 'optional',
    },
  }

export const SidebarMenuResponsiveDrawerProperties: PropertiesTableProps =
  {
    id: {
      doc: 'Id of the Drawer. Toggle and ResponsiveTrigger reference it with `aria-controls` automatically.',
      type: 'string',
      defaultValue: '"sidebar-menu-responsive-drawer"',
      status: 'optional',
    },
    dialogTitle: {
      doc: 'Accessible name of the Drawer. Defaults to the translated menu label.',
      type: 'string',
      status: 'optional',
    },
    onClose: {
      doc: 'Called when the Drawer closes. Receives the same event as the Drawer `onClose`.',
      type: 'function',
      status: 'optional',
    },
    '[Drawer properties]': {
      doc: 'Supports Drawer properties except open, which is managed by ResponsiveProvider.',
      type: 'Various',
      status: 'optional',
    },
  }

export const SidebarMenuItemProperties: PropertiesTableProps = {
  id: {
    doc: 'Unique item id used for selection state.',
    type: 'string',
    status: 'required',
  },
  text: {
    doc: 'Visible item label.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  children: {
    doc: 'Alternative to text.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  icon: {
    doc: 'Icon displayed before the label.',
    type: 'IconIcon',
    status: 'optional',
  },
  badge: {
    doc: 'Badge content displayed on the right side.',
    type: 'BadgeProps["content"]',
    status: 'optional',
  },
  suffix: {
    doc: 'Additional content displayed on the right side before the badge.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  badgeProps: {
    doc: 'Additional properties passed to the Badge component. A nested notification variant is indicated on collapsible ancestor accordions.',
    type: 'Omit<BadgeProps, "content" | "children">',
    status: 'optional',
  },
  href: {
    doc: 'Renders the item as a link with this destination.',
    type: 'string',
    status: 'optional',
  },
  to: {
    doc: 'Router destination passed to element.',
    type: 'string',
    status: 'optional',
  },
  element: {
    doc: 'Custom link element, such as a router Link component.',
    type: 'React.Element',
    status: 'optional',
  },
  target: {
    doc: 'Link target attribute.',
    type: 'string',
    status: 'optional',
  },
  rel: { doc: 'Link rel attribute.', type: 'string', status: 'optional' },
  disabled: {
    doc: 'Disables activation.',
    type: 'boolean',
    defaultValue: 'false',
    status: 'optional',
  },
  active: {
    doc: 'Marks the item as the current page without managing Root selection state.',
    type: 'boolean',
    defaultValue: 'false',
    status: 'optional',
  },
}

export const SidebarMenuItemEvents: PropertiesTableProps = {
  onClick: {
    doc: 'Called when the item is activated after the Root selection state is updated.',
    type: '(event: React.MouseEvent<HTMLElement>) => void',
    status: 'optional',
  },
}

export const SidebarMenuAccordionProperties: PropertiesTableProps = {
  id: {
    doc: 'Unique accordion id used by controlled open state and ARIA relationships.',
    type: 'string',
    status: 'required',
  },
  text: {
    doc: 'Visible accordion label.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  icon: {
    doc: 'Icon displayed before the label.',
    type: 'IconIcon',
    status: 'optional',
  },
  badge: {
    doc: 'Badge content displayed before the accordion indicator.',
    type: 'BadgeProps["content"]',
    status: 'optional',
  },
  suffix: {
    doc: 'Additional content displayed before the badge and accordion indicator.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  badgeProps: {
    doc: 'Additional properties passed to the Badge component. A nested notification variant is indicated on collapsible ancestor accordions.',
    type: 'Omit<BadgeProps, "content" | "children">',
    status: 'optional',
  },
  href: {
    doc: 'Makes the accordion trigger a page link that also controls expansion.',
    type: 'string',
    status: 'optional',
  },
  to: {
    doc: 'Router destination passed to element.',
    type: 'string',
    status: 'optional',
  },
  element: {
    doc: 'Custom link element, such as a router Link component.',
    type: 'React.Element',
    status: 'optional',
  },
  target: {
    doc: 'Link target attribute.',
    type: 'string',
    status: 'optional',
  },
  rel: { doc: 'Link rel attribute.', type: 'string', status: 'optional' },
  children: {
    doc: 'Nested items and accordions.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  disabled: {
    doc: 'Disables the accordion trigger.',
    type: 'boolean',
    defaultValue: 'false',
    status: 'optional',
  },
  open: {
    doc: 'Controlled open state for this accordion.',
    type: 'boolean',
    status: 'optional',
  },
  defaultOpen: {
    doc: 'Initial local open state.',
    type: 'boolean',
    defaultValue: 'false',
    status: 'optional',
  },
  collapsible: {
    doc: 'Whether nested items can be collapsed.',
    type: 'boolean',
    defaultValue: 'true',
    status: 'optional',
  },
}

export const SidebarMenuAccordionEvents: PropertiesTableProps = {
  onClick: {
    doc: 'Called when the optional page link is activated.',
    type: '(event: React.MouseEvent<HTMLElement>) => void',
    status: 'optional',
  },
  onOpenChange: {
    doc: 'Called whenever this accordion opens or closes.',
    type: '(open: boolean) => void',
    status: 'optional',
  },
}

export const SidebarMenuSectionProperties: PropertiesTableProps = {
  id: { doc: 'Unique section id.', type: 'string', status: 'required' },
  text: {
    doc: 'Label for the section toggle.',
    type: 'React.ReactNode',
    status: 'required',
  },
  icon: {
    doc: 'Icon shown before the section label.',
    type: 'IconIcon',
    status: 'optional',
  },
  badge: {
    doc: 'Notification badge displayed on the right side of the dropdown option.',
    type: 'BadgeProps["content"]',
    status: 'optional',
  },
  badgeProps: {
    doc: 'Additional properties passed to the dropdown option Badge component. The variant defaults to "notification".',
    type: 'Omit<BadgeProps, "content" | "children">',
    status: 'optional',
  },
  triggerBadge: {
    doc: 'Notification badge displayed on the right side of the selected dropdown trigger.',
    type: 'BadgeProps["content"]',
    status: 'optional',
  },
  triggerBadgeProps: {
    doc: 'Additional properties passed to the selected dropdown trigger Badge component. The variant defaults to "notification".',
    type: 'Omit<BadgeProps, "content" | "children">',
    status: 'optional',
  },
  children: {
    doc: 'Menu content shown while the section is active.',
    type: 'React.ReactNode',
    status: 'optional',
  },
}

export const SidebarMenuGroupProperties: PropertiesTableProps = {
  id: {
    doc: 'Unique id used for selection. Required for linked groups and generated for non-linked groups when omitted.',
    type: 'string',
    status: 'optional',
  },
  text: {
    doc: 'Visible group title.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  icon: {
    doc: 'Icon shown before a linked group title.',
    type: 'IconIcon',
    status: 'optional',
  },
  badge: {
    doc: 'Badge content displayed on the right side of a linked group title.',
    type: 'BadgeProps["content"]',
    status: 'optional',
  },
  suffix: {
    doc: 'Additional content displayed before the badge.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  badgeProps: {
    doc: 'Additional properties passed to the Badge component.',
    type: 'Omit<BadgeProps, "content" | "children">',
    status: 'optional',
  },
  children: {
    doc: 'Nested menu content that is always visible.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  href: {
    doc: 'Makes the group title a page link without making it collapsible.',
    type: 'string',
    status: 'optional',
  },
  to: {
    doc: 'Router destination passed to element.',
    type: 'string',
    status: 'optional',
  },
  element: {
    doc: 'Custom link element, such as a router Link component.',
    type: 'React.Element',
    status: 'optional',
  },
  target: {
    doc: 'Link target attribute.',
    type: 'string',
    status: 'optional',
  },
  rel: { doc: 'Link rel attribute.', type: 'string', status: 'optional' },
  disabled: {
    doc: 'Disables activation of the optional page link.',
    type: 'boolean',
    defaultValue: 'false',
    status: 'optional',
  },
}

export const SidebarMenuGroupEvents: PropertiesTableProps = {
  onClick: {
    doc: 'Called when the optional page link is activated.',
    type: '(event: React.MouseEvent<HTMLElement>) => void',
    status: 'optional',
  },
}

export const SidebarMenuHeaderProperties: PropertiesTableProps = {
  text: {
    doc: 'Visible label for the grouped menu items. Required when children contains menu items.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  children: {
    doc: 'Menu items labeled by text, or the label itself when text is omitted.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  headingLevel: {
    doc: 'Deprecated compatibility property with no effect. Header is a visual menu label.',
    type: 'number',
    status: 'deprecated',
  },
}
