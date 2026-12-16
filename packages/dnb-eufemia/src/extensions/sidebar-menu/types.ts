import type {
  CSSProperties,
  HTMLAttributes,
  MouseEventHandler,
  ReactNode,
} from 'react'
import type { AnchorProps } from '../../components/anchor/Anchor'
import type { BadgeProps } from '../../components/badge/Badge'
import type { IconIcon } from '../../components/icon/Icon'
import type { SpacingProps } from '../../shared/types'
import type { SidebarMenuResponsiveProviderProps } from './SidebarMenuResponsive'

export type SidebarMenuItemData = {
  /** Renders nested items as a static titled group, a heading, or custom content without item semantics. */
  type?: 'group' | 'header' | 'custom'
  /** Unique id used for selection and open state. */
  id: string
  /** Visible item or accordion label. */
  text?: ReactNode
  /** Content rendered when type is custom. */
  content?: ReactNode
  /** Additional class name passed to the rendered item. */
  className?: string
  /** Inline styles passed to the rendered item. */
  style?: CSSProperties
  /** Renders a separator immediately before this item. */
  dividerBefore?: boolean
  /** Icon shown before the label. */
  icon?: IconIcon
  /** Badge content displayed on the right side. */
  badge?: BadgeProps['content']
  /** Additional content displayed on the right side before the badge. */
  suffix?: ReactNode
  /** Additional properties passed to the Badge component. A nested notification variant is indicated on collapsible ancestor accordions. */
  badgeProps?: Omit<BadgeProps, 'content' | 'children'>
  /** Link destination. When absent, leaf items render as buttons. */
  href?: string
  to?: string
  element?: AnchorProps['element']
  target?: string
  rel?: string
  /** Called when the page link is activated. */
  onClick?: MouseEventHandler<HTMLElement>
  /** Disables activation. */
  disabled?: boolean
  /** Marks a leaf item as the current page. */
  active?: boolean
  /** Nested items turn this data item into an accordion. */
  items?: SidebarMenuItemData[]
  /** Whether nested items can be collapsed. Defaults to true. */
  collapsible?: boolean
}

export type SidebarMenuSectionData = {
  /** Unique section id. */
  id: string
  /** Section toggle label. */
  text: ReactNode
  /** Icon shown before the section label. */
  icon?: IconIcon
  /** Notification badge displayed on the right side of the dropdown option. */
  badge?: BadgeProps['content']
  /** Additional properties passed to the dropdown option Badge component. The variant defaults to "notification". */
  badgeProps?: Omit<BadgeProps, 'content' | 'children'>
  /** Notification badge displayed on the right side of the selected dropdown trigger. */
  triggerBadge?: BadgeProps['content']
  /** Additional properties passed to the selected dropdown trigger Badge component. The variant defaults to "notification". */
  triggerBadgeProps?: Omit<BadgeProps, 'content' | 'children'>
  /** Marks this section as initially active. */
  defaultActive?: boolean
  /** Recursive menu content for the section. */
  items: SidebarMenuItemData[]
}

export type SidebarMenuRootProps = {
  /** Named controller shared with other applications in the same window. */
  controllerId?: string
  /**
   * Declarative menu content composed with SidebarMenu.Item, SidebarMenu.Accordion,
   * SidebarMenu.Group, SidebarMenu.Section, SidebarMenu.Header, and
   * SidebarMenu.Divider.
   */
  children?: ReactNode
  /** Controlled array of open accordion ids. Selected ancestors are only opened automatically when this property is not provided. */
  openItems?: string[]
  /**
   * Accordion ids that are initially open.
   * Default: `[]`
   */
  defaultOpenItems?: string[]
  /** Storage key used to persist the user's open accordion state between route navigations. */
  openItemsStorageKey?: string
  /**
   * Storage used with openItemsStorageKey. Session storage is recommended for navigation UI state.
   * Default: `"session"`
   */
  openItemsStorage?: 'session' | 'local'
  /** Storage key used to persist the nearest ScrollView's vertical position between route navigations. */
  scrollPositionStorageKey?: string
  /**
   * Storage used with scrollPositionStorageKey. Session storage is recommended for navigation UI state.
   * Default: `"session"`
   */
  scrollPositionStorage?: 'session' | 'local'
  /**
   * Whether an off-screen selected item is positioned within the nearest ScrollView or browser viewport.
   * Default: `true`
   */
  scrollSelectedItemIntoView?: boolean
  /**
   * Keeps collapsed accordion content searchable and opens it when matched by the browser's find-in-page functionality.
   * Default: `true`
   */
  openOnFind?: boolean
  /**
   * Called whenever an accordion opens or closes with all open accordion ids.
   */
  onOpenItemsChange?: (openItems: string[]) => void
  /** Controlled id of the visible section. */
  activeSection?: string
  /**
   * Id of the initially visible section. Defaults to the section marked defaultActive, then the first section.
   */
  defaultActiveSection?: string
  /**
   * Screen-reader label for the section dropdown. Defaults to the localized SidebarMenu label.
   */
  sectionLabel?: ReactNode
  /** Called when a section toggle is selected. */
  onActiveSectionChange?: (sectionId: string) => void
  /** Controlled id of the selected item or page accordion. A selected page accordion opens when selection initializes or changes, regardless of stored open state, and can then be collapsed manually. Its ancestor accordions and section open automatically, but ancestors can remain collapsed with medium-weight labels to indicate that they contain the current page. */
  selectedItem?: string
  /**
   * Id of the initially selected item or page accordion.
   */
  defaultSelectedItem?: string
  /** Called when a leaf item is selected. */
  onSelectedItemChange?: (itemId: string) => void
} & SpacingProps &
  Omit<HTMLAttributes<HTMLElement>, 'children'>

export type SidebarMenuContent =
  | { data: SidebarMenuItemData[]; sections?: never }
  | { sections: SidebarMenuSectionData[]; data?: never }

export type SidebarMenuContentOptions = {
  /** Stable registration key owned by the calling application. */
  key: string
}

export type SidebarMenuTransformOptions = SidebarMenuContentOptions & {
  /** Transformations run in ascending order, then by key. Default: 0. */
  order?: number
}

export type SidebarMenuContentTransform = (
  content: SidebarMenuContent
) => SidebarMenuContent

export type SidebarMenuControllerProps = Partial<
  Omit<
    SidebarMenuRootProps,
    'children' | 'controllerId' | 'dangerouslySetInnerHTML'
  > &
    Omit<
      SidebarMenuResponsiveProviderProps,
      'children' | 'controllerId' | 'scopeId' | 'styleNonce' | 'breakpoint'
    >
>

export type SidebarMenuController = {
  /** Overrides menu and responsive props until the returned cleanup function is called. */
  setProps: (
    props: SidebarMenuControllerProps,
    options: SidebarMenuContentOptions
  ) => () => void
  /** Replaces menu content until the returned cleanup function is called. */
  setContent: (
    content: SidebarMenuContent,
    options: SidebarMenuContentOptions
  ) => () => void
  /** Registers a pure transformation until the returned cleanup function is called. */
  transformContent: (
    transform: SidebarMenuContentTransform,
    options: SidebarMenuTransformOptions
  ) => () => void
}

export type SidebarMenuDataProps = Omit<SidebarMenuRootProps, 'children'> &
  (
    | SidebarMenuContent
    | {
        /**
         * Recursive items used to render a menu from data.
         */
        data?: never /**
         * Top-level switchable sections and their recursive items.
         */
        sections?: never
      }
  )

export type SidebarMenuItemProps = {
  /**
   * Unique item id used for selection state.
   */
  id: string
  /** Visible item label. */
  text?: ReactNode
  /**
   * Alternative to text.
   */
  children?: ReactNode
  /**
   * Icon displayed before the label.
   */
  icon?: IconIcon
  /** Badge content displayed on the right side. */
  badge?: BadgeProps['content']
  /** Additional content displayed on the right side before the badge. */
  suffix?: ReactNode
  /** Additional properties passed to the Badge component. A nested notification variant is indicated on collapsible ancestor accordions. */
  badgeProps?: Omit<BadgeProps, 'content' | 'children'>
  /**
   * Renders the item as a link with this destination.
   */
  href?: string
  /**
   * Router destination passed to element.
   */
  to?: string
  /**
   * Custom link element, such as a router Link component.
   */
  element?: AnchorProps['element']
  /** Link target attribute. */
  target?: string
  /** Link rel attribute. */
  rel?: string
  /**
   * Disables activation.
   * Default: `false`
   */
  disabled?: boolean
  /**
   * Marks the item as the current page without managing Root selection state.
   * Default: `false`
   */
  active?: boolean
  /**
   * Called when the item is activated after the Root selection state is updated.
   */
  onClick?: MouseEventHandler<HTMLElement>
} & Omit<HTMLAttributes<HTMLElement>, 'onClick' | 'children'>

export type SidebarMenuAccordionProps = {
  /**
   * Unique accordion id used by controlled open state and ARIA relationships.
   */
  id: string
  /** Visible accordion label. */
  text?: ReactNode
  /**
   * Nested items and accordions.
   */
  children?: ReactNode
  /** Icon displayed before the label. */
  icon?: IconIcon
  /** Badge content displayed before the accordion indicator. */
  badge?: BadgeProps['content']
  /** Additional content displayed before the badge and accordion indicator. */
  suffix?: ReactNode
  /** Additional properties passed to the Badge component. A nested notification variant is indicated on collapsible ancestor accordions. */
  badgeProps?: Omit<BadgeProps, 'content' | 'children'>
  /**
   * Makes the accordion trigger a page link that also controls expansion.
   */
  href?: string
  /** Router destination passed to element. */
  to?: string
  /** Custom link element, such as a router Link component. */
  element?: AnchorProps['element']
  /** Link target attribute. */
  target?: string
  /** Link rel attribute. */
  rel?: string
  /**
   * Called when the optional page link is activated.
   */
  onClick?: MouseEventHandler<HTMLElement>
  /**
   * Disables the accordion trigger.
   * Default: `false`
   */
  disabled?: boolean
  /**
   * Controlled open state for this accordion.
   */
  open?: boolean
  /**
   * Initial local open state.
   * Default: `false`
   */
  defaultOpen?: boolean
  /**
   * Whether nested items can be collapsed.
   * Default: `true`
   */
  collapsible?: boolean
  /**
   * Called whenever this accordion opens or closes.
   */
  onOpenChange?: (open: boolean) => void
} & Omit<HTMLAttributes<HTMLLIElement>, 'children' | 'onClick'>

export type SidebarMenuSectionProps = {
  /**
   * Unique section id.
   */
  id: string
  /**
   * Label for the section toggle.
   */
  text: ReactNode
  /** Icon shown before the section label. */
  icon?: IconIcon
  /** Notification badge displayed on the right side of the dropdown option. */
  badge?: BadgeProps['content']
  /** Additional properties passed to the dropdown option Badge component. The variant defaults to "notification". */
  badgeProps?: Omit<BadgeProps, 'content' | 'children'>
  /** Notification badge displayed on the right side of the selected dropdown trigger. */
  triggerBadge?: BadgeProps['content']
  /** Additional properties passed to the selected dropdown trigger Badge component. The variant defaults to "notification". */
  triggerBadgeProps?: Omit<BadgeProps, 'content' | 'children'>
  /**
   * Menu content shown while the section is active.
   */
  children?: ReactNode
}

type SidebarMenuGroupBaseProps = {
  /** Unique id used for selection. Required for linked groups and generated for non-linked groups when omitted. */
  id?: string
  /** Visible group title. */
  text?: ReactNode
  /** Icon shown before a linked group title. */
  icon?: IconIcon
  /** Badge content displayed on the right side of a linked group title. */
  badge?: BadgeProps['content']
  /** Additional content displayed before the badge. */
  suffix?: ReactNode
  /** Additional properties passed to the Badge component. */
  badgeProps?: Omit<BadgeProps, 'content' | 'children'>
  /** Nested menu content that is always visible. */
  children?: ReactNode
  /** Makes the group title a page link without making it collapsible. */
  href?: string
  /** Router destination passed to element. */
  to?: string
  /** Custom link element, such as a router Link component. */
  element?: AnchorProps['element']
  /** Link target attribute. */
  target?: string
  /** Link rel attribute. */
  rel?: string
  /** Called when the optional page link is activated. */
  onClick?: MouseEventHandler<HTMLElement>
  /**
   * Disables activation of the optional page link.
   * Default: `false`
   */
  disabled?: boolean
} & Omit<HTMLAttributes<HTMLLIElement>, 'children' | 'onClick'>

export type SidebarMenuGroupProps = SidebarMenuGroupBaseProps &
  (
    | {
        /**
         * Unique id used for selection. Required for linked groups and generated for non-linked groups when omitted.
         */
        id: string /**
         * Makes the group title a page link without making it collapsible.
         */
        href: string /**
         * Router destination passed to element.
         */
        to?: string
      }
    | {
        /**
         * Unique id used for selection. Required for linked groups and generated for non-linked groups when omitted.
         */
        id: string /**
         * Router destination passed to element.
         */
        to: string /**
         * Makes the group title a page link without making it collapsible.
         */
        href?: string
      }
    | {
        /**
         * Unique id used for selection. Required for linked groups and generated for non-linked groups when omitted.
         */
        id?: string /**
         * Makes the group title a page link without making it collapsible.
         */
        href?: undefined /**
         * Router destination passed to element.
         */
        to?: undefined
      }
  )

type SidebarMenuHeaderBaseProps = Omit<
  HTMLAttributes<HTMLLIElement>,
  'title' | 'children'
> & {
  /**
   * Kept for backwards compatibility and has no effect.
   * @deprecated SidebarMenu.Header is a visual menu label.
   */
  headingLevel?: number
}

// Both are optional, so code that compiled with v11.15 still compiles.
export type SidebarMenuHeaderProps = SidebarMenuHeaderBaseProps & {
  /** Visible label for the grouped menu items. Required when children contains menu items. */
  text?: ReactNode
  /** Menu items labeled by text, or the label itself when text is omitted. */
  children?: ReactNode
}

export type SidebarMenuDividerProps = HTMLAttributes<HTMLLIElement>
