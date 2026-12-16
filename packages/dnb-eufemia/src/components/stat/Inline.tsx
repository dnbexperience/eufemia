import { useContext, useMemo } from 'react'
import type { HTMLProps } from 'react'
import { clsx } from 'clsx'
import Flex from '../flex/Flex'
import type { HorizontalProps as FlexHorizontalProps } from '../flex/Horizontal'
import type { SkeletonShow } from '../skeleton/Skeleton'
import { warn } from '../../shared/component-helper'
import StatRootContext from './StatRootContext'
import useStatSkeleton from './useStatSkeleton'
import Context from '../../shared/Context'
import SharedStateScope from '../../shared/helpers/SharedStateScope'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

export type InlineProps = Omit<FlexHorizontalProps, 'layoutEngine'> & {
  /**
   * The `id` of the inline container element.
   */
  id?: string
  /**
   * Select the internal Flex layout engine. Defaults to `css`. Use `legacy` as a temporary compatibility fallback for custom integrations that depend on the previous wrapper-based layout.
   * Default: `'css'`
   */
  layoutEngine?: FlexHorizontalProps['layoutEngine']
  /**
   * Applies skeleton state to the inline container.
   */
  skeleton?: SkeletonShow
}

function Inline({
  children,
  className = null,
  gap = 'x-small',
  align = 'center',
  layoutEngine = 'css',
  skeleton = null,
  ...rest
}: InlineProps) {
  const { inRoot } = useContext(StatRootContext)
  const { hasSkeleton, context, skeletonClass, applySkeletonAttributes } =
    useStatSkeleton(skeleton)

  // Pass the skeleton state on to the content inside
  const skeletonContext = useMemo(
    () => ({ ...context, skeleton: hasSkeleton }),
    [context, hasSkeleton]
  )

  if (!inRoot) {
    warn('Stat.Inline should be used inside Stat.Root')
  }

  const attributes: Record<string, unknown> = {}
  applySkeletonAttributes(attributes as HTMLProps<HTMLElement>)

  return (
    <StatRootContext value={{ inRoot, skeleton: hasSkeleton }}>
      <Context value={skeletonContext}>
        <SharedStateScope>
          <Flex.Horizontal
            {...rest}
            {...attributes}
            layoutEngine={layoutEngine}
            gap={gap}
            align={align}
            className={clsx(
              'dnb-stat',
              'dnb-stat__inline',
              skeletonClass,
              className
            )}
          >
            {children}
          </Flex.Horizontal>
        </SharedStateScope>
      </Context>
    </StatRootContext>
  )
}

withComponentMarkers(Inline, {
  _supportsSpacingProps: true,
})

export default Inline
