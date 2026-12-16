import { useContext, useMemo } from 'react'
import type { ElementType, HTMLProps } from 'react'
import { clsx } from 'clsx'
import { useSpacing } from '../space/SpacingUtils'
import type { SpacingProps } from '../../shared/types'
import { validateDOMAttributes, warn } from '../../shared/component-helper'
import type { SkeletonShow } from '../skeleton/Skeleton'
import StatRootContext from './StatRootContext'
import useStatSkeleton from './useStatSkeleton'
import Context from '../../shared/Context'
import SharedStateScope from '../../shared/helpers/SharedStateScope'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

type ContentOwnProps = {
  /**
   * Define the HTML element of the component. Defaults to `dd` inside `Stat.Root`, and to `span` otherwise.
   */
  element?: ElementType
  /**
   * Layout direction for the content items.
   * Default: `"horizontal"`
   */
  direction?: 'horizontal' | 'vertical'
  /**
   * Applies skeleton loading state.
   */
  skeleton?: SkeletonShow
}

export type ContentProps = Omit<
  HTMLProps<HTMLElement>,
  keyof ContentOwnProps | 'ref'
> &
  ContentOwnProps &
  SpacingProps

function Content(props: ContentProps) {
  const { inRoot } = useContext(StatRootContext)

  const {
    children,
    className = null,
    style = null,
    element: elementProp,
    direction = 'horizontal',
    skeleton = null,
    ...rest
  } = props

  const Element = elementProp ?? (inRoot ? 'dd' : 'span')

  const { hasSkeleton, context, skeletonClass, applySkeletonAttributes } =
    useStatSkeleton(skeleton)

  // Pass the skeleton state on to the content inside
  const skeletonContext = useMemo(
    () => ({ ...context, skeleton: hasSkeleton }),
    [context, hasSkeleton]
  )

  if (!inRoot) {
    warn('Stat.Content should be used inside Stat.Root')
  }

  const attributes = validateDOMAttributes(
    props,
    useSpacing(props, {
      ...rest,
      style,
      className: clsx(
        'dnb-stat',
        'dnb-stat__content-item',
        `dnb-stat__content-item--${direction}`,
        skeletonClass,
        className
      ),
    })
  )

  applySkeletonAttributes(attributes)

  return (
    <StatRootContext value={{ inRoot, skeleton: hasSkeleton }}>
      <Context value={skeletonContext}>
        <SharedStateScope>
          <Element {...attributes}>{children}</Element>
        </SharedStateScope>
      </Context>
    </StatRootContext>
  )
}

Content._statRole = 'content'
withComponentMarkers(Content, {
  _supportsSpacingProps: true,
})

export default Content
