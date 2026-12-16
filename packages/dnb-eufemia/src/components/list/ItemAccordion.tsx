import {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import type {
  KeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
} from 'react'
import { clsx } from 'clsx'
import useId from '../../shared/helpers/useId'
import type { ListVariant } from './ListContext'
import { ListContext } from './ListContext'
import type { ItemContentProps } from './ItemContent'
import ItemContent from './ItemContent'
import FlexItem from '../flex/Item'
import type { IconIcon } from '../icon/Icon'
import HeightAnimation from '../height-animation/HeightAnimation'
import Hr from '../../elements/Hr'
import { ChevronIcon } from './ItemAction'
import Space from '../space/Space'
import { omitSpacingProps, pickSpacingProps } from '../flex/utils'
import ItemIcon from './ItemIcon'
import ItemTitle from './ItemTitle'
import { createSkeletonClass } from '../skeleton/SkeletonHelper'
import { warn } from '../../shared/component-helper'
import Context from '../../shared/Context'
import useSkeletonContext from './useSkeletonContext'
import DisabledControls from './DisabledControls'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

export type ItemAccordionIconPosition = 'left' | 'right'

export type ItemAccordionProps = {
  variant?: ListVariant
  /**
   * Initial open state. Defaults to `false`. The accordion can be toggled by the user via the header.
   * Default: `false`
   */
  open?: boolean
  /**
   * When `true`, keeps the accordion content in the DOM when closed. Defaults to `false`.
   * Default: `false`
   */
  keepInDOM?: boolean
  /**
   * When `true`, keeps closed content findable by the browser's find-in-page feature. Defaults to the value of `keepInDOM`.
   */
  openOnFind?: boolean
  /**
   * If set to `true`, the accordion is visually dimmed and interaction is prevented. Sets `aria-disabled`, removes tabbing, and disables click/keyboard handlers. Eufemia form elements, buttons and links in the content are disabled.
   * Default: `false`
   */
  disabled?: boolean
  /**
   * Called when the accordion open state changes. Receives an object with the `expanded` state.
   */
  onChange?: (args: { expanded: boolean }) => void
  /**
   * Placement of the chevron icon. Defaults to `right`. Use `left` to show the chevron on the left side.
   * Default: `"right"`
   */
  chevronPosition?: ItemAccordionIconPosition
  /**
   * Optional icon for the accordion header (e.g. `fish_medium`).
   */
  icon?: IconIcon
  /**
   * Optional title for the accordion header.
   */
  title?: ReactNode
  id?: string
} & Omit<ItemContentProps, 'title' | 'onChange'>

const ItemAccordionContext = createContext<{
  openState: boolean
  pending?: boolean
  /**
   * If set to `true`, the accordion is visually dimmed and interaction is prevented. Sets `aria-disabled`, removes tabbing, and disables click/keyboard handlers.
   * Default: `false`
   */
  disabled?: boolean
  skeleton?: boolean
  /**
   * When `true`, keeps the accordion content in the DOM when closed. Defaults to `false`.
   * Default: `false`
   */
  keepInDOM?: boolean
  /**
   * When `true`, keeps closed content findable by the browser's find-in-page feature. Defaults to the value of `keepInDOM`.
   */
  openOnFind?: boolean
  /**
   * Placement of the chevron icon. Defaults to `right`. Use `left` to show the chevron on the left side.
   * Default: `"right"`
   */
  chevronPosition?: ItemAccordionIconPosition
  accordionId: string
  /**
   * Optional icon for the accordion header (e.g. `fish_medium`).
   */
  icon?: IconIcon
  /**
   * Optional title for the accordion header.
   */
  title?: ReactNode
  handleToggle: (
    event: ReactMouseEvent<HTMLDivElement, MouseEvent>
  ) => void
  handleBeforeMatch: () => void
}>(undefined)

function ItemAccordion(props: ItemAccordionProps) {
  const {
    className,
    onClick,
    onChange,
    children,
    variant,
    pending,
    disabled,
    skeleton,
    open = false,
    keepInDOM = false,
    openOnFind = keepInDOM,
    chevronPosition = 'right',
    icon,
    title,
    id: idProp,
    ...rest
  } = props

  const [openState, setOpen] = useState(open)
  const accordionId = useId(idProp)
  const inheritedDisabled = useContext(ListContext)?.disabled
  const inheritedSkeleton = useContext(ListContext)?.skeleton
  const appliedDisabled = disabled ?? inheritedDisabled
  const appliedSkeleton = skeleton ?? inheritedSkeleton
  const childArray = Array.isArray(children) ? children : [children]
  const hasExplicitHeader = childArray.some(
    (child) => isValidElement(child) && child.type === AccordionHeader
  )

  useEffect(() => {
    setOpen(open)
  }, [open])

  const handleToggle = useCallback(
    (event: ReactMouseEvent<HTMLDivElement, MouseEvent>) => {
      if (!pending) {
        setOpen((prev) => {
          const next = !prev
          onChange?.({ expanded: next })
          return next
        })
        onClick?.(event)
      }
    },
    [onClick, onChange, pending]
  )

  const handleBeforeMatch = useCallback(() => {
    setOpen(true)
    onChange?.({ expanded: true })
  }, [onChange])

  return (
    <ItemAccordionContext
      value={{
        openState,
        pending,
        disabled: appliedDisabled,
        skeleton: appliedSkeleton,
        keepInDOM,
        openOnFind,
        chevronPosition,
        accordionId,
        icon,
        title,
        handleToggle,
        handleBeforeMatch,
      }}
    >
      <ItemContent
        className={clsx(
          'dnb-list__item__accordion',
          openState && 'dnb-list__item__accordion--open',
          className
        )}
        direction="vertical"
        pending={pending}
        disabled={appliedDisabled}
        skeleton={skeleton}
        variant={variant}
        {...rest}
      >
        {!hasExplicitHeader ? <AccordionHeader /> : null}
        {children}
      </ItemContent>
    </ItemAccordionContext>
  )
}
withComponentMarkers(ItemAccordion, {
  _supportsSpacingProps: true,
})

export type AccordionHeaderProps = {
  /**
   * Fired when the user clicks or activates the accordion header (click or Enter/Space key). In controlled mode (when `open` is provided), use this to update the `open` prop. Receives the native event.
   */
  onClick?: (event: ReactMouseEvent<HTMLDivElement, MouseEvent>) => void
} & ItemContentProps

function AccordionHeader(props: AccordionHeaderProps) {
  const { className, children, onClick, onKeyDown, ...rest } = props
  const accordionContext = useContext(ItemAccordionContext)
  const inheritedSkeleton = useContext(ListContext)?.skeleton
  const skeletonContext = useSkeletonContext(inheritedSkeleton)

  const isSkeleton = accordionContext?.skeleton
  const isInactive =
    accordionContext?.pending || accordionContext?.disabled || isSkeleton

  const handleClick = useCallback(
    (event: ReactMouseEvent<HTMLDivElement, MouseEvent>) => {
      onClick?.(event)

      if (!isInactive && accordionContext) {
        accordionContext.handleToggle(event)
      }
    },
    [onClick, accordionContext, isInactive]
  )

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event)

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        handleClick(
          event as unknown as ReactMouseEvent<HTMLDivElement, MouseEvent>
        )
      }
    },
    [onKeyDown, handleClick]
  )

  if (!accordionContext) {
    warn(
      'List.Item.Accordion.Header should be used inside List.Item.Accordion.'
    )
    return null
  }

  const { chevronPosition, accordionId, openState, icon, title } =
    accordionContext

  const content = (
    <FlexItem
      className={clsx(
        'dnb-list__item__accordion__header',
        chevronPosition === 'left' && 'dnb-list__item--chevron-left',
        inheritedSkeleton && createSkeletonClass('font', true),
        className
      )}
      id={`${accordionId}-header`}
      role="button"
      aria-controls={`${accordionId}-content`}
      aria-expanded={openState}
      aria-disabled={isInactive ? true : undefined}
      tabIndex={isInactive ? -1 : 0}
      onClick={isSkeleton ? undefined : handleClick}
      onKeyDown={isSkeleton ? undefined : handleKeyDown}
      {...rest}
    >
      {chevronPosition === 'left' && <ChevronIcon expanded={openState} />}
      {icon && <ItemIcon>{icon}</ItemIcon>}
      {title !== undefined && <ItemTitle>{title}</ItemTitle>}
      {children}
      {chevronPosition === 'right' && <ChevronIcon expanded={openState} />}
    </FlexItem>
  )

  return <Context value={skeletonContext}>{content}</Context>
}
ItemAccordion.Header = AccordionHeader
withComponentMarkers(AccordionHeader, {
  _supportsSpacingProps: true,
})

function AccordionContent(props: ItemContentProps) {
  const { className, children, ...rest } = props
  const accordionContext = useContext(ItemAccordionContext)
  const inheritedSkeleton = useContext(ListContext)?.skeleton
  const skeletonContext = useSkeletonContext(inheritedSkeleton)

  if (!accordionContext) {
    warn(
      'List.Item.Accordion.Content should be used inside List.Item.Accordion.'
    )
    return null
  }

  const { openState, accordionId, keepInDOM, openOnFind } =
    accordionContext

  const spacingProps = pickSpacingProps(rest)

  const content = (
    <FlexItem
      className={clsx(
        'dnb-list__item__accordion__content',
        inheritedSkeleton && createSkeletonClass('font', true),
        className
      )}
      id={`${accordionId}-content`}
      role="region" // a role is required for aria-labelledby to be valid on this element
      aria-labelledby={`${accordionId}-header`}
      aria-hidden={!openState}
      {...omitSpacingProps(rest)}
    >
      <HeightAnimation
        open={openState}
        keepInDOM={keepInDOM}
        openOnFind={openOnFind}
        onBeforeMatch={() => {
          if (!openState) {
            accordionContext.handleBeforeMatch()
          }
        }}
      >
        <Hr bottom={false} />
        <Space
          className={clsx(
            'dnb-list__item__accordion__inner',
            !spacingProps.innerSpace &&
              'dnb-list__item__accordion__inner--flush'
          )}
          {...spacingProps}
        >
          <DisabledControls disabled={accordionContext.disabled}>
            {children}
          </DisabledControls>
        </Space>
      </HeightAnimation>
    </FlexItem>
  )

  return <Context value={skeletonContext}>{content}</Context>
}
ItemAccordion.Content = AccordionContent
withComponentMarkers(AccordionContent, {
  _supportsSpacingProps: true,
})

export default ItemAccordion
