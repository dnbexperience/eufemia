/**
 * Types for NumberFormatBase
 *
 */

import type { CSSProperties, HTMLProps, ReactNode } from 'react'
import type {
  NumberFormatCurrencyPosition as NumberFormatCurrencyPositionBase,
  NumberFormatOptions,
  NumberFormatValue,
} from './utils'
import type { NumberFormatInternalProps } from './internal-types'
import type { SpacingProps } from '../../shared/types'
import type { SkeletonShow } from '../Skeleton'

export type NumberFormatPrefix = ReactNode | (() => ReactNode)

export type NumberFormatSuffix = ReactNode | (() => ReactNode)

export type NumberFormatCurrency = string | boolean

export type NumberFormatCurrencyPosition =
  | 'auto'
  | NumberFormatCurrencyPositionBase

export type NumberFormatCompact = 'short' | 'long' | boolean

export type NumberFormatLink = 'tel' | 'sms'

export type NumberFormatSignDisplay =
  | 'auto'
  | 'always'
  | 'exceptZero'
  | 'negative'
  | 'never'

export type NumberFormatDecimals = number

export type NumberFormatElement = string

export type NumberFormatTooltip = string | (() => ReactNode) | ReactNode

export type NumberFormatChildren = ReactNode | (() => ReactNode)

export type NumberFormatProps = {
  /**
   * Used to create the `id` of the tooltip. Defaults to a random id.
   */
  id?: string
  /**
   * A number or a string containing a number.
   */
  value?: NumberFormatValue
  /**
   * Use a [2 Letter Language Code](https://www.sitepoint.com/iso-2-letter-language-codes/) or an extended code such as `nb-NO`. Use `auto` to detect the locale from the browser (`navigator.language`). Defaults to the `locale` of the Provider, which is `nb-NO` by default.
   */
  locale?: string
  /**
   * Add a string or React component before the number, including white space.
   */
  prefix?: NumberFormatPrefix
  /**
   * Appends a string or React component after the number, including white space. When the suffix is a string starting with `/`, no space is added (e.g. `suffix="/mnd"` renders "123/mnd").
   */
  suffix?: NumberFormatSuffix
  /**
   * Currency code (ISO 4217) or `true` to use the `currency` of the Provider, which is `NOK` by default. Defaults to `true` when using `NumberFormat.Currency`. Uses two decimals by default.
   */
  currency?: NumberFormatCurrency
  /**
   * Use either empty/false to hide the sign/name or use `code` (NOK), `name` (kroner), `symbol` (kr) or `narrowSymbol` (for a shorter symbol variant). Defaults to `narrowSymbol` when the locale is `no` else we default to `code`.
   */
  currencyDisplay?:
    | 'code'
    | 'name'
    | 'symbol'
    | 'narrowSymbol'
    | ''
    | false
  /**
   * Use either `before` or `after` to change/define the position of the currency. Defaults to `auto` (Browser API defaults, but with an exception: if the locale ends with `no`, `nb` or `nn`, such as `nb-NO`, use after as the default position). When `currencyDisplay` is `code` and `currencyPosition` is not set, defaults to `before`.
   */
  currencyPosition?: NumberFormatCurrencyPosition
  /**
   * Shortens any number or currency including an abbreviation. Available on both `NumberFormat.Number` and `NumberFormat.Currency`. It gives you zero decimal by default `decimals={0}`. Use either `short` or `long`. If `true` is given, locales that end with `no`, `nb` or `nn` (such as `nb-NO`) use `long` for values below 1 000 000 and `short` from 1 000 000. Other locales use `short`. For a currency, the long form only shows when `currencyDisplay` is `name`.
   */
  compact?: NumberFormatCompact
  /**
   * Sets the font to [DNB Mono Regular](/web/layout-and-typography/typography/design-guidance/#dnbmono-regular).
   */
  monospace?: boolean
  /**
   * Cascades digits from left to right, 25 ms apart with a 160 ms slide per digit. New leading digits enter immediately. The direction follows the value. Currency and percent symbols slide horizontally when their position changes. Use `{ reserveWidth: "9ch" }` to reserve space for the largest expected number. Initial values, newly available data and formatting changes appear immediately. Respects reduced motion. Available on Number, Currency and Percent. Defaults to `false`.
   */
  animate?: boolean | { reserveWidth?: string }
  /**
   * Accepts all [Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat) options as an object - can also be a JSON given as the parameter e.g. `options={{ 'minimumFractionDigits': 2 }}`.
   */
  options?: NumberFormatOptions
  /**
   * Set a number to define the number of decimals. Like `decimals={0}` will ensure that decimals are simply not shown. The default decimals for currency usage are `2` (Browser API default).
   */
  decimals?: NumberFormatDecimals
  /** Use `false` to disable the auto select all on the first click. Defaults to `true`. */
  selectAll?: boolean
  /** Use `true` to always auto select all on the first click. Defaults to `false`. */
  alwaysSelectAll?: boolean
  /** Use `false` to disable the auto copy feature. Defaults to `true`. */
  copySelection?: boolean
  /** If set to `true` the copy&paste value will be provided without e.g. a currency sign or a percent sign. Defaults to `false`. */
  cleanCopyValue?: boolean
  /**
   * If `omit` is given, the decimal will NOT be rounded. If set to `half-even`, the value will be rounded to the nearest even number. If set to `half-up`, the fractional part is 0.5 or greater, the number is rounded up. If the fractional part is less than 0.5, the number is rounded down. Defaults to `half-up`.
   */
  rounding?: 'omit' | 'half-even' | 'half-up'
  /**
   * When to display the sign for the number. Use `auto` (default) for negative numbers only, `always` to always display sign, `exceptZero` for positive and negative numbers but not zero, `negative` for negative numbers only, excluding negative zero, or `never` to never display sign.
   */
  signDisplay?: NumberFormatSignDisplay
  /** If set to `true` a dirty string will be parsed to extract the number (`prefix -123.45 suffix` would result in e.g. `kr -123,45`). */
  clean?: boolean
  /**
   * Will add a visually hidden label, to give screen reader users the missing context to more easily understand what the number represents.
   */
  srLabel?: ReactNode
  /**
   * Define what HTML element should be used. Defaults to `<span>`.
   */
  element?: NumberFormatElement
  /**
   * Provide a string or a React Element to be shown as the tooltip content.
   */
  tooltip?: NumberFormatTooltip
  /**
   * If set to `true`, an overlaying skeleton with animation will be shown.
   */
  skeleton?: SkeletonShow
  className?: string
  /**
   * The number to format, used when `value` is not given.
   */
  children?: NumberFormatChildren
  style?: CSSProperties
  /**
   * The `lang` attribute of the element. Defaults to the locale used for formatting. It also selects the translations, such as the copy message.
   */
  lang?: string
}

export type NumberFormatAllProps = NumberFormatProps &
  Omit<
    HTMLProps<HTMLElement>,
    'prefix' | 'label' | 'placeholder' | 'children'
  > &
  SpacingProps &
  NumberFormatInternalProps

// Public types re-exported from the surrounding modules,
// so NumberFormatBase can expose them from a single place.
export type { NumberFormatOptions } from './NumberUtils'
export type { NumberFormatValue } from './utils'
