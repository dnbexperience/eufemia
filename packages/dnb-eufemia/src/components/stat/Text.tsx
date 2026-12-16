import { useMemo } from 'react'
import type { ElementType, HTMLProps, ReactNode } from 'react'
import { clsx } from 'clsx'
import { useSpacing } from '../space/SpacingUtils'
import type {
  TypographySize,
  TypographyWeight,
} from '../../elements/typography/Typography'
import { getHeadingLineHeightSize } from '../../elements/typography/Typography'
import type { SpacingProps } from '../../shared/types'
import {
  convertJsxToString,
  validateDOMAttributes,
} from '../../shared/component-helper'
import type { SkeletonShow } from '../skeleton/Skeleton'
import useStatSkeleton from './useStatSkeleton'
import type { SkeletonMethods } from '../skeleton/SkeletonHelper'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import Context from '../../shared/Context'

type TextOwnProps = {
  /** @internal Not documented – used by internal sub-components only. */
  element?: ElementType
  srLabel?: ReactNode
  /**
   * Typography size for the label. Line-height is derived from the shared heading/text scale.
   * Default: `"basis"`
   */
  fontSize?: TypographySize
  /**
   * Typography weight for the text content.
   */
  fontWeight?: TypographyWeight
  /**
   * If `true`, text color follows a signed child value when possible. You can also pass a number directly to control the tone for custom content.
   * Default: `false`
   */
  colorizeBySign?: boolean | number
  /**
   * Applies skeleton loading state to all Stat sub-components.
   */
  skeleton?: SkeletonShow
}

export type TextProps = Omit<
  HTMLProps<HTMLElement>,
  keyof TextOwnProps | 'ref'
> &
  TextOwnProps &
  SpacingProps

/** @internal */
export type TextInternalProps = TextProps & {
  textClassName?: string | false
  skeletonMethod?: SkeletonMethods
}

function TextInternal(props: TextInternalProps) {
  const {
    children,
    element: Element = 'span',
    className = null,
    style = null,
    srLabel = null,
    fontSize = null,
    fontWeight,
    colorizeBySign = false,
    skeleton = null,
    skeletonMethod = 'font',
    textClassName = 'dnb-stat__text',
    ...rest
  } = props

  const { hasSkeleton, context, skeletonClass, applySkeletonAttributes } =
    useStatSkeleton(skeleton, skeletonMethod)

  // Pass the skeleton state on to the controls inside
  const skeletonContext = useMemo(
    () => ({ ...context, skeleton: hasSkeleton }),
    [context, hasSkeleton]
  )

  const resolvedSignTone = resolveSignTone(colorizeBySign, children)
  const textValue = convertJsxToString(children)
  const srText = srLabel
    ? `${convertJsxToString(srLabel)}${' '}${textValue}`
    : textValue
  // A span has no role, so screen readers can ignore an aria-label on it
  const ariaLabel = srLabel ? undefined : rest['aria-label']

  const attributes = validateDOMAttributes(
    props,
    useSpacing(props, {
      ...rest,
      'aria-label': ariaLabel,
      style,
      className: clsx(
        // "dnb-stat" shows the screen reader text from "data-text"
        srLabel && 'dnb-stat',
        textClassName,
        textClassName && fontSize && `dnb-t__size--${fontSize}`,
        textClassName &&
          fontSize &&
          `dnb-t__line-height--${getHeadingLineHeightSize(fontSize)}`,
        textClassName && fontWeight && `dnb-t__weight--${fontWeight}`,
        resolvedSignTone && `dnb-stat--tone-${resolvedSignTone}`,
        skeletonClass,
        className
      ),
    })
  )

  applySkeletonAttributes(attributes)

  return (
    <Context value={skeletonContext}>
      <Element {...attributes}>
        {srLabel ? (
          <>
            <span aria-hidden>{children}</span>
            {/* Used for VoiceOver and NVDA when navigating with arrow keys */}
            <span className="dnb-sr-only" data-text={srText} />
          </>
        ) : (
          children
        )}
      </Element>
    </Context>
  )
}

withComponentMarkers(TextInternal, {
  _supportsSpacingProps: true,
})

function Text(props: TextProps) {
  return <TextInternal {...props} />
}

withComponentMarkers(Text, {
  _supportsSpacingProps: true,
})

function resolveSignTone(
  colorizeBySign: TextProps['colorizeBySign'],
  children: ReactNode
): 'positive' | 'negative' | null {
  if (colorizeBySign === false || colorizeBySign === null) {
    return null
  }

  const value =
    typeof colorizeBySign === 'number'
      ? colorizeBySign
      : getValueFromChildren(children)

  if (typeof value === 'number') {
    if (value > 0) {
      return 'positive'
    }

    if (value < 0 || Object.is(value, -0)) {
      return 'negative'
    }

    return null
  }

  const normalized = String(value || '').trim()
  const match = normalized.match(/^([+\-−])/)

  if (match?.[1] === '+') {
    return 'positive'
  }

  if (match?.[1] === '-' || match?.[1] === '−') {
    return 'negative'
  }

  const numericValue = Number(normalized)

  if (numericValue > 0) {
    return 'positive'
  }

  if (numericValue < 0 || Object.is(numericValue, -0)) {
    return 'negative'
  }

  return null
}

function getValueFromChildren(children: ReactNode) {
  if (typeof children === 'string' || typeof children === 'number') {
    return children
  }

  return convertJsxToString(children)
}

export { TextInternal }
export default Text
