/**
 * Shared format plumbing used by the variant formatters
 * (`formatNumber`, `formatPercent`, `formatCurrency`, etc.).
 */

import { LOCALE } from '../../../shared/defaults'
import { warn, escapeRegexChars } from '../../../shared/component-helper'
import {
  ABSENT_VALUE_FORMAT,
  NUMBER_MINUS_SIGN,
  isAbsent,
} from './constants'
import { cleanNumber } from './cleanNumber'
import { formatDecimals } from './decimals'
import { percentToFraction } from './decimalValue'
import {
  formatNumberCore,
  formatNumberCoreParts,
  prepareMinus,
  prepareMinusParts,
  enhanceSR,
} from './formatNumberCore'
import { getThousandsSeparator } from './separators'
import {
  handleCompactBeforeDisplay,
  handleCompactBeforeAria,
} from './compact'
import locales from '../../../shared/locales'
import type {
  NumberFormatType,
  NumberFormatValue,
  NumberFormatReturnValue,
  NumberFormatFunction,
  NumberFormatOptionParams,
  NumberFormatInternalOptions,
  NumberFormatPartItem,
  NumberFormatFormattedParts,
} from './types'

const returnValueParts = new WeakMap<
  NumberFormatReturnValue,
  NumberFormatPartItem[]
>()

export function getReturnValueParts(
  value: NumberFormatReturnValue
): NumberFormatPartItem[] | undefined {
  return returnValueParts.get(value)
}

/**
 * Normalizes locale (handles `null` + `auto`).
 */
export function resolveLocale(locale: string | null): string {
  if (!locale) {
    return LOCALE
  }
  if (locale === 'auto') {
    try {
      if (typeof window !== 'undefined') {
        return window.navigator.language
      }
    } catch (e) {
      warn('NumberFormat: Failed to resolve locale:', e)
    }
    return LOCALE
  }
  return locale
}

/**
 * Parses the `options` argument (may be a JSON string) and mixes in
 * `signDisplay` when provided.
 */
export function prepareFormatOptions({
  options,
  signDisplay,
}: {
  options: string | NumberFormatInternalOptions | null
  signDisplay: NumberFormatOptionParams['signDisplay'] | null
}): NumberFormatInternalOptions {
  // Copy the given object, because the formatters write to it.
  const opts: NumberFormatInternalOptions =
    typeof options === 'string' && options[0] === '{'
      ? JSON.parse(options)
      : typeof options === 'object' && options !== null
        ? { ...options }
        : options || {}

  if (signDisplay) {
    opts.signDisplay = signDisplay
  }

  return opts
}

/**
 * Marker value used when `value` was absent (null/undefined/empty).
 */
export { ABSENT_VALUE_FORMAT, isAbsent }

/**
 * Builds a default return object that a variant formatter can extend.
 */
export function buildReturn({
  value,
  percentValue = value,
  locale,
  display,
  aria,
  type,
  opts,
  cleanCopyValue,
  invalidAriaText,
  parts,
}: {
  value: NumberFormatValue
  percentValue?: NumberFormatValue
  locale: string
  display: string
  aria: string
  type: NumberFormatType
  opts: NumberFormatInternalOptions
  cleanCopyValue: boolean | null
  invalidAriaText: string | null
  parts?: NumberFormatPartItem[]
}): NumberFormatReturnValue {
  let cleanedValue

  if (cleanCopyValue) {
    cleanedValue = formatNumberCore(
      opts.style === 'percent' ? percentToFraction(percentValue) : value,
      locale,
      opts,
      (item: NumberFormatPartItem) => {
        switch (item.type) {
          case 'group':
          case 'literal':
          case 'currency':
          case 'percentSign':
            item.value = ''
            return item
          case 'minusSign':
            item.value = '-'
            return item
          default:
            return item
        }
      }
    )
  } else {
    const thousandsSeparator = getThousandsSeparator(locale)
    cleanedValue = String(display).replace(
      new RegExp(`${escapeRegexChars(thousandsSeparator)}(?=\\d{3})`, 'g'),
      ''
    )
    cleanedValue = cleanedValue.replace(NUMBER_MINUS_SIGN, '-')
  }

  if (value === 'invalid') {
    aria =
      invalidAriaText ||
      locales[locale]?.NumberFormat.notAvailable ||
      'N/A'
  }

  const result = {
    value,
    cleanedValue,
    number: display,
    aria,
    locale,
    type,
  }

  if (parts) {
    returnValueParts.set(result, parts)
  }

  return result
}

/**
 * Applies the sensible `maximumFractionDigits` defaults and runs `formatDecimals`.
 */
export function applyDecimalsForPlain({
  value,
  decimals,
  rounding,
  opts,
}: {
  value: NumberFormatValue
  decimals: number | string | null
  rounding: string | boolean | null | undefined
  opts: NumberFormatInternalOptions
}): NumberFormatValue {
  if (parseFloat(String(decimals)) >= 0) {
    return formatDecimals(value, decimals, rounding, opts)
  } else if (typeof opts.maximumFractionDigits === 'undefined') {
    // if no decimals are set, opts.maximumFractionDigits is set
    // because Intl.NumberFormat otherwise uses 3 as the default
    opts.maximumFractionDigits = 20
  }
  return value
}

export {
  cleanNumber,
  formatDecimals,
  formatNumberCore,
  formatNumberCoreParts,
  prepareMinus,
  prepareMinusParts,
  enhanceSR,
  handleCompactBeforeDisplay,
  handleCompactBeforeAria,
}

/**
 * Creates a public variant formatter given a type tag and a raw
 * `(number, locale) => { number, aria }` function. The returned function
 * accepts `(value, options)` and returns either a formatted string or –
 * when `returnAria: true` – the full `NumberFormatReturnValue` object.
 */
export function formatWith(
  type: NumberFormatType,
  formatterFn: (
    value: NumberFormatValue,
    locale: string
  ) => NumberFormatFormattedParts
): NumberFormatFunction {
  function formatter(
    value: NumberFormatValue | null | undefined,
    options: NumberFormatOptionParams & { returnAria: true }
  ): NumberFormatReturnValue
  function formatter(
    value: NumberFormatValue | null | undefined,
    options?: NumberFormatOptionParams
  ): string
  function formatter(
    value: NumberFormatValue | null | undefined,
    {
      locale: inputLocale = null,
      clean = null,
      options = null,
      signDisplay = null,
      returnAria = false,
      invalidAriaText = null,
      cleanCopyValue = null,
    }: NumberFormatOptionParams = {}
  ): string | NumberFormatReturnValue {
    value = isAbsent(value) ? ABSENT_VALUE_FORMAT : value

    const locale = resolveLocale(inputLocale)
    const opts = prepareFormatOptions({ options, signDisplay })

    if (clean) {
      value = cleanNumber(value)
    }

    const { number: display, aria: initialAria } = formatterFn(
      value,
      locale
    )

    if (type === 'phone' && clean === null) {
      // clean, because of +47 and ++47
      value = cleanNumber(value)
    }

    if (!returnAria) {
      return display
    }

    return buildReturn({
      value,
      locale,
      display,
      aria: initialAria,
      type,
      opts,
      cleanCopyValue,
      invalidAriaText,
    })
  }

  return formatter
}
