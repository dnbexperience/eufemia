import { clsx } from 'clsx'
import type { ListVariant } from './ListContext'
import { ListContext } from './ListContext'
import type { ItemContentProps } from './ItemContent'
import ItemContent from './ItemContent'
import { useCallback, useContext, useRef } from 'react'
import type {
  ComponentPropsWithoutRef,
  ElementType,
  KeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
} from 'react'
import IconPrimary from '../IconPrimary'
import Icon from '../icon/Icon'
import Anchor from '../Anchor'
import ItemIcon from './ItemIcon'
import ItemTitle from './ItemTitle'
import type { IconIcon } from '../icon/Icon'
import chevron_down from '../../icons/chevron_down'
import chevron_up from '../../icons/chevron_up'
import FlexItem from '../flex/Item'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import DisabledControls from './DisabledControls'

export type ItemActionIconPosition = 'left' | 'right'

export type ItemActionProps<E extends ElementType = 'a'> = {
  id?: string
  variant?: ListVariant
  selected?: boolean
  /**
   * If set to `true`, the item is visually dimmed and interaction is prevented. Sets `aria-disabled`, removes tabbing, and disables click/keyboard handlers.
   */
  disabled?: boolean
  /**
   * Placement of the chevron icon. Defaults to `right`. Use `left` to show the chevron on the left side.
   * Default: `"right"`
   */
  chevronPosition?: ItemActionIconPosition
  /**
   * Optional icon for the action item (e.g. `fish_medium`).
   */
  icon?: IconIcon
  /**
   * Optional title for the action item.
   */
  title?: ReactNode
  /**
   * Use `List.Cell.Footer` to place secondary actions outside the primary button or link, within the same list item and border. Clicking or using the keyboard in the footer does not activate the primary action. Eufemia form elements, buttons and links inherit the item's disabled state. Footer controls remain available while pending; manage their loading and disabled states individually.
   */
  footer?: ReactNode
  /**
   * When set, renders as a native link (`<a>`) so the item navigates to the URL. Use for external or internal navigation. When not set, the item behaves as a button (use `onClick` for custom handling).
   */
  href?: string
  /**
   * Use this prop only if you are using a router Link component as the `element` that uses the `to` property to declare the navigation url.
   */
  to?: string
  /**
   * Define what HTML or React element should be used for the link (e.g. `element={Link}` for React Router). Only applicable when `href` or `to` is set. Note that this is the link element – unlike `List.Item.Basic`, where `element` defines the row element.
   */
  element?: E
  /**
   * Additional props forwarded to the `element` component (e.g. `{ replace: true, state: { from: "list" } }` for React Router Link).
   */
  elementProps?: Omit<
    ComponentPropsWithoutRef<E>,
    | 'href'
    | 'to'
    | 'target'
    | 'rel'
    | 'children'
    | 'tabIndex'
    | 'aria-disabled'
  >
  /**
   * Link target (e.g. `_blank` for new tab). Only applicable when `href` is set.
   */
  target?: string
  /**
   * Link rel (e.g. `noopener noreferrer` for external links). Only applicable when `href` is set.
   */
  rel?: string
} & Omit<ItemContentProps, 'title' | 'element'>

function ItemAction<E extends ElementType = 'a'>(
  props: ItemActionProps<E>
) {
  const {
    className,
    onClick,
    onKeyDown,
    children,
    footer,
    variant,
    selected,
    pending,
    disabled,
    skeleton,
    chevronPosition = 'right',
    icon,
    title,
    href,
    to,
    element,
    elementProps,
    target,
    rel,
    role: _role,
    ...rest
  } = props

  const inheritedDisabled = useContext(ListContext)?.disabled
  const inheritedSkeleton = useContext(ListContext)?.skeleton
  const appliedDisabled = disabled ?? inheritedDisabled
  const appliedSkeleton = skeleton ?? inheritedSkeleton
  const isInactive = pending || appliedDisabled || appliedSkeleton
  const hasFooter =
    footer !== undefined && footer !== null && footer !== false

  const handleClick = useCallback(
    (
      event: ReactMouseEvent<
        HTMLDivElement | HTMLAnchorElement,
        MouseEvent
      >
    ) => {
      if (!isInactive) {
        onClick && onClick(event as ReactMouseEvent<HTMLDivElement>)
      }
    },
    [onClick, isInactive]
  )

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        handleClick(
          event as unknown as ReactMouseEvent<
            HTMLDivElement | HTMLAnchorElement,
            MouseEvent
          >
        )
      }
    },
    [handleClick]
  )

  const anchorRef = useRef<HTMLAnchorElement>(null)

  const handleLinkClick = useCallback(
    (event: ReactMouseEvent<HTMLAnchorElement | HTMLDivElement>) => {
      if (!isInactive) {
        onClick?.(event as ReactMouseEvent<HTMLDivElement>)
      }
    },
    [onClick, isInactive]
  )

  const handleLinkKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      onKeyDown?.(event as KeyboardEvent<HTMLDivElement>)

      if (event.key === ' ') {
        event.preventDefault()
        if (!isInactive) {
          anchorRef.current?.click()
        }
      }
    },
    [onKeyDown, isInactive]
  )

  const actionClassName = clsx(
    'dnb-list__item__action',
    hasFooter && 'dnb-list__item__action--with-footer',
    chevronPosition === 'left' && 'dnb-list__item--chevron-left',
    (href || to) && 'dnb-list__item__action--href',
    className
  )

  const content = (
    <>
      {chevronPosition === 'left' && <ChevronIcon />}
      {icon !== undefined && <ItemIcon>{icon}</ItemIcon>}
      {title !== undefined && <ItemTitle>{title}</ItemTitle>}
      {children}
      {chevronPosition === 'right' && <ChevronIcon />}
    </>
  )
  const footerContent = hasFooter && (
    <FlexItem className="dnb-list__item__action__footer">
      <DisabledControls disabled={appliedDisabled}>
        {footer}
      </DisabledControls>
    </FlexItem>
  )

  if (href || to) {
    return (
      <ItemContent
        className={actionClassName}
        onClick={hasFooter ? undefined : handleLinkClick}
        onKeyDown={hasFooter ? undefined : handleLinkKeyDown}
        variant={variant}
        selected={selected}
        skeleton={skeleton}
        pending={pending}
        disabled={appliedDisabled}
        {...rest}
      >
        <Anchor
          noStyle
          {...(href != null
            ? { href: isInactive ? undefined : href }
            : {})}
          to={isInactive ? undefined : to}
          element={element}
          target={target}
          rel={rel}
          tabIndex={isInactive ? -1 : 0}
          aria-disabled={isInactive ? true : undefined}
          {...elementProps}
          {...(hasFooter && {
            onClick: (event: ReactMouseEvent<HTMLAnchorElement>) => {
              elementProps?.onClick?.(event)
              handleLinkClick(event)
            },
            onKeyDown: (event: KeyboardEvent<HTMLAnchorElement>) => {
              elementProps?.onKeyDown?.(event)
              handleLinkKeyDown(event)
            },
          })}
          ref={anchorRef}
        >
          {content}
        </Anchor>
        {footerContent}
      </ItemContent>
    )
  }

  return (
    <ItemContent
      className={actionClassName}
      onClick={hasFooter ? undefined : handleClick}
      onKeyDown={hasFooter ? undefined : onKeyDown}
      variant={variant}
      selected={selected}
      skeleton={skeleton}
      pending={pending}
      disabled={appliedDisabled}
      {...rest}
    >
      <FlexItem
        className="dnb-list__item__action__button"
        role="button"
        tabIndex={isInactive ? -1 : 0}
        aria-disabled={isInactive ? true : undefined}
        onClick={hasFooter ? handleClick : undefined}
        onKeyDown={(event) => {
          handleKeyDown(event)
          if (hasFooter) {
            onKeyDown?.(event as KeyboardEvent<HTMLDivElement>)
          }
        }}
      >
        {content}
      </FlexItem>
      {footerContent}
    </ItemContent>
  )
}
withComponentMarkers(ChevronIcon, { _supportsSpacingProps: true })

// To pretend that this component supports spacing props, so it doesn't get wrapped by Flex
withComponentMarkers(ItemAction, {
  _supportsSpacingProps: true,
})

const listChevronIcon = Icon.transition({
  collapsed: chevron_down,
  expanded: chevron_up,
})

export default ItemAction

export function ChevronIcon({ expanded }: { expanded?: boolean }) {
  const isAccordion = expanded !== undefined

  return (
    <div className="dnb-list__item__chevron">
      <IconPrimary
        icon={isAccordion ? listChevronIcon : 'chevron_right'}
        transitionState={
          isAccordion ? (expanded ? 'expanded' : 'collapsed') : undefined
        }
      />
    </div>
  )
}
