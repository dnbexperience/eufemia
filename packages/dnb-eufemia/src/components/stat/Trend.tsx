import { isValidElement } from 'react'
import type { HTMLProps, JSX, ReactNode } from 'react'
import { clsx } from 'clsx'
import type { SpacingProps } from '../../shared/types'
import { convertJsxToString, warn } from '../../shared/component-helper'
import type { SkeletonShow } from '../skeleton/Skeleton'
import StatValueContext from './StatValueContext'
import { TextInternal as Text } from './Text'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import { NUMBER_MINUS_SIGN } from '../number-format/utils/constants'

const trendContextValue = {
  useBasisSize: true,
  defaultMainWeight: null,
} as const

type TrendOwnProps = {
  /**
   * Numeric or string value used to resolve the trend sign and tone. When omitted, the value is extracted from `children`.
   */
  value?: number | string
  element?: keyof JSX.IntrinsicElements
  srLabel?: ReactNode
  /**
   * Tone override for state styling.
   */
  tone?: 'positive' | 'negative' | 'neutral'
  /**
   * Applies skeleton loading state to all Stat sub-components.
   */
  skeleton?: SkeletonShow
}

export type TrendProps = Omit<
  HTMLProps<HTMLElement>,
  keyof TrendOwnProps | 'ref'
> &
  TrendOwnProps &
  SpacingProps

function Trend(props: TrendProps) {
  const {
    value,
    children,
    id = null,
    element: Element = 'span',
    className = null,
    style = null,
    srLabel = null,
    tone = null,
    skeleton = null,
    ...rest
  } = props

  const rawValue =
    typeof value !== 'undefined' ? value : getValueFromChildren(children)

  const hasCustomChildren =
    typeof value === 'undefined' &&
    children !== null &&
    children !== undefined &&
    typeof children !== 'string' &&
    typeof children !== 'number'

  const {
    tone: resolvedTone,
    sign,
    displayValue,
  }: {
    /**
     * Tone override for state styling.
     */
    tone: 'positive' | 'negative' | 'neutral'
    sign: '+' | typeof NUMBER_MINUS_SIGN | null
    displayValue: string
  } = resolveTrendValue(rawValue)

  const visibleText = `${sign || ''}${displayValue}`
  const usedTone = tone || resolvedTone
  const srText = srLabel
    ? `${convertJsxToString(srLabel)}${' '}${visibleText}`
    : visibleText

  return (
    <Text
      {...rest}
      id={id}
      element={Element}
      className={clsx(
        'dnb-stat',
        'dnb-stat__trend',
        `dnb-stat__trend--${usedTone}`,
        className
      )}
      style={style}
      skeleton={skeleton}
      textClassName={false}
    >
      {hasCustomChildren && srLabel && (
        <span
          className="dnb-sr-only"
          data-text={convertJsxToString(srLabel)}
        />
      )}
      <StatValueContext value={trendContextValue}>
        <span
          className="dnb-stat__trend-content"
          aria-hidden={hasCustomChildren ? undefined : true}
        >
          {!hasCustomChildren && sign ? (
            <span className="dnb-stat__trend-sign">{sign}</span>
          ) : null}
          <span className="dnb-stat__trend-value">
            {hasCustomChildren ? children : displayValue}
          </span>
        </span>
      </StatValueContext>
      {!hasCustomChildren && (
        <span className="dnb-sr-only" data-text={srText} />
      )}
    </Text>
  )
}

withComponentMarkers(Trend, {
  _supportsSpacingProps: true,
})

function getValueFromChildren(children: ReactNode): number | string {
  if (typeof children === 'string' || typeof children === 'number') {
    return children
  }

  if (isValidElement(children)) {
    const childProps = children.props as {
      /**
       * Numeric or string value used to resolve the trend sign and tone. When omitted, the value is extracted from `children`.
       */
      value?: number | string
      /**
       * Trend value content, e.g. `+12.4%` or `-2.1%`.
       */
      children?: ReactNode
    }

    if (
      typeof childProps?.value === 'number' ||
      typeof childProps?.value === 'string'
    ) {
      return childProps.value
    }

    if (
      typeof childProps?.children === 'string' ||
      typeof childProps?.children === 'number'
    ) {
      return childProps.children
    }
  }

  const text = convertJsxToString(children)
  if (!text) {
    warn(
      'Stat.Trend could not resolve a value from the provided children. Falling back to "0".'
    )
  }

  return text || '0'
}

function resolveTrendValue(value: number | string): {
  /**
   * Tone override for state styling.
   */
  tone: 'positive' | 'negative' | 'neutral'
  sign: '+' | typeof NUMBER_MINUS_SIGN | null
  displayValue: string
} {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return {
        tone: 'neutral' as const,
        sign: null,
        displayValue: '\u2013',
      }
    }

    if (value > 0) {
      return {
        tone: 'positive' as const,
        sign: '+' as const,
        displayValue: String(Math.abs(value)),
      }
    }

    if (value < 0) {
      return {
        tone: 'negative' as const,
        sign: NUMBER_MINUS_SIGN,
        displayValue: String(Math.abs(value)),
      }
    }

    return {
      tone: 'neutral' as const,
      sign: null,
      displayValue: '0',
    }
  }

  const normalized = String(value || '')
  const match = normalized.match(/^([+\-−])\s?(.*)$/)

  if (!match) {
    return {
      tone: 'neutral' as const,
      sign: null,
      displayValue: normalized || '0',
    }
  }

  // Sign-only strings like "-", "+", or "−" have no meaningful value
  if (!match[2]) {
    return {
      tone: 'neutral' as const,
      sign: null,
      displayValue: '0',
    }
  }

  if (match[1] === '+') {
    return {
      tone: 'positive' as const,
      sign: '+' as const,
      displayValue: match[2],
    }
  }

  return {
    tone: 'negative' as const,
    sign: NUMBER_MINUS_SIGN,
    displayValue: match[2],
  }
}

export default Trend
