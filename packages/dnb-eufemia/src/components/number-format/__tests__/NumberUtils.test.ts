/**
 * Component Test
 *
 */

import { mockClipboard } from '../../../core/test-utils/testSetup'
import type { CountryCdc } from '../../../shared/constants/countries'
import countries from '../../../shared/constants/countries'
import type { InternalLocale } from '../../../shared/Context'
import { LOCALE } from '../../../shared/defaults'
import * as helpers from '../../../shared/helpers'
import {
  cleanNumber,
  formatNumber,
  getFallbackCurrencyDisplay,
  getDecimalSeparator,
  getThousandsSeparator,
  getCurrencySymbol,
  countDecimals,
  roundHalfEven,
  formatPhoneNumber,
  formatCurrency,
  formatPercent,
  formatBankAccountNumberByType,
} from '../NumberUtils'
import { resolveLocale } from '../utils/formatCore'

const locale = LOCALE
const value = 12345678.9876

// make it possible to change the navigator lang
// because "navigator.language" defaults to en-GB
let languageGetter, platformGetter

beforeAll(() => {
  languageGetter = vi.spyOn(window.navigator, 'language', 'get')
  platformGetter = vi.spyOn(window.navigator, 'platform', 'get')

  // simulate mac, has to run on the first render
  platformGetter.mockReturnValue('Mac')
  languageGetter.mockReturnValue(locale)

  helpers.isMac() // just to update the exported const: IS_MAC

  mockClipboard()
})

describe('Node', () => {
  it('has icu and full-icu support', () => {
    expect(typeof process.versions.icu).toBe('string')

    const intl = new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency: 'NOK',
    })
    expect(intl.format(value)).toBe('12 345 678,99 kr') // Rounds
  })

  it('supports setting navigator.language (JSDOM)', () => {
    expect(navigator.language).toBe(LOCALE)
  })
})

describe('Decimals format', () => {
  const num = -12345.6789

  it('should return default formatted number', () => {
    expect(formatNumber(num)).toBe('−12 345,6789')
    expect(formatNumber(num, { returnAria: true })).toMatchObject({
      aria: '−12345,6789',
      cleanedValue: '-12345,6789',
      locale: 'nb-NO',
      number: '−12 345,6789',
      type: 'number',
      value: num,
    })
    expect(formatNumber(String(num), { returnAria: true })).toMatchObject({
      aria: '−12345,6789',
      cleanedValue: '-12345,6789',
      locale: 'nb-NO',
      number: '−12 345,6789',
      type: 'number',
      value: String(num),
    })
    expect(
      formatNumber('', {
        returnAria: true,
      })
    ).toMatchObject({
      aria: '–',
      cleanedValue: '–',
      locale: 'nb-NO',
      number: '–',
      type: 'number',
      value: '–',
    })
    expect(
      formatNumber(null, {
        returnAria: true,
      })
    ).toMatchObject({
      aria: '–',
      cleanedValue: '–',
      locale: 'nb-NO',
      number: '–',
      type: 'number',
      value: '–',
    })
    expect(
      formatNumber(undefined, {
        returnAria: true,
      })
    ).toMatchObject({
      aria: '–',
      cleanedValue: '–',
      locale: 'nb-NO',
      number: '–',
      type: 'number',
      value: '–',
    })
  })

  it('should only remove thousands separators from cleanedValue when the separator is a dot', () => {
    expect(
      formatNumber(0.12345, { locale: 'da-DK', returnAria: true })
    ).toMatchObject({
      number: '0,12345',
      cleanedValue: '0,12345',
    })
    expect(
      formatNumber(1234.5678, { locale: 'da-DK', returnAria: true })
    ).toMatchObject({
      number: '1.234,5678',
      cleanedValue: '1234,5678',
    })
    expect(
      formatNumber(-1234567.891, { locale: 'da-DK', returnAria: true })
    ).toMatchObject({
      number: '−1.234.567,891',
      cleanedValue: '-1234567,891',
    })
    expect(
      formatNumber(1234567.891, { locale: 'nb-NO', returnAria: true })
    ).toMatchObject({
      cleanedValue: '1234567,891',
    })
  })

  it('should handle unusual cases', () => {
    global.console.log = vi.fn()

    expect(formatNumber(num, { decimals: 0 })).toBe('−12 346')
    expect(formatNumber(num, { decimals: 1 })).toBe('−12 345,7')
    expect(formatNumber(num, { decimals: 2 })).toBe('−12 345,68')
    expect(formatNumber(num, { decimals: 3 })).toBe('−12 345,679')
    expect(formatNumber(num, { decimals: 4 })).toBe('−12 345,6789')
    expect(formatNumber(num, { decimals: 5 })).toBe('−12 345,67890')
    expect(formatNumber(num, { decimals: 6 })).toBe('−12 345,678900')

    expect(formatCurrency(num, { decimals: 0 })).toBe('−12 346 kr')
    expect(formatCurrency(num, { decimals: 1 })).toBe('−12 345,7 kr')
    expect(formatCurrency(num, { decimals: 2 })).toBe('−12 345,68 kr')
    expect(formatCurrency(num, { decimals: 3 })).toBe('−12 345,679 kr')
    expect(formatCurrency(num, { decimals: 4 })).toBe('−12 345,6789 kr')
    expect(formatCurrency(String(num), { decimals: 4 })).toBe(
      '−12 345,6789 kr'
    )
    expect(
      formatNumber('-1.123456789123456789', {
        decimals: undefined,
      })
    ).toBe('−1,123456789123456789')
    expect(formatCurrency(null, { currency: 'non-valid value' })).toBe('–')
    expect(
      formatCurrency(undefined, { currency: 'non-valid value' })
    ).toBe('–')
    expect(global.console.log).toHaveBeenCalledTimes(4)
  })

  it('should render N/A when unsupported locale is given', () => {
    expect(
      formatNumber('invalid', {
        locale: 'something',
        returnAria: true,
      })
    ).toEqual({
      aria: 'N/A',
      cleanedValue: 'invalid',
      locale: 'something',
      number: 'invalid',
      type: 'number',
      value: 'invalid',
    })
  })

  it('should render custom invalid ARIA text when given', () => {
    const customInvalidAriaText = 'my text'
    expect(
      formatNumber('invalid', {
        locale: 'something',
        returnAria: true,
        invalidAriaText: customInvalidAriaText,
      })
    ).toEqual({
      aria: customInvalidAriaText,
      cleanedValue: 'invalid',
      locale: 'something',
      number: 'invalid',
      type: 'number',
      value: 'invalid',
    })
  })

  describe('exact decimal amounts', () => {
    it.each([
      [1.15, 'omit', '1.15'],
      ['-1.15', 'omit', '−1.15'],
      [1.015, 'half-even', '1.02'],
      ['-1.015', 'half-even', '−1.02'],
      ['9007199254740993', 'half-up', '9,007,199,254,740,993.00'],
      ['9007199254740993.995', 'half-even', '9,007,199,254,740,994.00'],
      ['9007199254740993.019', 'omit', '9,007,199,254,740,993.01'],
    ] as const)('formats %s with %s', (value, rounding, expected) => {
      const options = {
        locale: 'en-GB',
        decimals: 2,
        rounding,
        returnAria: true,
        cleanCopyValue: true,
      } as const
      const cleanedValue = expected.replace(/,/g, '').replace('−', '-')
      expect.soft(formatNumber(value, options)).toMatchObject({
        number: expected,
        aria: expected,
        cleanedValue,
      })
      expect
        .soft(
          formatCurrency(value, {
            ...options,
            currency: 'GBP',
            currencyDisplay: 'symbol',
          })
        )
        .toMatchObject({
          number: expected.replace(/^(−?)/, '$1£'),
          aria: `${expected} British pounds`,
          cleanedValue,
        })
    })

    it('preserves the sign of an amount rounded to zero when requested', () => {
      expect(
        formatNumber(-0.005, {
          locale: 'en-GB',
          decimals: 2,
          rounding: 'half-even',
          returnAria: true,
          cleanCopyValue: true,
          signDisplay: 'always',
        })
      ).toMatchObject({
        number: '−0.00',
        aria: '−0.00',
        cleanedValue: '-0.00',
      })
      expect(
        formatNumber('-0', { locale: 'en-GB', signDisplay: 'always' })
      ).toBe('−0')
    })

    it('formats a large decimal on engines that coerce strings to numbers', () => {
      const prototype = Intl.NumberFormat.prototype
      const original = prototype.formatToParts
      const resolvedOptions = prototype.resolvedOptions
      using _parts = vi
        .spyOn(prototype, 'formatToParts')
        .mockImplementation(function (this: Intl.NumberFormat, value) {
          return original.call(
            this,
            typeof value === 'string' ? Number(value) : value
          )
        })
      using _options = vi
        .spyOn(prototype, 'resolvedOptions')
        .mockImplementation(function (this: Intl.NumberFormat) {
          const options = resolvedOptions.call(this)
          Reflect.deleteProperty(options, 'roundingMode')
          return options
        })
      expect(
        formatCurrency('-9007199254740993.015', {
          locale: 'en-GB',
          currency: 'GBP',
          currencyDisplay: 'symbol',
          decimals: 2,
          rounding: 'half-even',
          cleanCopyValue: true,
          returnAria: true,
        })
      ).toMatchObject({
        number: '−£9,007,199,254,740,993.02',
        aria: '−9,007,199,254,740,993.02 British pounds',
        cleanedValue: '-9007199254740993.02',
      })
    })

    it('keeps literal digits beyond the finite range of a double', () => {
      const whole = '9'.repeat(310)
      expect(
        formatNumber(whole + '.15', {
          locale: 'en-GB',
          options: { useGrouping: false },
        })
      ).toBe(whole + '.15')
    })

    it('keeps the last digit of a large percentage string', () => {
      expect(
        formatPercent('9007199254740993', {
          locale: 'en-GB',
          returnAria: true,
          cleanCopyValue: true,
        })
      ).toMatchObject({
        number: '9,007,199,254,740,993%',
        aria: '9,007,199,254,740,993 per cent',
        cleanedValue: '9007199254740993',
      })
      expect(
        formatPercent('-9007199254740993.5', {
          locale: 'en-GB',
          decimals: 1,
          cleanCopyValue: true,
          returnAria: true,
        })
      ).toMatchObject({
        number: '−9,007,199,254,740,993.5%',
        cleanedValue: '-9007199254740993.5',
      })
    })

    it('keeps every digit of a rounded large percentage string', () => {
      expect(
        formatPercent('7709033927869596.0', {
          locale: 'en-GB',
          decimals: 0,
          rounding: 'omit',
          cleanCopyValue: true,
          returnAria: true,
        })
      ).toMatchObject({
        number: '7,709,033,927,869,596%',
        cleanedValue: '7709033927869596',
      })
      expect(
        formatPercent('99900757128305.10', {
          locale: 'en-GB',
          decimals: 4,
          rounding: 'half-even',
          cleanCopyValue: true,
          returnAria: true,
        })
      ).toMatchObject({
        number: '99,900,757,128,305.1000%',
        cleanedValue: '99900757128305.1000',
      })
    })

    it('rounds decimal ties in the shared helper and percent formatter', () => {
      expect.soft(roundHalfEven(-1.015)).toBe(-1.02)
      expect
        .soft(
          formatPercent(1.015, {
            locale: 'en-US',
            decimals: 2,
            rounding: 'half-even',
            cleanCopyValue: true,
            returnAria: true,
          })
        )
        .toMatchObject({
          number: '1.02%',
          aria: '1.02 percent',
          cleanedValue: '1.02',
        })
    })
  })

  describe('rounding', () => {
    it('omit', () => {
      expect(formatCurrency(num, { decimals: 0, rounding: 'omit' })).toBe(
        '−12 345 kr'
      )
      expect(formatCurrency(num, { decimals: 1, rounding: 'omit' })).toBe(
        '−12 345,6 kr'
      )
      expect(formatCurrency(num, { decimals: 2, rounding: 'omit' })).toBe(
        '−12 345,67 kr'
      )
      expect(formatCurrency(num, { decimals: 3, rounding: 'omit' })).toBe(
        '−12 345,678 kr'
      )
      expect(formatCurrency(num, { decimals: 4, rounding: 'omit' })).toBe(
        '−12 345,6789 kr'
      )
      expect(formatCurrency(num, { decimals: 5, rounding: 'omit' })).toBe(
        '−12 345,67890 kr'
      )
      expect(formatCurrency(num, { decimals: 6, rounding: 'omit' })).toBe(
        '−12 345,678900 kr'
      )
    })

    it('half-even', () => {
      expect(
        formatNumber(2.5, {
          decimals: 0,
          rounding: 'half-even',
        })
      ).toBe('2')

      expect(
        formatNumber(3.5, {
          decimals: 0,
          rounding: 'half-even',
        })
      ).toBe('4')

      expect(
        formatNumber(-1000.415, {
          decimals: 2,
          rounding: 'half-even',
        })
      ).toBe('−1 000,42')

      expect(
        formatCurrency(-100.435, { decimals: 2, rounding: 'half-even' })
      ).toBe('−100,44 kr')

      expect(
        formatPercent(-90.435, { decimals: 2, rounding: 'half-even' })
      ).toBe('−90,44 %')
    })

    it('half-up (default)', () => {
      expect(
        formatNumber(2.5, {
          decimals: 0,
          rounding: 'half-up',
        })
      ).toBe('3')
      expect(
        formatNumber(-2.5, {
          decimals: 0,
          rounding: 'half-up',
        })
      ).toBe('−3')
      expect(
        formatNumber(2.434, {
          decimals: 2,
          rounding: 'half-up',
        })
      ).toBe('2,43')
      expect(
        formatNumber(2.476, {
          decimals: 2,
          rounding: 'half-up',
        })
      ).toBe('2,48')
      expect(
        formatNumber(2.476, {
          decimals: 2,
          rounding: undefined,
        })
      ).toBe('2,48')
    })
  })

  describe('signDisplay', () => {
    it('auto (default)', () => {
      expect(formatNumber(1234)).toBe('1\u00A0234')
      expect(formatNumber(-1234)).toBe('−1\u00A0234')
      expect(formatNumber(0)).toBe('0')
    })

    it('auto (default) should not display a minus when the value gets rounded to zero', () => {
      expect(formatCurrency(-0)).toBe('0,00 kr')
      expect(formatCurrency(-0.004)).toBe('0,00 kr')
      expect(formatCurrency(-0.004, { signDisplay: 'auto' })).toBe(
        '0,00 kr'
      )
      expect(formatCurrency(-0.004, { locale: 'en-GB' })).toBe(
        'NOK\u00A00.00'
      )
      expect(formatNumber(-0.001, { decimals: 2 })).toBe('0,00')
      expect(formatPercent(-0.001, { decimals: 1 })).toBe('0,0\u00A0%')
      expect(formatCurrency(-0.004, { returnAria: true })).toMatchObject({
        number: '0,00 kr',
        aria: '0,00 kroner',
        cleanedValue: '0,00 kr',
      })
    })

    it('auto (default) should keep the minus when the value does not get rounded to zero', () => {
      expect(formatCurrency(-0.005)).toBe('−0,01 kr')
      expect(formatNumber(-0.05, { decimals: 1 })).toBe('−0,1')
      expect(formatNumber(-Infinity, { locale: 'en-GB' })).toBe('−∞')
      expect(formatCurrency(-0.004, { signDisplay: 'always' })).toBe(
        '−0,00 kr'
      )
    })

    it('always', () => {
      expect(formatNumber(1234, { signDisplay: 'always' })).toBe(
        '+1\u00A0234'
      )
      expect(formatNumber(-1234, { signDisplay: 'always' })).toBe(
        '−1\u00A0234'
      )
      expect(formatNumber(0, { signDisplay: 'always' })).toBe('+0')
    })

    it('exceptZero', () => {
      expect(formatNumber(1234, { signDisplay: 'exceptZero' })).toBe(
        '+1\u00A0234'
      )
      expect(formatNumber(-1234, { signDisplay: 'exceptZero' })).toBe(
        '−1\u00A0234'
      )
      expect(formatNumber(0, { signDisplay: 'exceptZero' })).toBe('0')
    })

    it('never', () => {
      expect(formatNumber(1234, { signDisplay: 'never' })).toBe(
        '1\u00A0234'
      )
      expect(formatNumber(-1234, { signDisplay: 'never' })).toBe(
        '1\u00A0234'
      )
      expect(formatNumber(0, { signDisplay: 'never' })).toBe('0')
    })

    it('should work with currency', () => {
      expect(formatCurrency(1234, { signDisplay: 'always' })).toBe(
        '+1\u00A0234,00 kr'
      )
      expect(formatCurrency(-1234, { signDisplay: 'always' })).toBe(
        '−1\u00A0234,00 kr'
      )
    })

    it('should work with percent', () => {
      expect(formatPercent(12.34, { signDisplay: 'always' })).toBe(
        '+12,34\u00A0%'
      )
      expect(formatPercent(-12.34, { signDisplay: 'always' })).toBe(
        '−12,34\u00A0%'
      )
    })

    it('should work with decimals', () => {
      expect(
        formatNumber(1234.56, { decimals: 2, signDisplay: 'always' })
      ).toBe('+1\u00A0234,56')
      expect(
        formatNumber(-1234.56, { decimals: 2, signDisplay: 'always' })
      ).toBe('−1\u00A0234,56')
    })
  })

  it('should handle omit currency sign', () => {
    expect(formatCurrency(num, { omitCurrencySign: true })).toBe(
      '−12 345,68'
    )
    expect(
      formatCurrency(num, {
        currencyPosition: 'before',
        omitCurrencySign: true,
      })
    ).toBe('−12 345,68')
    expect(
      formatCurrency(num, {
        currencyPosition: 'after',
        omitCurrencySign: true,
      })
    ).toBe('−12 345,68')
    expect(
      formatCurrency(num, {
        currencyDisplay: 'code',
        omitCurrencySign: true,
      })
    ).toBe('−12 345,68')
    expect(formatCurrency(num, { currencyDisplay: false })).toBe(
      '−12 345,68'
    )
    expect(formatCurrency(num, { currencyDisplay: '' })).toBe('−12 345,68')
    expect(
      formatCurrency(num, { locale: 'en', omitCurrencySign: true })
    ).toBe('−12,345.68')
    expect(
      formatCurrency(num, {
        locale: 'en-US',
        currencyPosition: 'after',
        currencyDisplay: 'symbol',
        omitCurrencySign: true,
      })
    ).toBe('−12,345.68')
  })
})

describe('Currency format with dirty number', () => {
  it('should treat a dot as decimal', () => {
    expect(formatCurrency(-12345.67, { clean: true })).toBe(
      '−12 345,67 kr'
    )
    expect(formatCurrency('prefix -123.45 suffix', { clean: true })).toBe(
      '−123,45 kr'
    )
  })

  it('should treat danish/german style', () => {
    expect(formatCurrency('prefix -12.345 suffix', { clean: true })).toBe(
      '−12 345,00 kr'
    )
    expect(
      formatCurrency('prefix -12.345,678 suffix', { clean: true })
    ).toBe('−12 345,68 kr')
  })

  it('should treat usa style', () => {
    expect(
      formatCurrency('prefix -1,234,567.891 suffix', {
        clean: true,
      })
    ).toBe('−1 234 567,89 kr')
  })

  it('should treat Norwegian style (SI style (French version))', () => {
    expect(
      formatCurrency('prefix -12.345,678 suffix', { clean: true })
    ).toBe('−12 345,68 kr')
    expect(
      formatCurrency('prefix -1 234 567,891 suffix', {
        clean: true,
      })
    ).toBe('−1 234 567,89 kr')
  })

  it('should treat English style (SI style (English version))', () => {
    expect(
      formatCurrency('prefix -1 234 567.891 suffix', { clean: true })
    ).toBe('−1 234 567,89 kr')
  })

  it('should treat swiss style', () => {
    expect(
      formatCurrency("prefix -1'234'567.891 suffix", { clean: true })
    ).toBe('−1 234 567,89 kr')
  })

  it('should treat ireland style', () => {
    expect(
      formatCurrency('prefix -12.345·678 suffix', { clean: true })
    ).toBe('−12 345,68 kr')
    expect(
      formatCurrency('prefix -1,234,567·891 suffix', {
        clean: true,
      })
    ).toBe('−1 234 567,89 kr')
  })

  it('should treat spain style', () => {
    expect(
      formatCurrency("prefix -12.345'678 suffix", { clean: true })
    ).toBe('−12 345,68 kr')
    expect(
      formatCurrency("prefix -1.234.567'891 suffix", { clean: true })
    ).toBe('−1 234 567,89 kr')
  })

  it('return correct aria', () => {
    const number = -123456789.56
    expect(formatCurrency(number, { returnAria: true })).toMatchObject({
      aria: '−123 456 789,56 kroner',
      cleanedValue: '-123456789,56 kr',
      locale: 'nb-NO',
      number: '−123 456 789,56 kr',
      type: 'currency',
      value: number,
    })
    expect(formatCurrency('', { returnAria: true })).toMatchObject({
      aria: '– kroner',
      cleanedValue: '– kr',
      locale: 'nb-NO',
      number: '– kr',
      type: 'currency',
      value: '–',
    })
    expect(formatCurrency(null, { returnAria: true })).toMatchObject({
      aria: '– kroner',
      cleanedValue: '– kr',
      locale: 'nb-NO',
      number: '– kr',
      type: 'currency',
      value: '–',
    })
    expect(formatCurrency(undefined, { returnAria: true })).toMatchObject({
      aria: '– kroner',
      cleanedValue: '– kr',
      locale: 'nb-NO',
      number: '– kr',
      type: 'currency',
      value: '–',
    })
  })

  it('return correct aria with "cleanCopyValue"', () => {
    const number = -123456789.56
    expect(
      formatCurrency(number, { returnAria: true, cleanCopyValue: true })
    ).toMatchObject({
      aria: '−123 456 789,56 kroner',
      cleanedValue: '-123456789,56',
      locale: 'nb-NO',
      number: '−123 456 789,56 kr',
      type: 'currency',
      value: number,
    })

    expect(
      formatCurrency('', { returnAria: true, cleanCopyValue: true })
    ).toMatchObject({
      aria: '– kroner',
      cleanedValue: '–',
      locale: 'nb-NO',
      number: '– kr',
      type: 'currency',
      value: '–',
    })

    expect(
      formatCurrency(null, { returnAria: true, cleanCopyValue: true })
    ).toMatchObject({
      aria: '– kroner',
      cleanedValue: '–',
      locale: 'nb-NO',
      number: '– kr',
      type: 'currency',
      value: '–',
    })

    expect(
      formatCurrency(undefined, { returnAria: true, cleanCopyValue: true })
    ).toMatchObject({
      aria: '– kroner',
      cleanedValue: '–',
      locale: 'nb-NO',
      number: '– kr',
      type: 'currency',
      value: '–',
    })
  })

  it('should support currencyPosition', () => {
    const number = -123456789.5
    expect(
      formatCurrency(number, { currencyPosition: 'after', locale: 'no' })
    ).toBe('−123 456 789,50 kr')
    expect(
      formatCurrency(number, { currencyPosition: 'before', locale: 'no' })
    ).toBe('kr −123 456 789,50')
    expect(
      formatCurrency(number, {
        currencyPosition: 'after',
        locale: 'en-GB',
      })
    ).toBe('−123,456,789.50 NOK')
    expect(
      formatCurrency(number, {
        currencyPosition: 'after',
        locale: 'en-US',
      })
    ).toBe('−123,456,789.50 NOK')
    expect(
      formatCurrency(number, {
        currencyPosition: 'before',
        locale: 'en-GB',
      })
    ).toBe('−NOK\u00A0123,456,789.50')
    expect(
      formatCurrency(number, {
        currencyPosition: 'before',
        locale: 'en-US',
      })
    ).toBe('−NOK\u00A0123,456,789.50')
    expect(
      formatCurrency(-0, { currencyPosition: 'after', locale: 'en-GB' })
    ).toBe('0.00 NOK')
    expect(
      formatCurrency(-0, { currencyPosition: 'after', locale: 'en-US' })
    ).toBe('0.00 NOK')
    expect(
      formatCurrency('-0', { currencyPosition: 'after', locale: 'en-GB' })
    ).toBe('0.00 NOK')
    expect(
      formatCurrency('-0', { currencyPosition: 'after', locale: 'en-US' })
    ).toBe('0.00 NOK')
    expect(
      formatCurrency('-0', { currencyPosition: 'before', locale: 'en-GB' })
    ).toBe('NOK\u00A00.00')
    expect(
      formatCurrency('-0', { currencyPosition: 'before', locale: 'en-US' })
    ).toBe('NOK\u00A00.00')
    expect(
      formatCurrency('something 1234 something', {
        clean: true,
        currencyPosition: 'after',
      })
    ).toBe('1 234,00 kr')
    expect(
      formatCurrency(number, {
        currency: 'CHF',
        locale: 'de-CH',
      })
    ).toBe("CHF−123'456'789.50")
    expect(
      formatCurrency(number, {
        currency: 'CHF',
        currencyPosition: 'before',
        locale: 'de-CH',
      })
    ).toBe("CHF−123'456'789.50")
    expect(
      formatCurrency(number, {
        currency: 'CHF',
        currencyPosition: 'after',
        locale: 'de-CH',
      })
    ).toBe("−123'456'789.50 CHF")
    expect(
      formatCurrency(number, {
        currencyPosition: 'before',
        currencyDisplay: 'name',
      })
    ).toBe('kroner −123 456 789,50')
    expect(
      formatCurrency(number, {
        currencyPosition: 'after',
        currencyDisplay: 'name',
      })
    ).toBe('−123 456 789,50 kroner')
  })
})

describe('NumberFormat percentage', () => {
  it.each([
    ['nb-NO', -1.55, '−1,55 prosent'],
    ['nn-NO', 1.8422381750579178, '+1,84 prosent'],
    ['en-GB', -1.55, '−1.55 per cent'],
    ['en-US', 1.8422381750579178, '+1.84 percent'],
    ['nb-NO', 0, '0,00 prosent'],
    ['nb-NO', -0.001, '0,00 prosent'],
    ['nb-NO', 1.005, '+1,01 prosent'],
    ['nb-NO', -1.025, '−1,03 prosent'],
  ])('localizes percent speech for %s and %s', (locale, value, aria) => {
    expect(
      formatPercent(value, {
        locale,
        decimals: 2,
        signDisplay: 'exceptZero',
        returnAria: true,
      })
    ).toMatchObject({ aria })
  })

  it('keeps percentage speech aligned with custom rounding', () => {
    expect(
      formatPercent(-4.165, {
        decimals: 2,
        rounding: 'omit',
        returnAria: true,
      })
    ).toMatchObject({
      number: '−4,16 %',
      aria: '−4,16 prosent',
    })
  })

  const number = -123456789.56

  it('should format with default values', () => {
    expect(formatPercent(String(number))).toBe('−123 456 789,56 %')
    expect(formatPercent(0.2)).toBe('0,2 %')
    expect(formatPercent(-4.1, { decimals: 1 })).toBe('−4,1 %')
    expect(formatPercent(-4.1)).toBe('−4,1 %')
    expect(formatPercent(-4.14)).toBe('−4,14 %')
    expect(formatPercent('-4.16')).toBe('−4,16 %')
    expect(formatPercent(-4.165)).toBe('−4,165 %')
    expect(formatPercent('-4.165', { decimals: 2 })).toBe('−4,17 %')
    expect(formatPercent(-4.165, { decimals: 2, rounding: 'omit' })).toBe(
      '−4,16 %'
    )
  })

  it('should round number input like string input', () => {
    expect(formatPercent(0.175, { decimals: 2 })).toBe('0,18 %')
    expect(formatPercent('0.175', { decimals: 2 })).toBe('0,18 %')
    expect(formatPercent(1.005, { decimals: 2 })).toBe('1,01 %')
    expect(formatPercent(0.205, { decimals: 2 })).toBe('0,21 %')
    expect(formatPercent(-1.025, { decimals: 2 })).toBe('−1,03 %')
    expect(
      formatPercent(0.175, { decimals: 2, returnAria: true })
    ).toMatchObject({
      number: '0,18 %',
      aria: '0,18 prosent',
    })
  })

  it('should format exponent notation numbers', () => {
    expect(formatPercent(1e-7)).toBe('0 %')
    expect(formatPercent(1e-7, { decimals: 2 })).toBe('0,00 %')
    expect(formatPercent(1e-7, { decimals: 7 })).toBe('0,0000001 %')
    expect(formatPercent(1e21)).toBe('1 000 000 000 000 000 000 000 %')
    expect(formatPercent(-1e21, { decimals: 1 })).toBe(
      '−1 000 000 000 000 000 000 000,0 %'
    )
  })

  it('should format based on locale', () => {
    expect(formatPercent(number, { locale: 'no' })).toBe(
      '−123 456 789,56 %'
    )
    expect(formatPercent(number, { locale: 'en-GB' })).toBe(
      '−123,456,789.56%'
    )
    expect(formatPercent(number, { locale: 'en-US' })).toBe(
      '−123,456,789.56%'
    )
    expect(formatPercent(number, { decimals: 1, locale: 'no' })).toBe(
      '−123 456 789,6 %'
    )
    expect(formatPercent(number, { decimals: 1, locale: 'en-GB' })).toBe(
      '−123,456,789.6%'
    )
    expect(formatPercent(number, { decimals: 1, locale: 'en-US' })).toBe(
      '−123,456,789.6%'
    )
  })

  it('return correct aria', () => {
    expect(
      formatPercent(number, {
        decimals: 1,
        locale: 'en-US',
        returnAria: true,
      })
    ).toMatchObject({
      aria: '−123,456,789.6 percent',
      cleanedValue: '-123456789.6%',
      locale: 'en-US',
      number: '−123,456,789.6%',
      type: 'number',
      value: number,
    })
    expect(
      formatPercent(12.34, { locale: 'en-US', returnAria: true })
    ).toMatchObject({
      aria: '12.34 percent',
      cleanedValue: '12.34%',
      locale: 'en-US',
      number: '12.34%',
      type: 'number',
      value: 12.34,
    })
    expect(
      formatPercent('', { decimals: 1, locale: 'en-US', returnAria: true })
    ).toMatchObject({
      aria: '–%',
      cleanedValue: '–%',
      locale: 'en-US',
      number: '–%',
      type: 'number',
      value: '–',
    })
    expect(
      formatPercent(null, {
        decimals: 1,
        locale: 'en-US',
        returnAria: true,
      })
    ).toMatchObject({
      aria: '–%',
      cleanedValue: '–%',
      locale: 'en-US',
      number: '–%',
      type: 'number',
      value: '–',
    })
    expect(
      formatPercent(undefined, {
        decimals: 1,
        locale: 'en-US',
        returnAria: true,
      })
    ).toMatchObject({
      aria: '–%',
      cleanedValue: '–%',
      locale: 'en-US',
      number: '–%',
      type: 'number',
      value: '–',
    })
  })
})

describe('NumberFormat minus sign', () => {
  it.each([
    ['number', formatNumber],
    ['currency', formatCurrency],
    ['percent', formatPercent],
  ])(
    'should use the same minus sign for Norwegian and English %s values',
    (_, formatter) => {
      expect(formatter(-0.9, { locale: 'nb-NO' }).charAt(0)).toBe('−')
      expect(formatter(-0.9, { locale: 'en-GB' }).charAt(0)).toBe('−')
    }
  )

  it('should preserve normalized percent parts and ARIA output', () => {
    const result = formatPercent(-0.9, {
      locale: 'nb-NO',
      returnAria: true,
    })

    expect(result).toMatchObject({
      number: '−0,9 %',
      aria: '−0,9 prosent',
    })
  })

  it.each([
    ['number', formatNumber],
    ['currency', formatCurrency],
    ['percent', formatPercent],
  ])('should normalize copied %s values', (_, formatter) => {
    for (const locale of ['nb-NO', 'en-GB']) {
      for (const cleanCopyValue of [false, true]) {
        const result = formatter(-0.9, {
          locale,
          returnAria: true,
          cleanCopyValue,
        })

        expect(result.cleanedValue.charAt(0)).toBe('-')
      }
    }
  })

  it.each([false, true])(
    'should normalize copied currency-before-sign values with cleanCopyValue=%s',
    (cleanCopyValue) => {
      const result = formatCurrency(-1234.5, {
        currency: 'CHF',
        locale: 'de-CH',
        returnAria: true,
        cleanCopyValue,
      })

      expect(result.cleanedValue).toContain('-')
      expect(result.cleanedValue).not.toContain('−')
    }
  )
})

describe('NumberFormat cleanNumber', () => {
  it('should not clean up', () => {
    expect(cleanNumber(-12345.67)).toBe(-12345.67)
    expect(cleanNumber('prefix -123.00 suffix')).toBe('-123.00')
    expect(cleanNumber(undefined)).toBe(undefined)
    expect(cleanNumber(null)).toBe(null)
  })

  it.each([
    ['number', formatNumber(-1234.5, { locale: 'nb-NO' })],
    [
      'currency',
      formatCurrency(-1234.5, {
        currency: 'CHF',
        locale: 'de-CH',
      }),
    ],
    ['percent', formatPercent(-1234.5, { locale: 'en-GB' })],
  ])('should preserve the sign of formatted %s values', (_, formatted) => {
    expect(String(cleanNumber(formatted)).charAt(0)).toBe('-')
  })

  it('should not clean up if only a dot is given', () => {
    expect(cleanNumber('prefix -12.345 suffix')).toBe('-12345')
  })

  it('should clean up danish/german style', () => {
    expect(cleanNumber('prefix -12.345,678 suffix')).toBe('-12345.678')
    expect(cleanNumber('prefix -12.345.678 suffix')).toBe('-12345678')
  })

  it('should clean up usa style', () => {
    expect(cleanNumber('prefix -1,234,567.891 suffix')).toBe(
      '-1234567.891'
    )
  })

  it('should clean based on options', () => {
    expect(
      cleanNumber('NOK 123,1234 kr', {
        thousandsSeparator: ' ',
        decimalSeparator: ',',
      })
    ).toBe('123.1234')

    expect(
      cleanNumber('NOK 1234,1234 kr', {
        thousandsSeparator: ' ',
        decimalSeparator: ',',
      })
    ).toBe('1234.1234')

    expect(
      cleanNumber('NOK 1 234,1234 kr', {
        thousandsSeparator: ' ',
        decimalSeparator: ',',
      })
    ).toBe('1234.1234')

    expect(
      cleanNumber('NOK 1 234.1234 kr', {
        thousandsSeparator: ' ',
        decimalSeparator: ',',
      })
    ).toBe('1234.1234')

    expect(
      cleanNumber('NOK 123. kr', {
        thousandsSeparator: ' ',
        decimalSeparator: ',',
      })
    ).toBe('123.')

    expect(
      cleanNumber('NOK 123,12 kr', {
        thousandsSeparator: ' ',
        decimalSeparator: ',',
      })
    ).toBe('123.12')

    expect(
      cleanNumber('NOK 123,1 kr', {
        thousandsSeparator: ' ',
        decimalSeparator: ',',
      })
    ).toBe('123.1')

    expect(
      cleanNumber('NOK 123, kr', {
        thousandsSeparator: ' ',
        decimalSeparator: ',',
      })
    ).toBe('123.')

    expect(
      cleanNumber('NOK 1234.567 kr', {
        thousandsSeparator: ',',
        decimalSeparator: '.',
      })
    ).toBe('1234.567')

    expect(
      cleanNumber('NOK 1234 567,0123 kr', {
        prefix: 'NOK ',
        suffix: ' kr',
      })
    ).toBe('1234567.0123')
  })

  it('should clean up Norwegian style (SI style (French version))', () => {
    expect(cleanNumber('prefix -12 345,678 suffix')).toBe('-12345.678')
    expect(cleanNumber('prefix -1 234 567,891 suffix')).toBe(
      '-1234567.891'
    )
  })

  it('should clean up English style (SI style (English version))', () => {
    expect(cleanNumber('prefix -1 234 567.891 suffix')).toBe(
      '-1234567.891'
    )
  })

  it('should clean up swiss style', () => {
    expect(cleanNumber("prefix -1'234'567.891 suffix")).toBe(
      '-1234567.891'
    )
  })

  it('should clean up ireland style', () => {
    expect(cleanNumber('prefix -12.345·678 suffix')).toBe('-12345.678')
    expect(cleanNumber('prefix -1,234,567·891 suffix')).toBe(
      '-1234567.891'
    )
  })

  it('should clean up spain style', () => {
    expect(cleanNumber("prefix -12.345'678 suffix")).toBe('-12345.678')
    expect(cleanNumber("prefix -1.234.567'891 suffix")).toBe(
      '-1234567.891'
    )
  })
})

describe('getFallbackCurrencyDisplay should', () => {
  it('default to narrowSymbol', () => {
    expect(getFallbackCurrencyDisplay()).toBe('narrowSymbol')
  })

  it('return narrowSymbol when locale is nb-NO', () => {
    expect(getFallbackCurrencyDisplay('nb-NO')).toBe('narrowSymbol')
  })

  it('default to code on invalid locale', () => {
    const locale = 'invalid' as InternalLocale
    expect(getFallbackCurrencyDisplay(locale)).toBe('code')
  })

  it('default to given display', () => {
    expect(getFallbackCurrencyDisplay('nb-NO', 'name')).toBe('name')
  })
})

describe('getDecimalSeparator should', () => {
  it('default to comma', () => {
    expect(getDecimalSeparator()).toBe(',')
  })

  it('return comma when locale is nb-NO', () => {
    expect(getDecimalSeparator('nb-NO')).toBe(',')
  })

  it('return comma when locale is sv-SE', () => {
    expect(getDecimalSeparator('sv-SE')).toBe(',')
  })

  it('return comma when locale is da-DK', () => {
    expect(getDecimalSeparator('da-DK')).toBe(',')
  })

  it('return dot when locale is en-GB', () => {
    expect(getDecimalSeparator('en-GB')).toBe('.')
  })

  it('return dot when locale is en-US', () => {
    expect(getDecimalSeparator('en-US')).toBe('.')
  })
})

describe('getThousandsSeparator should', () => {
  it('default to space', () => {
    expect(getThousandsSeparator()).toBe(' ')
  })

  it('return space when locale is nb-NO', () => {
    expect(getThousandsSeparator('nb-NO')).toBe(' ')
  })

  it('return space when locale is sv-SE', () => {
    expect(getThousandsSeparator('sv-SE')).toBe(' ')
  })

  it('return space when locale is da-DK', () => {
    expect(getThousandsSeparator('da-DK')).toBe('.')
  })

  it('return space when locale is de-DE', () => {
    expect(getThousandsSeparator('de-DE')).toBe('.')
  })

  it('return space when locale is en-GB', () => {
    expect(getThousandsSeparator('en-GB')).toBe(',')
  })

  it('return space when locale is en-US', () => {
    expect(getThousandsSeparator('en-US')).toBe(',')
  })
})

describe('Intl.NumberFormat', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should be created once per locale and options', () => {
    const spy = vi.spyOn(Intl, 'NumberFormat')

    getDecimalSeparator('fr-CH')
    getDecimalSeparator('fr-CH')
    getThousandsSeparator('fr-CH')

    expect(spy).toHaveBeenCalledTimes(1)

    getCurrencySymbol('fr-CH', 'EUR')

    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('should not reuse a formatter for options that Intl rejects', () => {
    const format = (maximumFractionDigits: number) =>
      formatNumber(1234.5678, {
        locale: 'nb-NO',
        options: { maximumFractionDigits },
      })

    format(null)

    expect(format(NaN)).toBe('1234.5678')
    expect(format(Infinity)).toBe('1234.5678')
  })
})

describe('getCurrencySymbol should', () => {
  it('default to space', () => {
    expect(getCurrencySymbol()).toBe('kr')
  })

  it('return kr when locale is nb-NO', () => {
    expect(getCurrencySymbol('nb-NO')).toBe('kr')
  })

  it('return NOK when locale is sv-SE', () => {
    expect(getCurrencySymbol('sv-SE')).toBe('NOK')
  })

  it('return NOK when locale is da-DK', () => {
    expect(getCurrencySymbol('da-DK')).toBe('NOK')
  })

  it('return NOK when locale is en-GB', () => {
    expect(getCurrencySymbol('en-GB')).toBe('NOK')
  })

  it('return NOK when locale is en-US', () => {
    expect(getCurrencySymbol('en-US')).toBe('NOK')
  })
})

describe('countDecimals should', () => {
  it('return 0 when falsy value is given', () => {
    expect(countDecimals('')).toBe(0)
    expect(countDecimals(null)).toBe(0)
    expect(countDecimals(undefined)).toBe(0)
  })

  it('return decimals count for string', () => {
    expect(countDecimals('1.2')).toBe(1)
    expect(countDecimals('1.23')).toBe(2)
    expect(countDecimals('1.01')).toBe(2)
    expect(countDecimals('1.00')).toBe(2)
  })

  it('return decimals count for float', () => {
    expect(countDecimals(1.2)).toBe(1)
    expect(countDecimals(1.23)).toBe(2)
    expect(countDecimals(1.01)).toBe(2)
  })

  it('return 0 when 1.0 is given (we cannot determine better in JS)', () => {
    expect(countDecimals(1.0)).toBe(0)
  })

  it('return 0 when wrong decimal is given', () => {
    expect(countDecimals('1,2')).toBe(0)
  })

  it('allow defining other decimal separator', () => {
    const decimalSeparator = ','
    expect(countDecimals('1,2', decimalSeparator)).toBe(1)
    expect(countDecimals('1,23', decimalSeparator)).toBe(2)
    expect(countDecimals('1,01', decimalSeparator)).toBe(2)
    expect(countDecimals('1,00', decimalSeparator)).toBe(2)
  })
})

describe('rounding', () => {
  describe('roundHalfEven', () => {
    it('should handle 0 input value', () => {
      expect(roundHalfEven(0, 2)).toEqual(0)
    })

    it('should handle 0 input value and 0 decimal places', () => {
      expect(roundHalfEven(0, 0)).toEqual(0)
    })

    it('should handle 0 decimal places [1]', () => {
      expect(roundHalfEven(1.234, 0)).toEqual(1)
    })

    it('should handle 0 decimal places [2]', () => {
      expect(roundHalfEven(2.9, 0)).toEqual(3)
    })

    it('should handle 0 decimal places [3]', () => {
      expect(roundHalfEven(2.5, 0)).toEqual(2)
    })

    it('should handle 0 decimal places [4]', () => {
      expect(roundHalfEven(3.5, 0)).toEqual(4)
    })

    it('should round to the specified number of decimal places', () => {
      expect(roundHalfEven(1.234, 1)).toEqual(1.2)
    })

    it('should round to 2 decimals when numDecimals is omitted', () => {
      expect(roundHalfEven(12.345)).toEqual(12.34)
    })

    it('should handle negative fractions', () => {
      expect(roundHalfEven(-1.2345, 2)).toEqual(-1.23)
    })

    it("should handle '5 case' [1]", () => {
      expect(roundHalfEven(100.435, 2)).toEqual(100.44)
    })

    it("should handle '5 case' [2]", () => {
      expect(roundHalfEven(100.465, 2)).toEqual(100.46)
    })

    it("should handle '5 case' [3]", () => {
      expect(roundHalfEven(100.405, 2)).toEqual(100.4)
    })

    it('should work for integers', () => {
      expect(roundHalfEven(1234, 2)).toEqual(1234)
    })

    it('should work for negative integers', () => {
      expect(roundHalfEven(-1234, 2)).toEqual(-1234)
    })

    it('should work for negative numbers with N decimal places [1]', () => {
      expect(roundHalfEven(-104.8936316, 6)).toEqual(-104.893632)
    })

    it('should work for negative numbers with N decimal places [2]', () => {
      expect(roundHalfEven(-83.0715644, 7)).toEqual(-83.0715644)
    })

    it('should work even if numDecimals > number of digits after decimal in the input', () => {
      expect(roundHalfEven(1.2, 4)).toEqual(1.2)
    })

    it('should handle numbers with exponential', () => {
      expect(roundHalfEven(1e-7, 6)).toEqual(0)
      expect(roundHalfEven(1e-6, 6)).toEqual(0.000001)
      expect(roundHalfEven(12e-6, 6)).toEqual(0.000012)
      expect(roundHalfEven(0.1e-1)).toEqual(0.01)
      expect(roundHalfEven(11.1e-1, 0)).toEqual(1)
    })
  })
})

describe('formatPhoneNumber', () => {
  it('should format phone number correctly', () => {
    const { number } = formatPhoneNumber('12345678', { returnAria: true })
    expect(number).toBe('12 34 56 78')
  })

  it('should format a phone number with single country code', () => {
    const result = formatPhoneNumber('+1 23456789', { returnAria: true })
    expect(result.number).toBe('+1 23 45 67 89')
    expect(result.aria).toBe('+1 23 45 67 89')
  })

  it('should format a phone number with three country code digits', () => {
    const result = formatPhoneNumber('+358 23456789', { returnAria: true })
    expect(result.number).toBe('+358 23 45 67 89')
    expect(result.aria).toBe('+358 23 45 67 89')
  })

  it('should format a phone number with slash in country code', () => {
    const result = formatPhoneNumber('+44-1534 12345678', {
      returnAria: true,
    })
    expect(result.number).toBe('+44 (1534) 12 34 56 78')
    expect(result.aria).toBe('+44 (1534) 12 34 56 78')
  })

  it('should format a long number', () => {
    const result = formatPhoneNumber('+358 123456789123456789', {
      returnAria: true,
    })
    expect(result.number).toBe('+358 12 34 56 78 91 23 45 67 89')
    expect(result.aria).toBe('+358 12 34 56 78 91 23 45 67 89')
  })

  it('should format a phone number without country code', () => {
    const result = formatPhoneNumber('12345678', { returnAria: true })
    expect(result.number).toBe('12 34 56 78')
    expect(result.aria).toBe('12 34 56 78')
  })

  it('should format a short phone number', () => {
    const result = formatPhoneNumber('12345', { returnAria: true })
    expect(result.number).toBe('12345')
    expect(result.aria).toBe('12 34 5')
  })

  it('should format a special phone number starting with 8', () => {
    const result = formatPhoneNumber('80022222', { returnAria: true })
    expect(result.number).toBe('800 22 222')
    expect(result.aria).toBe('80 02 22 22')
  })

  it('should handle invalid characters in phone number', () => {
    const result = formatPhoneNumber('+47 123-456-78', {
      returnAria: true,
    })
    expect(result.number).toBe('+47 12 34 56 78')
    expect(result.aria).toBe('+47 12 34 56 78')
  })

  it('should handle empty input', () => {
    const result = formatPhoneNumber('', { returnAria: true })
    expect(result.number).toBe('–')
    expect(result.aria).toBe('–')
  })

  it('should handle null input', () => {
    const result = formatPhoneNumber(null, { returnAria: true })
    expect(result.number).toBe('–')
    expect(result.aria).toBe('–')
  })

  it('should handle undefined input', () => {
    const result = formatPhoneNumber(undefined, { returnAria: true })
    expect(result.number).toBe('–')
    expect(result.aria).toBe('–')
  })

  it.each(countries.map(({ cdc, i18n }) => [`${i18n.en}`, cdc]))(
    'should handle %s country code',
    (_, cdc) => {
      const result = formatPhoneNumber(`+${cdc} 12345678`, {
        returnAria: true,
      })

      if (cdc.includes('-')) {
        cdc = cdc.replace(
          /([\d]{1,2})-([\d]{1,6})/,
          '$1 ($2)'
        ) as CountryCdc
      }

      expect(result.number).toBe(`+${cdc} 12 34 56 78`)
      expect(result.aria).toBe(`+${cdc} 12 34 56 78`)
    }
  )

  describe('Norway', () => {
    it('should format the country code without space', () => {
      const result = formatPhoneNumber('+4712345678', { returnAria: true })
      expect(result.number).toBe('+47 12 34 56 78')
      expect(result.aria).toBe('+47 12 34 56 78')
    })

    it('should not treat bare 47 as country code', () => {
      const result = formatPhoneNumber('4712345678', { returnAria: true })
      expect(result.number).toBe('47 12 34 56 78')
      expect(result.aria).toBe('47 12 34 56 78')
    })

    it('should not treat 47 as country code for 8-digit numbers starting with 47', () => {
      const result = formatPhoneNumber('47123456', { returnAria: true })
      expect(result.number).toBe('47 12 34 56')
      expect(result.aria).toBe('47 12 34 56')
    })

    it('should format the country code with 00', () => {
      const result = formatPhoneNumber('004712345678', {
        returnAria: true,
      })
      expect(result.number).toBe('+47 12 34 56 78')
      expect(result.aria).toBe('+47 12 34 56 78')
    })

    it('should format the country code with +', () => {
      const result = formatPhoneNumber('+47 12345678', {
        returnAria: true,
      })
      expect(result.number).toBe('+47 12 34 56 78')
      expect(result.aria).toBe('+47 12 34 56 78')
    })
  })

  describe('formatBankAccountNumberByType', () => {
    describe('norwegianBban (default)', () => {
      it('should format 11-digit Norwegian BBAN', () => {
        const result = formatBankAccountNumberByType('20001234567')
        expect(result.number).toBe('2000 12 34567')
        expect(result.aria).toBe('2 0 0 0 1 2 3 4 5 6 7')
      })

      it('should default to norwegianBban when no type is given', () => {
        const result = formatBankAccountNumberByType('20001234567')
        expect(result.number).toBe('2000 12 34567')
      })

      it('should strip non-digit characters', () => {
        const result = formatBankAccountNumberByType('2000 12 34567')
        expect(result.number).toBe('2000 12 34567')
      })
    })

    describe('swedishBban', () => {
      it('should format Swedish BBAN with clearing number and account', () => {
        const result = formatBankAccountNumberByType(
          '50001234567',
          'swedishBban'
        )
        expect(result.number).toBe('5000-1234567')
        expect(result.aria).toBe('5 0 0 0 1 2 3 4 5 6 7')
      })

      it('should format short Swedish BBAN (4 or fewer digits)', () => {
        const result = formatBankAccountNumberByType('5000', 'swedishBban')
        expect(result.number).toBe('5000')
      })

      it('should strip non-digit characters', () => {
        const result = formatBankAccountNumberByType(
          '5000-1234567',
          'swedishBban'
        )
        expect(result.number).toBe('5000-1234567')
      })
    })

    describe('swedishBankgiro', () => {
      it('should format 8-digit Bankgiro as XXXX-XXXX', () => {
        const result = formatBankAccountNumberByType(
          '59140129',
          'swedishBankgiro'
        )
        expect(result.number).toBe('5914-0129')
        expect(result.aria).toBe('5 9 1 4 0 1 2 9')
      })

      it('should format 7-digit Bankgiro as XXX-XXXX', () => {
        const result = formatBankAccountNumberByType(
          '5914012',
          'swedishBankgiro'
        )
        expect(result.number).toBe('591-4012')
        expect(result.aria).toBe('5 9 1 4 0 1 2')
      })

      it('should return unformatted for other lengths', () => {
        const result = formatBankAccountNumberByType(
          '123456',
          'swedishBankgiro'
        )
        expect(result.number).toBe('123456')
      })

      it('should strip non-digit characters', () => {
        const result = formatBankAccountNumberByType(
          '5914-0129',
          'swedishBankgiro'
        )
        expect(result.number).toBe('5914-0129')
      })
    })

    describe('swedishPlusgiro', () => {
      it('should format 7-digit Plusgiro with dash before check digit', () => {
        const result = formatBankAccountNumberByType(
          '1263664',
          'swedishPlusgiro'
        )
        expect(result.number).toBe('126366-4')
        expect(result.aria).toBe('1 2 6 3 6 6 4')
      })

      it('should format 8-digit Plusgiro with dash before check digit', () => {
        const result = formatBankAccountNumberByType(
          '12636641',
          'swedishPlusgiro'
        )
        expect(result.number).toBe('1263664-1')
        expect(result.aria).toBe('1 2 6 3 6 6 4 1')
      })

      it('should format 3-digit Plusgiro with dash before check digit', () => {
        const result = formatBankAccountNumberByType(
          '123',
          'swedishPlusgiro'
        )
        expect(result.number).toBe('12-3')
        expect(result.aria).toBe('1 2 3')
      })

      it('should format 2-digit Plusgiro', () => {
        const result = formatBankAccountNumberByType(
          '12',
          'swedishPlusgiro'
        )
        expect(result.number).toBe('1-2')
        expect(result.aria).toBe('1 2')
      })

      it('should return single digit unformatted', () => {
        const result = formatBankAccountNumberByType(
          '5',
          'swedishPlusgiro'
        )
        expect(result.number).toBe('5')
      })

      it('should strip non-digit characters', () => {
        const result = formatBankAccountNumberByType(
          '126366-4',
          'swedishPlusgiro'
        )
        expect(result.number).toBe('126366-4')
      })
    })

    describe('iban', () => {
      it('should format IBAN in groups of 4', () => {
        const result = formatBankAccountNumberByType(
          'NO9386011117947',
          'iban'
        )
        expect(result.number).toBe('NO93 8601 1117 947')
      })

      it('should format full-length IBAN', () => {
        const result = formatBankAccountNumberByType(
          'DE89370400440532013000',
          'iban'
        )
        expect(result.number).toBe('DE89 3704 0044 0532 0130 00')
      })

      it('should generate aria one character at a time', () => {
        const result = formatBankAccountNumberByType(
          'NO9386011117947',
          'iban'
        )
        expect(result.aria).toBe('N O 9 3 8 6 0 1 1 1 1 7 9 4 7')
      })

      it('should strip non-alphanumeric characters', () => {
        const result = formatBankAccountNumberByType(
          'NO93 8601 1117 947',
          'iban'
        )
        expect(result.number).toBe('NO93 8601 1117 947')
      })
    })

    describe('absent values', () => {
      it('should handle undefined', () => {
        const result = formatBankAccountNumberByType(undefined)
        expect(result.number).toBe('–')
        expect(result.aria).toBe('–')
      })

      it('should handle empty string', () => {
        const result = formatBankAccountNumberByType('')
        expect(result.number).toBe('–')
        expect(result.aria).toBe('–')
      })
    })

    describe('screen reader output', () => {
      // Grouped digits are spoken as compound numbers ("20" as "twenty"),
      // which cannot be transcribed back to the original account number.
      it.each([
        ['norwegianBban', '20001234567'],
        ['swedishBban', '50001234567'],
        ['swedishBankgiro', '59140129'],
        ['swedishPlusgiro', '1263664'],
        ['iban', 'NO9386011117947'],
      ] as const)(
        'should never group characters for %s',
        (type, value) => {
          const { aria } = formatBankAccountNumberByType(value, type)

          expect(aria.split(' ').every((part) => part.length === 1)).toBe(
            true
          )
        }
      )

      it('should keep every character of the value, in order', () => {
        const { aria } = formatBankAccountNumberByType('20001234567')

        expect(aria.replace(/ /g, '')).toBe('20001234567')
      })
    })
  })

  describe('E.164 spaceless numbers', () => {
    it('should detect Swedish country code from spaceless E.164', () => {
      const result = formatPhoneNumber('+46701234567', {
        returnAria: true,
      })
      expect(result.number).toBe('+46 70 12 34 56 7')
      expect(result.aria).toBe('+46 70 12 34 56 7')
    })

    it('should detect Finnish country code from spaceless E.164', () => {
      const result = formatPhoneNumber('+35823456789', {
        returnAria: true,
      })
      expect(result.number).toBe('+358 23 45 67 89')
      expect(result.aria).toBe('+358 23 45 67 89')
    })

    it('should detect US country code from spaceless E.164', () => {
      const result = formatPhoneNumber('+12025551234', {
        returnAria: true,
      })
      expect(result.number).toBe('+1 20 25 55 12 34')
      expect(result.aria).toBe('+1 20 25 55 12 34')
    })

    it('should detect country code from 00-prefixed spaceless number', () => {
      const result = formatPhoneNumber('004612345678', {
        returnAria: true,
      })
      expect(result.number).toBe('+46 12 34 56 78')
      expect(result.aria).toBe('+46 12 34 56 78')
    })

    it('should detect dashed CDC from spaceless E.164', () => {
      const result = formatPhoneNumber('+16841234567', {
        returnAria: true,
      })
      expect(result.number).toBe('+1 (684) 12 34 56 7')
      expect(result.aria).toBe('+1 (684) 12 34 56 7')
    })

    it('should format dashed CDC with 800-number correctly', () => {
      const result = formatPhoneNumber('+168480022222', {
        returnAria: true,
      })
      expect(result.number).toBe('+1 (684) 800 22 222')
      expect(result.aria).toBe('+1 (684) 80 02 22 22')
    })

    it('should not detect country code from non-00 international prefixes', () => {
      // "011" (US/Canada IDD prefix) is ambiguous and should not be parsed
      const result = formatPhoneNumber('0114712345678', {
        returnAria: true,
      })
      expect(result.number).toBe('01 14 71 23 45 67 8')
      expect(result.aria).toBe('01 14 71 23 45 67 8')
    })
  })

  describe('unrecognized values', () => {
    it('should still display a plain text value', () => {
      const result = formatPhoneNumber('hello', { returnAria: true })
      expect(result.number).toBe('hello')
      expect(result.aria).toBe('hello')
    })

    it('should format a bare number without country code', () => {
      const result = formatPhoneNumber('4712345678', {
        returnAria: true,
      })
      expect(result.number).toBe('47 12 34 56 78')
      expect(result.aria).toBe('47 12 34 56 78')
    })
  })
})

describe('resolveLocale', () => {
  it('should return LOCALE when locale is null', () => {
    expect(resolveLocale(null)).toBe(LOCALE)
  })

  it('should return LOCALE when locale is empty string', () => {
    expect(resolveLocale('')).toBe(LOCALE)
  })

  it('should return the given locale when it is a specific value', () => {
    expect(resolveLocale('en-US')).toBe('en-US')
  })

  it('should return LOCALE when locale is "auto" and window is undefined', () => {
    const originalWindow = globalThis.window
    delete (globalThis as Record<string, unknown>).window

    expect(resolveLocale('auto')).toBe(LOCALE)

    globalThis.window = originalWindow
  })
})

describe('options', () => {
  it('does not change the given options object', () => {
    const options = { maximumFractionDigits: 1 }

    expect(formatCurrency(1234.5, { locale, options })).toBe(
      '1\u00A0234,50 kr'
    )
    expect(formatNumber(1234.5, { locale, options })).toBe('1\u00A0234,5')
    expect(formatPercent(12.5, { locale, options })).toBe('12,5\u00A0%')
    expect(options).toEqual({ maximumFractionDigits: 1 })
  })

  it('formats with a frozen options object', () => {
    const options = Object.freeze({ maximumFractionDigits: 1 })

    expect(formatCurrency(1234.5, { locale, options })).toBe(
      '1\u00A0234,50 kr'
    )
    expect(formatPercent(12.5, { locale, options })).toBe('12,5\u00A0%')
  })
})
