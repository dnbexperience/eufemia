import { useContext } from 'react'
import { clsx } from 'clsx'
import type { FlexItemAllProps as FlexItemProps } from '../flex/Item'
import FlexItem from '../flex/Item'
import { ListContext } from './ListContext'
import { createSkeletonClass } from '../skeleton/SkeletonHelper'
import type { SkeletonShow } from '../Skeleton'
import Context from '../../shared/Context'
import useSkeletonContext from './useSkeletonContext'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

export type ItemSublineVariant = 'description'

/**
 * Props for List.Cell.Title.Subline (ItemSubline).
 * Secondary line under the title; pairs with List.Cell.Title.Overline (above the row).
 */
export type ItemSublineProps = FlexItemProps & {
  /**
   * Visual variant. Use `description` for smaller, muted text style.
   */
  variant?: ItemSublineVariant
  /**
   * Font size of the subline content. Defaults to `small`. When `variant="description"`, defaults to `x-small`.
   * Default: `"small"`
   */
  fontSize?: 'basis' | 'small' | 'x-small'
  /**
   * Font weight of the subline content. Defaults to `regular`.
   * Default: `"regular"`
   */
  fontWeight?: 'regular' | 'medium'
  /**
   * When `true`, applies skeleton font styling to all child items inside the scroll view. Propagated via context so nested `List.Container` and items inherit it.
   */
  skeleton?: SkeletonShow
}

function ItemSubline({
  className,
  variant,
  fontSize = 'small',
  fontWeight = 'regular',
  skeleton,
  children,
  ...rest
}: ItemSublineProps) {
  const inheritedSkeleton = useContext(ListContext)?.skeleton
  const appliedSkeleton = skeleton ?? inheritedSkeleton
  const skeletonContext = useSkeletonContext(appliedSkeleton)

  const content = (
    <FlexItem
      className={clsx(
        'dnb-list__item__subline',
        variant && `dnb-list__item__subline--${variant}`,
        fontSize && `dnb-t__size--${fontSize}`,
        fontSize && `dnb-t__line-height--${fontSize}`,
        fontWeight === 'medium' && 'dnb-t__weight--medium',
        appliedSkeleton && createSkeletonClass('font', true),
        className
      )}
      {...rest}
    >
      <span className="dnb-list__item__subline__text">{children}</span>
    </FlexItem>
  )

  return <Context value={skeletonContext}>{content}</Context>
}
withComponentMarkers(ItemSubline, {
  _supportsSpacingProps: true,
})

export default ItemSubline
