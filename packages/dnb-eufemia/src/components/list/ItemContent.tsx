import { useContext, useMemo } from 'react'
import { clsx } from 'clsx'
import type {
  ListContextValue,
  ListSize,
  ListVariant,
} from './ListContext'
import { ListContext } from './ListContext'
import type { FlexContainerAllProps as FlexProps } from '../flex/Container'
import FlexContainer from '../flex/Container'
import { createSkeletonClass } from '../skeleton/SkeletonHelper'
import type { SkeletonShow } from '../Skeleton'
import type { DynamicElement } from '../../shared/types'
import Context from '../../shared/Context'
import useSkeletonContext from './useSkeletonContext'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

export type ItemContentProps = {
  id?: string
  variant?: ListVariant
  /**
   * Use `small` for compact rows with less vertical padding and smaller corners. Text size stays unchanged, and rows grow to fit their content. Nested containers default to the regular size. Individual items can override their container size.
   */
  size?: ListSize
  selected?: boolean
  pending?: boolean
  disabled?: boolean
  skeleton?: SkeletonShow
  /**
   * Define the HTML element used for the row. Defaults to `li` for correct list semantics. Use an element that is valid inside the surrounding markup when the row is rendered inside markup that already provides the list item. For example, use `span` for a `Dropdown` or `Autocomplete` option.
   * Default: `'li'`
   */
  element?: DynamicElement
} & Omit<FlexProps, 'element'>

function ItemContent(props: ItemContentProps) {
  const {
    className,
    children,
    variant,
    size,
    selected,
    pending,
    disabled,
    skeleton,
    element = 'li',
    ...rest
  } = props
  const listContext = useContext(ListContext)
  const inheritedSize = listContext?.size
  const appliedSize = size ?? inheritedSize
  const inheritedVariant = listContext?.variant
  const inheritedSkeleton = listContext?.skeleton
  const inheritedDisabled = listContext?.disabled
  const appliedVariant = variant ?? inheritedVariant
  const appliedSkeleton = skeleton ?? inheritedSkeleton
  const skeletonContext = useSkeletonContext(appliedSkeleton)

  // The cells of the item inherit its skeleton, also false
  const itemListContext = useMemo(
    () =>
      skeleton === undefined || !listContext
        ? listContext
        : ({ ...listContext, skeleton } as ListContextValue),
    [listContext, skeleton]
  )
  const appliedDisabled = disabled ?? inheritedDisabled

  const content = (
    <FlexContainer
      element={element}
      direction="horizontal"
      justify="space-between"
      wrap={false}
      gap={false}
      className={clsx(
        'dnb-list__item',
        'dnb-t__size--basis',
        appliedVariant && `dnb-list--variant-${appliedVariant}`,
        appliedSize && `dnb-list--size-${appliedSize}`,
        selected !== undefined && 'dnb-list__item--selection',
        selected && 'dnb-list__item--selected',
        pending && 'dnb-list__item--pending',
        appliedDisabled && 'dnb-list__item--disabled',
        appliedSkeleton && createSkeletonClass('font', true),
        className
      )}
      {...rest}
    >
      {children}
      {pending && <Pending />}
    </FlexContainer>
  )

  return (
    <ListContext value={itemListContext}>
      <Context value={skeletonContext}>{content}</Context>
    </ListContext>
  )
}
withComponentMarkers(ItemContent, {
  _supportsSpacingProps: true,
})

export default ItemContent

function Pending() {
  return <div className="dnb-list__item__pending" />
}
// To ensure it gets not wrapped by Flex, we pretend it supports spacing props
withComponentMarkers(Pending, {
  _supportsSpacingProps: true,
})
