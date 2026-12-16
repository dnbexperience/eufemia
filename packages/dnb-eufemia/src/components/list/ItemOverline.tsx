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

/**
 * Props for List.Cell.Title.Overline (ItemOverline).
 * Secondary line above the main row; pairs with List.Cell.Title.Subline (below title).
 */
export type ItemOverlineProps = FlexItemProps & {
  /**
   * Font size of the overline content. Defaults to `x-small`.
   * Default: `"x-small"`
   */
  fontSize?: 'basis' | 'small' | 'x-small'
  /**
   * Font weight of the overline content. Defaults to `medium`.
   * Default: `"medium"`
   */
  fontWeight?: 'regular' | 'medium'
  /**
   * When `true`, applies skeleton font styling to all child items inside the scroll view. Propagated via context so nested `List.Container` and items inherit it.
   */
  skeleton?: SkeletonShow
}

function ItemOverline({
  className,
  fontSize = 'x-small',
  fontWeight = 'medium',
  skeleton,
  children,
  ...rest
}: ItemOverlineProps) {
  const inheritedSkeleton = useContext(ListContext)?.skeleton
  const appliedSkeleton = skeleton ?? inheritedSkeleton
  const skeletonContext = useSkeletonContext(appliedSkeleton)

  const content = (
    <FlexItem
      className={clsx(
        'dnb-list__item__overline',
        fontSize && `dnb-t__size--${fontSize}`,
        fontSize && `dnb-t__line-height--${fontSize}`,
        fontWeight === 'medium' && 'dnb-t__weight--medium',
        appliedSkeleton && createSkeletonClass('font', true),
        className
      )}
      {...rest}
    >
      <span className="dnb-list__item__overline__text">{children}</span>
    </FlexItem>
  )

  return <Context value={skeletonContext}>{content}</Context>
}
withComponentMarkers(ItemOverline, {
  _supportsSpacingProps: true,
})

export default ItemOverline
