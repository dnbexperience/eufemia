import { useContext, useMemo } from 'react'
import type { ElementType, HTMLProps } from 'react'
import { clsx } from 'clsx'
import { useSpacing } from '../space/SpacingUtils'
import type { SpacingProps } from '../../shared/types'
import type {
  TypographySize,
  TypographyWeight,
} from '../../elements/typography/Typography'
import { getHeadingLineHeightSize } from '../../elements/typography/Typography'
import { validateDOMAttributes, warn } from '../../shared/component-helper'
import type { SkeletonShow } from '../skeleton/Skeleton'
import StatRootContext from './StatRootContext'
import useStatSkeleton from './useStatSkeleton'
import Context from '../../shared/Context'
import SharedStateScope from '../../shared/helpers/SharedStateScope'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

type LabelOwnProps = {
  /**
   * Define the HTML element of the component. Defaults to `dt` inside `Stat.Root`, and to `span` otherwise.
   */
  element?: ElementType
  /**
   * If `true`, hides the label visually while keeping it available for screen readers.
   * Default: `false`
   */
  srOnly?: boolean
  /**
   * Typography size for the label. Line-height is derived from the shared heading/text scale.
   * Default: `"basis"`
   */
  fontSize?: TypographySize
  /**
   * Typography weight for the label.
   * Default: `"regular"`
   */
  fontWeight?: TypographyWeight
  /**
   * Label color style variant.
   * Default: `"plain"`
   */
  variant?: 'plain' | 'subtle'
  /**
   * Applies skeleton loading state.
   */
  skeleton?: SkeletonShow
}

export type LabelProps = Omit<
  HTMLProps<HTMLElement>,
  keyof LabelOwnProps | 'ref'
> &
  LabelOwnProps &
  SpacingProps

function Label(props: LabelProps) {
  const { inRoot, skeleton: rootSkeleton } = useContext(StatRootContext)

  const {
    children,
    element: elementProp,
    className = null,
    srOnly = false,
    fontSize = 'basis',
    fontWeight = 'regular',
    variant = 'plain',
    skeleton = null,
    style = null,
    ...rest
  } = props

  const Element = elementProp ?? (inRoot ? 'dt' : 'span')

  const { hasSkeleton, context, skeletonClass, applySkeletonAttributes } =
    useStatSkeleton(skeleton)

  // Pass the skeleton state on to the content inside
  const skeletonContext = useMemo(
    () => ({ ...context, skeleton: hasSkeleton }),
    [context, hasSkeleton]
  )

  // Only override the root skeleton context if this Label has an
  // explicit skeleton prop — otherwise, let the root value propagate.
  const childSkeleton =
    skeleton !== null && skeleton !== undefined
      ? hasSkeleton
      : rootSkeleton
  const resolvedLineHeight = getHeadingLineHeightSize(fontSize)

  if (!inRoot) {
    warn('Stat.Label should be used inside Stat.Root')
  }

  const attributes = validateDOMAttributes(
    props,
    useSpacing(props, {
      ...rest,
      style,
      className: clsx(
        'dnb-stat',
        'dnb-stat__label',
        `dnb-stat__label--${variant}`,
        srOnly && 'dnb-sr-only',
        `dnb-t__size--${fontSize}`,
        `dnb-t__line-height--${resolvedLineHeight}`,
        `dnb-t__weight--${fontWeight}`,
        skeletonClass,
        className
      ),
    })
  )

  applySkeletonAttributes(attributes)

  return (
    <StatRootContext value={{ inRoot, skeleton: childSkeleton }}>
      <Context value={skeletonContext}>
        <SharedStateScope>
          <Element {...attributes}>{children}</Element>
        </SharedStateScope>
      </Context>
    </StatRootContext>
  )
}

Label._statRole = 'label'
withComponentMarkers(Label, {
  _supportsSpacingProps: true,
})

export default Label
