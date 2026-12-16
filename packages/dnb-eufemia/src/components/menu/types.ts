import type {
  HTMLAttributes,
  MouseEventHandler,
  ReactNode,
  RefObject,
} from 'react'
import type { IconIcon } from '../icon/Icon'
import type { AnchorProps } from '../anchor/Anchor'
import type { ButtonProps } from '../button/Button'
import type {
  PopoverArrow,
  PopoverAlign,
  PopoverPlacement,
  PopoverAutoAlignMode,
  PopoverTriggerRenderProps,
} from '../popover/types'

export type MenuTriggerRenderProps = PopoverTriggerRenderProps

export type MenuRootProps = {
  /**
   * The `id` of the menu content element, which the trigger references with `aria-controls`. Defaults to a generated `id`.
   */
  id?: string
  className?: string
  /**
   * The first `Menu.Button` or `Menu.Action` is used as the trigger. The other children, such as `Menu.List`, are rendered inside the menu.
   */
  children?: ReactNode
  /**
   * Preferred placement of the menu relative to the trigger.
   * Default: `"bottom"`
   */
  placement?: PopoverPlacement
  /**
   * Shows a popover arrow at the given position relative to the popover. When not set, no arrow is shown. `top` and `bottom` positions are only applicable when `placement` is `left` or `right`, and vice versa.
   */
  arrowPosition?: PopoverArrow
  /**
   * Adjust horizontal alignment of the menu when `placement` is `top` or `bottom`.
   * Default: `"center"`
   */
  alignOnTarget?: PopoverAlign
  /**
   * CSS selector for the element the menu arrow should point to. Use `.dnb-button__icon` to align with the trigger icon.
   */
  arrowPositionSelector?: string
  /**
   * Controlled open state. Use together with `onOpenChange`.
   */
  open?: boolean
  /**
   * Called whenever the open state changes. Receives the new open state as a boolean.
   */
  onOpenChange?: (open: boolean) => void
  /**
   * Render inline instead of inside a portal.
   * Default: `false`
   */
  skipPortal?: boolean
  /**
   * Disable the open/close animation.
   * Default: `false`
   */
  noAnimation?: boolean
  /**
   * Control when the menu automatically flips its placement to fit within the viewport. `"initial"`: flip only on open. `"scroll"`: also flip during scroll. `"never"`: always use specified placement.
   * Default: `"initial"`
   */
  autoAlignMode?: PopoverAutoAlignMode
}

/**
 * Menu.Button supports all [Button](/web/components/button/properties) props
 * (e.g. `text`, `icon`, `variant`, `size`, `disabled`) in addition to the
 * props listed here.
 */
export type MenuButtonProps = Omit<
  ButtonProps,
  'children' | 'icon' | 'variant'
> & {
  /**
   * Icon displayed on the trigger button.
   * Default: `"more"`
   */
  icon?: ButtonProps['icon']
  /**
   * Button variant.
   * Default: `"secondary"`
   */
  variant?: ButtonProps['variant']
  /**
   * Render function for a custom trigger element. Receives the trigger props to spread on your element, including `active`, `open`, `close` and `toggle`. Use `text` for the label of the default button.
   */
  children?: ReactNode | ((context: MenuTriggerRenderProps) => ReactNode)
}

export type MenuListProps = {
  /**
   * Menu items. Use `Menu.Action` and `Menu.Divider` as direct children.
   */
  children?: ReactNode
  className?: string
  /**
   * Sets the maximum visible list items before the content scrolls. The component measures the rendered height of the first visible items. An explicit `style.maxHeight` overrides this.
   */
  maxVisibleListItems?: number
} & Omit<HTMLAttributes<HTMLUListElement>, 'children'>

export type MenuActionProps = {
  /**
   * The `id` of the menu item (`li`) element.
   */
  id?: string
  className?: string
  /**
   * Custom content rendered inside the action item.
   */
  children?: ReactNode
  /**
   * Icon displayed before the text.
   */
  icon?: IconIcon
  /**
   * Action label text.
   */
  text?: ReactNode
  /**
   * Called when the action is clicked or activated via keyboard (Enter/Space). The menu closes automatically after the handler is invoked unless used as a trigger for a nested `Menu.Root`.
   */
  onClick?: MouseEventHandler<HTMLLIElement>
  /**
   * When provided, the action renders as a link.
   */
  href?: string
  /**
   * Use this property when using a router Link component as the `element`.
   * The `to` value is passed to the router element for client-side navigation.
   */
  to?: string
  /**
   * Define what HTML or React element should be used for the link
   * (e.g. `element={Link}` for a router Link component).
   * Defaults to a semantic `a` element.
   */
  element?: AnchorProps['element']
  /**
   * Link target attribute (e.g. `_blank`).
   */
  target?: string
  /**
   * Link rel attribute (e.g. `noopener noreferrer`).
   */
  rel?: string
  /**
   * Disables the action. Sets `aria-disabled` and prevents click/keyboard activation.
   * Default: `false`
   */
  disabled?: boolean
  /**
   * Indicates this action has a sub-menu. Automatically set when used as a trigger for a nested `Menu.Root`.
   * Default: `false`
   */
  hasSubMenu?: boolean
} & Omit<HTMLAttributes<HTMLLIElement>, 'title' | 'onClick'>

export type MenuAccordionProps = {
  /**
   * The `id` of the accordion trigger element.
   */
  id?: string
  className?: string
  /**
   * Menu items rendered inside the accordion when open. Use `Menu.Action` and `Menu.Divider` as children.
   */
  children?: ReactNode
  /**
   * Icon displayed before the text.
   */
  icon?: IconIcon
  /**
   * Accordion trigger label text.
   */
  text?: ReactNode
  /**
   * Disables the accordion trigger. Sets `aria-disabled` and prevents toggling.
   * Default: `false`
   */
  disabled?: boolean
  /**
   * Keeps collapsed menu items findable by the browser's find-in-page feature. Matching content opens the accordion.
   * Default: `false`
   */
  openOnFind?: boolean
  /**
   * Called whenever the accordion open state changes. Receives the new open state as a boolean.
   */
  onOpenChange?: (open: boolean) => void
} & Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onClick'>

export type MenuDividerProps = {
  className?: string
}

export type MenuHeaderProps = {
  className?: string
  /**
   * Header text displayed in the menu.
   */
  text?: ReactNode
  /**
   * Alternative to `text`. Content rendered inside the header.
   */
  children?: ReactNode
} & Omit<HTMLAttributes<HTMLLIElement>, 'title' | 'role'>

export type MenuContextValue = {
  level: number
  closeAll: () => void
  closeSelf?: () => void
  activeIndex: number
  setActiveIndex: (index: number) => void
  registerItem: (ref: RefObject<HTMLElement>) => number
  unregisterItem: (index: number) => void
  itemRefs: RefObject<Array<RefObject<HTMLElement>>>
  menuRef: RefObject<HTMLUListElement>
  isOpen: boolean
}
