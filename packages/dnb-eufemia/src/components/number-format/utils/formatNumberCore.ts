/**
 * Core number formatting helpers used by all NumberFormat variants.
 */

import { LOCALE } from '../../../shared/defaults'
import { warn, escapeRegexChars } from '../../../shared/component-helper'
import { IS_MAC } from '../../../shared/helpers'
import {
  ABSENT_VALUE_FORMAT,
  NUMBER_MINUS,
  NUMBER_MINUS_SIGN,
} from './constants'
import { getFallbackCurrencyDisplay } from './currencyDisplay'
import { parseDecimal, roundDecimal } from './decimalValue'
import type {
  NumberFormatValue,
  NumberFormatPartItem,
  NumberFormatPartFormatter,
  NumberFormatInternalOptions,
} from './types'

/**
 * Strips custom properties (e.g. `decimals`) so the object
 * is compatible with the native `Intl.NumberFormatOptions` type.
 */
function toIntlOptions({
  decimals: _decimals,
  ...rest
}: NumberFormatInternalOptions): Intl.NumberFormatOptions {
  return rest
}

const numberFormatCache = new Map<string, Intl.NumberFormat>()

/**
 * Creating an `Intl.NumberFormat` is slow, so reuse one per locale and options.
 */
function getNumberFormat(
  locale: string,
  options: Intl.NumberFormatOptions
): Intl.NumberFormat {
  const key =
    locale +
    // JSON would turn NaN and Infinity into null, which Intl treats differently
    JSON.stringify(options, (_name, value) =>
      typeof value === 'number' ? String(value) : value
    )
  let formatter = numberFormatCache.get(key)

  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options)

    if (numberFormatCache.size >= 100) {
      numberFormatCache.clear()
    }

    numberFormatCache.set(key, formatter)
  }

  return formatter
}

// The ES2022 Intl types do not include decimal string input.
type DecimalNumberFormat = Intl.NumberFormat & {
  formatToParts(value: string): Intl.NumberFormatPart[]
}

function decimalParts(
  inst: DecimalNumberFormat,
  input: string,
  locale: string,
  allowNumericPrefix: boolean
) {
  const decimal = parseDecimal(input)
  if (!decimal) {
    return inst.formatToParts(
      allowNumericPrefix ? parseFloat(input) : Number(input)
    )
  }
  const { sign, integer, fraction } = decimal
  if (!fraction || !/[1-9]/.test(fraction)) {
    // BigInt works even on engines that coerce string inputs to doubles.
    return inst.formatToParts(
      integer === '0' ? Number(sign + '0') : BigInt(sign + integer)
    )
  }
  const opts = inst.resolvedOptions()
  if (
    ('roundingMode' in opts && integer.length < 309) ||
    opts.notation !== 'standard' ||
    opts.maximumFractionDigits === undefined ||
    opts.style === 'percent'
  ) {
    return inst.formatToParts(input)
  }

  // Firefox 115 and Safari 14 cannot format decimal strings directly. Format
  // the integer as BigInt and localize the rounded fraction independently.
  const rounded = roundDecimal(
    decimal,
    opts.maximumFractionDigits,
    'half-up'
  )
  const [whole, tail = ''] = rounded.split('.')
  const digits = tail.padEnd(opts.minimumFractionDigits, '0')
  const parts = inst.formatToParts(whole === '-0' ? -0 : BigInt(whole))
  if (!tail) {
    return parts
  }
  const localDigits = getNumberFormat(locale, {
    numberingSystem: opts.numberingSystem,
    useGrouping: false,
    minimumIntegerDigits: 1,
  })
  // Format with a leading 1 to preserve leading zeros, even in non-Latin scripts.
  const localizedFraction = Array.from(
    localDigits.format(BigInt('1' + digits))
  )
    .slice(1)
    .join('')
  // Keep a nonzero fraction in the pattern even when the exact value is too
  // precise for a double. Intl supplies the separators, sign and currency name.
  const sample = inst.formatToParts(
    Number(sign + integer.slice(-3) + '.1')
  )
  const start = sample.findIndex(isIntegerPart)
  return [
    ...sample.slice(0, start),
    ...parts.filter(isIntegerPart),
    ...sample
      .slice(start + sample.filter(isIntegerPart).length)
      .map((part) =>
        part.type === 'fraction'
          ? { ...part, value: localizedFraction }
          : part
      ),
  ]
}

function isIntegerPart({ type }: Intl.NumberFormatPart) {
  return type === 'integer' || type === 'group'
}

function getFormatParts({
  number,
  locale = null,
  options = null,
  allowNumericPrefix = false,
}: {
  number: NumberFormatValue
  locale?: string | null
  options?: NumberFormatInternalOptions | null
  allowNumericPrefix?: boolean
}): NumberFormatPartItem[] {
  if (
    typeof Intl !== 'undefined' &&
    typeof Intl.NumberFormat === 'function'
  ) {
    const inst = getNumberFormat(
      locale || LOCALE,
      toIntlOptions(options || {})
    )
    if (typeof inst.formatToParts === 'function') {
      return typeof number === 'string'
        ? decimalParts(
            inst as DecimalNumberFormat,
            number,
            locale || LOCALE,
            allowNumericPrefix
          )
        : inst.formatToParts(number)
    }
    return [{ value: inst.format(Number(number)), type: 'unknown' }]
  }

  return [{ value: String(number), type: 'unknown' }]
}

/**
 * For internal usage.
 * Returns an array that contains all the parts of the given number
 * `[{ value, type }]`.
 */
export function formatToParts(args: {
  number: NumberFormatValue
  locale?: string | null
  options?: NumberFormatInternalOptions | null
}): NumberFormatPartItem[] {
  try {
    return getFormatParts(args)
  } catch (e) {
    warn(
      'NumberFormat: Failed to format number with Intl.NumberFormat:',
      e
    )
  }

  return [{ value: String(args.number), type: 'unknown' }]
}

export type NumberFormatCoreResult = {
  number: string
  parts: NumberFormatPartItem[]
}

function joinParts(parts: NumberFormatPartItem[]): string {
  return parts.reduce((acc, { value }) => acc + value, '')
}

function alignParts(
  parts: NumberFormatPartItem[],
  currencyDisplay: NumberFormatInternalOptions['currencyDisplay']
): NumberFormatPartItem[] {
  return parts.map((item) => {
    if (item.type === 'currency') {
      return {
        ...item,
        value: alignCurrencySymbol(item.value, currencyDisplay),
      }
    }

    return item
  })
}

function normalizeMinusSign(
  parts: NumberFormatPartItem[]
): NumberFormatPartItem[] {
  return parts.map((item) =>
    item.type === 'minusSign'
      ? { ...item, value: NUMBER_MINUS_SIGN }
      : item
  )
}

// E.g. -0.004 with two decimals is formatted as "−0,00" by Intl
function removeMinusSignFromZero(
  parts: NumberFormatPartItem[],
  signDisplay: NumberFormatInternalOptions['signDisplay']
): NumberFormatPartItem[] {
  if (signDisplay && signDisplay !== 'auto') {
    return parts
  }

  const digits = parts.filter(
    ({ type }) => type === 'integer' || type === 'fraction'
  )
  const isZero =
    digits.length > 0 && digits.every(({ value }) => /^0+$/.test(value))

  return isZero ? parts.filter(({ type }) => type !== 'minusSign') : parts
}

/**
 * Aligns the currency symbol in the output based on the currency display option.
 * "norske kroner" ("Norwegian kroner") will be changed to "kroner" if the
 * currency display option is set to "name".
 */
export function alignCurrencySymbol(
  output: string | number,
  currencyDisplay: string | boolean | null | undefined
): string {
  if (typeof output === 'string' && currencyDisplay === 'name') {
    output = output.replace(/(nor[^\s]+?)\s(\w+)/i, '$2')
  }
  return String(output)
}

/**
 * When e.g. a currency number is given with a minus,
 * this function transforms the minus to be moved before the number
 * instead of the symbol.
 *
 * It only cleans if locale is Norwegian.
 * Form `-NOK 1 234` to `NOK -1 234`.
 */
export const prepareMinus = (
  display: string,
  locale: string | null
): string => {
  if (display.startsWith(ABSENT_VALUE_FORMAT)) {
    return display
  }

  if (!(locale && /(no|nb|nn)$/i.test(locale))) {
    return display
  }

  // check for first and second char
  const first = display.charAt(0)
  const second = display.charAt(1)

  // Seems to be the invalid replacement
  if (first === '-' && second === '-') {
    return display
  }

  const reg = `^(${NUMBER_MINUS})`

  if (new RegExp(reg).test(first)) {
    // if second is number
    if (!Number.isNaN(parseFloat(second))) {
      // then do not swap
      display = display.replace(
        new RegExp(reg + '(.*)'),
        `${NUMBER_MINUS_SIGN}$2`
      )
    } else {
      // then first has to be currency
      display = display.replace(
        new RegExp(reg + '([^0-9]+)(.*)'),
        `$2${NUMBER_MINUS_SIGN}$3`
      )
    }
  }

  return display
}

export function prepareMinusParts(
  display: string,
  parts: NumberFormatPartItem[] | undefined,
  locale: string | null
): NumberFormatCoreResult {
  const number = prepareMinus(display, locale)

  if (!parts || number === display) {
    return { number, parts: parts ?? [] }
  }

  const nextParts = parts.map((part) => {
    if (
      part.type === 'minusSign' &&
      display.startsWith(part.value) &&
      number.startsWith(NUMBER_MINUS_SIGN)
    ) {
      return { ...part, value: NUMBER_MINUS_SIGN }
    }

    return part
  })

  if (joinParts(nextParts) === number) {
    return { number, parts: nextParts }
  }

  return { number, parts: [] }
}

/**
 * Enhance VoiceOver support on mobile devices.
 * Numbers under 99.999 are read out correctly, but only if we remove the spaces.
 */
export const enhanceSR = (
  value: NumberFormatValue,
  aria: string,
  locale: string | null
): string => {
  if (IS_MAC && Math.abs(parseFloat(String(value))) <= 99999) {
    aria = String(aria).replace(/\s([0-9])/g, '$1')
  }

  aria = prepareMinus(aria, locale)

  return aria
}

function replaceNaNWithDash(number: string | number): string {
  const string = String(number)
  const replaced = string.replace(/NaN/, ABSENT_VALUE_FORMAT)

  if (!/NaN/.test(string)) {
    return replaced
  }

  const escapedDash = escapeRegexChars(ABSENT_VALUE_FORMAT)
  return replaced.replace(
    new RegExp(`([^\\s])${escapedDash}`, 'g'),
    `$1 ${ABSENT_VALUE_FORMAT}`
  )
}

/**
 * The main number formatter function.
 * Calls the browser/Node.js `Intl.NumberFormat` API.
 */
export const formatNumberCore = (
  number: NumberFormatValue,
  locale: string | null,
  options: NumberFormatInternalOptions = {},
  formatter: NumberFormatPartFormatter | null = null
): string => {
  return formatNumberCoreParts(number, locale, options, formatter).number
}

export const formatNumberCoreParts = (
  number: NumberFormatValue,
  locale: string | null,
  options: NumberFormatInternalOptions = {},
  formatter: NumberFormatPartFormatter | null = null
): NumberFormatCoreResult => {
  let parts: NumberFormatPartItem[] = []

  try {
    if (options.currencyDisplay) {
      options.currencyDisplay = getFallbackCurrencyDisplay(
        locale,
        options.currencyDisplay
      )
    }

    // remove unsupported decimals
    delete options.decimals

    parts = normalizeMinusSign(
      removeMinusSignFromZero(
        getFormatParts({
          number,
          allowNumericPrefix: !formatter,
          locale,
          options,
        }),
        options.signDisplay
      )
    ).map((item) => (formatter ? formatter(item) : item))
    parts = alignParts(parts, options.currencyDisplay)
    number = joinParts(parts)

    if (
      (!options.signDisplay || options.signDisplay === 'auto') &&
      new RegExp(`^(${NUMBER_MINUS})(0|0[^\\d]|0\\s.*)$`).test(
        String(number)
      )
    ) {
      number = String(number).replace(
        new RegExp(`(${NUMBER_MINUS})0`),
        '0'
      )
    }
  } catch (e) {
    warn(
      `Number could not be formatted: ${JSON.stringify([
        number,
        locale,
        options,
      ])}`,
      e
    )
  }

  number = replaceNaNWithDash(
    alignCurrencySymbol(number, options.currencyDisplay)
  )

  if (joinParts(parts) !== String(number)) {
    parts = []
  }

  return { number: String(number), parts }
}
