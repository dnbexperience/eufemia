import { useContext } from 'react'
import type { HTMLProps, JSX, ReactNode } from 'react'
import { clsx } from 'clsx'
import type { NumberFormatProps } from '../number-format/NumberFormatBase'
import useNumberFormatWithParts from '../number-format/useNumberFormatWithParts'
import {
  formatCurrency,
  formatPercent,
  formatNumber,
} from '../number-format/utils'
import type {
  TypographySize,
  TypographyWeight,
} from '../../elements/typography/Typography'
import { getHeadingLineHeightSize } from '../../elements/typography/Typography'
import type { SpacingProps } from '../../shared/types'
import { convertJsxToString } from '../../shared/component-helper'
import StatValueContext from './StatValueContext'
import useStatSkeleton from './useStatSkeleton'
import { TextInternal as Text } from './Text'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import AnimatedNumber from '../number-format/AnimatedNumber'
import hasRtlText from '../../fragments/animated-digits/hasRtlText'

type AmountOwnProps = Omit<
  NumberFormatProps,
  | 'children'
  | 'currency'
  | 'currencyDisplay'
  | 'currencyPosition'
  | 'decimals'
  | 'element'
> & {
  children?: string | number
  element?: keyof JSX.IntrinsicElements
  /**
   * Currency code (ISO 4217) or `true` to use `NOK`. Defaults to `true` when using `Stat.Currency`.
   */
  currency?: NumberFormatProps['currency']
  currencyDisplay?: NumberFormatProps['currencyDisplay']
  /**
   * Use either `before` or `after` to change/define the position of the currency. Defaults to `auto` (Browser API defaults, but with an exception: if the locale ends with `no`, `nb` or `nn`, such as `nb-NO`, use after as the default position). When `currencyPosition` is not set, and `signDisplay` is `always` or `suffix` starts with `/`, the currency is placed after the amount.
   */
  currencyPosition?: NumberFormatProps['currencyPosition']
  /**
   * Set a number to define the number of decimals. Like `decimals={0}` will ensure that decimals are simply not shown. Defaults to `0`.
   */
  decimals?: NumberFormatProps['decimals']
  /**
   * Typography size fallback used for both main and auxiliary content. Use `inherit` to match the font size and line height of the parent element. `mainSize` and `auxiliarySize` override this value. If omitted, default is `large` (`basis` when nested inside `Stat.Trend` or `Stat.Info`, unless any size prop is set).
   */
  fontSize?: TypographySize | 'inherit'
  /**
   * Typography size for the main content. When omitted, it falls back to `fontSize` if provided.
   */
  mainSize?: TypographySize
  /**
   * Typography weight for the amount and its sign. Use `inherit` to match the parent element's weight. Defaults to `medium` (`regular` inside `Stat.Info`).
   */
  mainWeight?: TypographyWeight | 'inherit'
  /**
   * Typography size for secondary content like currency sign and affixes (`prefix` and `suffix`). When omitted, it falls back to `fontSize` if provided.
   */
  auxiliarySize?: TypographySize
  /**
   * Typography weight for secondary content like the currency symbol and affixes. If omitted, it inherits the parent element's weight, except when `mainWeight` is omitted and both parts resolve to the same size, in which case `medium` is used.
   */
  auxiliaryWeight?: TypographyWeight
  /**
   * If `true`, text color follows a signed child value when possible. You can also pass a number directly to control the tone for custom content.
   * Default: `false`
   */
  colorizeBySign?: boolean
  /** Formats the value as a percentage. */
  percent?: boolean
}

export type AmountProps = Omit<
  HTMLProps<HTMLElement>,
  keyof AmountOwnProps | 'ref'
> &
  AmountOwnProps &
  SpacingProps

function getSizeClasses(size: NonNullable<AmountOwnProps['fontSize']>) {
  if (size === 'inherit') {
    return undefined
  }

  return `dnb-t__size--${size} dnb-t__line-height--${getHeadingLineHeightSize(size)}`
}

const renderAffix = (
  resolved: NumberFormatProps['prefix'] | NumberFormatProps['suffix'],
  className: string
) => {
  if (typeof resolved === 'function') {
    resolved = resolved()
  }

  return <span className={className}>{resolved as ReactNode}</span>
}

function AmountBase(props: AmountProps) {
  const {
    element: Element = 'span',
    value,
    children,
    currency = false,
    currencyDisplay = null,
    currencyPosition = 'auto',
    locale = null,
    className = null,
    prefix = null,
    suffix = null,
    srLabel = null,
    fontSize = null,
    mainSize = null,
    mainWeight,
    auxiliarySize = null,
    auxiliaryWeight = null,
    colorizeBySign = false,
    id = null,
    style = null,
    lang = null,
    decimals = 0,
    rounding = null,
    signDisplay = null,
    skeleton = null,
    options = null,
    compact = null,
    percent = null,
    animate = false,
    ...rest
  } = props
  const { context, hasSkeleton } = useStatSkeleton(skeleton)
  const { useBasisSize, defaultMainWeight } = useContext(StatValueContext)
  const resolvedLocale =
    locale ?? (context?.NumberFormat?.locale as string) ?? context?.locale

  const rawValue =
    typeof value !== 'undefined'
      ? value
      : typeof children === 'string' || typeof children === 'number'
        ? children
        : null

  const isCurrency = currency === true || typeof currency === 'string'
  const suffixStartsWithSlash =
    typeof suffix === 'string' && suffix.startsWith('/')
  const forceCurrencyAfterAmount =
    isCurrency &&
    currencyPosition === 'auto' &&
    (suffixStartsWithSlash || signDisplay === 'always')
  const resolvedCurrencyPosition = forceCurrencyAfterAmount
    ? 'after'
    : currencyPosition === 'auto'
      ? null
      : currencyPosition
  const formatter = percent
    ? formatPercent
    : isCurrency
      ? formatCurrency
      : formatNumber

  const formatted = useNumberFormatWithParts(rawValue, formatter, {
    locale: resolvedLocale,
    currency: isCurrency ? currency : false,
    currencyDisplay,
    currencyPosition: resolvedCurrencyPosition,
    compact,
    decimals,
    rounding,
    signDisplay,
    options,
  })

  const parts = formatted.parts
  const shouldAnimate =
    animate && !hasSkeleton && !hasRtlText(formatted.number)
  const omitCurrencySpacing =
    isCurrency && currencyPosition === 'auto' && signDisplay === 'always'
  const isNegativeZero = Object.is(Number(rawValue), -0)
  const renderSign =
    signDisplay === 'always' && parts.sign
      ? isNegativeZero && parts.sign === '+'
        ? '\u2212'
        : parts.sign
      : null
  const spaceAfterSign = renderSign === '-' || renderSign === '−'
  const renderedAmount = renderSign ? parts.number : parts.signedNumber

  const hasCurrency = Boolean(parts.currency)
  const renderCurrencyBefore = parts.currencyPosition === 'before'
  const hasExplicitSizeProps =
    mainSize !== null || auxiliarySize !== null || fontSize !== null
  const defaultFontSize =
    useBasisSize && !hasExplicitSizeProps ? 'basis' : 'large'
  const resolvedMainSize = mainSize ?? fontSize ?? defaultFontSize
  const resolvedAuxiliarySize =
    auxiliarySize ?? fontSize ?? defaultFontSize
  const mainSizeClasses = getSizeClasses(resolvedMainSize)
  const auxiliarySizeClasses = getSizeClasses(resolvedAuxiliarySize)
  const resolvedMainWeight = mainWeight ?? defaultMainWeight ?? 'medium'
  const mainWeightClass =
    resolvedMainWeight !== 'inherit' &&
    `dnb-t__weight--${resolvedMainWeight}`
  const resolvedAuxWeight =
    auxiliaryWeight ??
    (typeof mainWeight === 'undefined' &&
    resolvedMainSize === resolvedAuxiliarySize
      ? 'medium'
      : null)
  const numericValue =
    rawValue === null || rawValue === '' ? NaN : Number(rawValue)
  const animationFormat = animate
    ? JSON.stringify([
        formatted.locale,
        currency,
        currencyDisplay,
        currencyPosition,
        percent,
        decimals,
        rounding,
        signDisplay,
        compact,
        options,
      ])
    : ''

  const currencyClass = clsx(
    'dnb-stat__currency',
    auxiliarySizeClasses,
    resolvedAuxWeight && `dnb-t__weight--${resolvedAuxWeight}`
  )
  const amountClass = clsx(
    'dnb-stat__amount',
    mainSizeClasses,
    mainWeightClass
  )
  const percentClass = clsx(
    'dnb-stat__percent',
    auxiliarySizeClasses,
    resolvedAuxWeight && `dnb-t__weight--${resolvedAuxWeight}`
  )

  let content = (
    <>
      {renderSign && (
        <>
          <span
            className={clsx(
              'dnb-stat__sign',
              mainSizeClasses,
              mainWeightClass
            )}
          >
            {renderSign}
          </span>
          {spaceAfterSign ? ' ' : null}
        </>
      )}
      {hasCurrency && renderCurrencyBefore && (
        <>
          <span className={currencyClass}>{parts.currency}</span>
          {parts.spaceAfterCurrency && !omitCurrencySpacing ? ' ' : null}
        </>
      )}
      <span className={amountClass}>
        {shouldAnimate ? (
          <AnimatedNumber
            key={animationFormat}
            value={renderedAmount}
            numericValue={numericValue}
            reserveWidth={
              typeof animate === 'object'
                ? animate.reserveWidth
                : undefined
            }
          />
        ) : (
          renderedAmount
        )}
      </span>
      {parts.percent && (
        <>
          {parts.percentSpacing}
          <span className={percentClass}>{parts.percent}</span>
        </>
      )}
      {hasCurrency && !renderCurrencyBefore && (
        <>
          {parts.spaceBeforeCurrency && !omitCurrencySpacing ? ' ' : null}
          <span className={currencyClass}>{parts.currency}</span>
        </>
      )}
    </>
  )

  let aria = formatted.aria

  if (
    isNegativeZero &&
    signDisplay === 'always' &&
    typeof aria === 'string'
  ) {
    aria = aria.replace(/^\+/, '\u2212')
  }

  if (prefix) {
    const prefixElement = renderAffix(
      prefix,
      clsx(
        'dnb-stat__prefix',
        auxiliarySizeClasses,
        resolvedAuxWeight && `dnb-t__weight--${resolvedAuxWeight}`
      )
    )
    content = (
      <>
        {prefixElement}
        {'\u00A0'}
        {content}
      </>
    )
    aria = `${convertJsxToString(prefixElement)} ${aria}`
  }

  if (suffix) {
    const suffixElement = renderAffix(
      suffix,
      clsx(
        'dnb-stat__suffix',
        auxiliarySizeClasses,
        resolvedAuxWeight && `dnb-t__weight--${resolvedAuxWeight}`
      )
    )
    const suffixSpace = suffixStartsWithSlash ? '' : '\u00A0'
    content = (
      <>
        {content}
        {suffixSpace}
        {suffixElement}
      </>
    )
    aria = `${aria}${suffixStartsWithSlash ? '' : ' '}${convertJsxToString(suffixElement)}`
  }

  const srText = srLabel
    ? `${convertJsxToString(srLabel)}${' '}${aria}`
    : aria

  return (
    <Text
      {...rest}
      id={id}
      element={Element}
      className={clsx('dnb-stat', className)}
      colorizeBySign={colorizeBySign ? numericValue : false}
      style={style}
      lang={lang || resolvedLocale || formatted.locale}
      skeleton={skeleton}
      textClassName={false}
    >
      <span
        className={clsx(
          'dnb-stat__content',
          (resolvedMainSize === 'inherit' ||
            resolvedAuxiliarySize === 'inherit') &&
            'dnb-stat__content--inherit-line-height'
        )}
        aria-hidden
        dir={shouldAnimate ? 'ltr' : undefined}
      >
        {content}
      </span>
      {/* Used for VoiceOver and NVDA when navigating with arrow keys */}
      <span className="dnb-sr-only" data-text={srText} />
    </Text>
  )
}

withComponentMarkers(AmountBase, {
  _supportsSpacingProps: true,
})

export { AmountBase }
export default AmountBase
