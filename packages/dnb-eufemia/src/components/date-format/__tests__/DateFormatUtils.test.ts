// @vitest-environment node

import type { DateFormatOptions } from '../DateFormatUtils'
import {
  formatDate,
  formatDateRange,
  getOsloDate,
  getRelativeTime,
  getRelativeTimeNextUpdateMs,
  parseDuration,
  formatDuration,
  isValidDuration,
  getDateTimeSeparator,
  convertNumberToDate,
} from '../DateFormatUtils'

describe('DateFormatUtils', () => {
  describe('formatDate', () => {
    it('formats a date using locale options', () => {
      const opts: DateFormatOptions = {
        locale: 'en-GB',
        options: { dateStyle: 'short' },
      }
      expect(formatDate('2024-10-05', opts)).toBe('05/10/2024')
    })

    it('accepts Date objects and falls back to default locale', () => {
      const d = new Date('2024-10-06T00:00:00.000Z')
      // Default locale uses a short date style like day.month.year
      expect(formatDate(d)).toMatch(/\d{2}[./]\d{2}[./]\d{4}/)
    })

    it('formats dates using Intl.DateTimeFormat', () => {
      const OriginalDateTimeFormat = Intl.DateTimeFormat
      const spy = vi
        .spyOn(Intl, 'DateTimeFormat')
        .mockImplementation(function (...args) {
          return new OriginalDateTimeFormat(...args)
        } as typeof Intl.DateTimeFormat)

      formatDate('2024-10-05', {
        locale: 'en-GB',
        options: { dateStyle: 'short' },
      })

      expect(spy).toHaveBeenCalledWith(
        'en-GB',
        expect.objectContaining({ dateStyle: 'short' })
      )

      spy.mockRestore()
    })

    it('hides year for any dateStyle when hideCurrentYear and date is in current year', () => {
      const now = new Date('2025-06-15T12:00:00.000Z')
      vi.useFakeTimers({ now: now.getTime() })

      const dateInCurrentYear = '2025-02-04'
      const dateOtherYear = '2024-02-04'

      for (const dateStyle of [
        'full',
        'long',
        'medium',
        'short',
      ] as const) {
        const sameYear = formatDate(dateInCurrentYear, {
          locale: 'en-GB',
          options: { dateStyle },
          hideCurrentYear: true,
        })
        expect(sameYear).not.toContain('2025')
        expect(sameYear).toMatch(/\d{1,2}/)

        const otherYear = formatDate(dateOtherYear, {
          locale: 'en-GB',
          options: { dateStyle },
          hideCurrentYear: true,
        })
        expect(otherYear).toContain('2024')
      }

      vi.useRealTimers()
    })

    it('checks the year in the time zone of the formatted date with hideCurrentYear', () => {
      vi.useFakeTimers({ now: new Date('2026-06-15T12:00:00.000Z') })

      // Still 2025 locally, but already 1 January 2026 in Auckland
      const result = formatDate('2025-12-31T12:00:00Z', {
        locale: 'en-GB',
        options: { dateStyle: 'medium', timeStyle: 'short' },
        timeZone: 'Pacific/Auckland',
        hideCurrentYear: true,
      })

      vi.useRealTimers()

      expect(result).toBe('1 Jan, 01:00')
    })

    it('always hides year when hideYear is true', () => {
      const dateInCurrentYear = '2025-02-04'
      const dateOtherYear = '2024-02-04'

      for (const dateStyle of [
        'full',
        'long',
        'medium',
        'short',
      ] as const) {
        const currentYear = formatDate(dateInCurrentYear, {
          locale: 'en-GB',
          options: { dateStyle },
          hideYear: true,
        })
        expect(currentYear).not.toContain('2025')
        expect(currentYear).toMatch(/\d{1,2}/)

        const otherYear = formatDate(dateOtherYear, {
          locale: 'en-GB',
          options: { dateStyle },
          hideYear: true,
        })
        expect(otherYear).not.toContain('2024')
        expect(otherYear).toMatch(/\d{1,2}/)
      }
    })

    it('preserves leading zeros with dateStyle short and hideYear', () => {
      const result = formatDate('2026-08-01', {
        locale: 'nb-NO',
        options: { dateStyle: 'short' },
        hideYear: true,
      })
      expect(result).toBe('01.08')
    })

    it('preserves leading zeros with dateStyle short and hideYear for en-GB', () => {
      const result = formatDate('2026-08-01', {
        locale: 'en-GB',
        options: { dateStyle: 'short' },
        hideYear: true,
      })
      expect(result).toBe('01/08')
    })

    it('returns an empty string for an invalid date', () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => null)

      expect(formatDate('2026-02-30')).toBe('')
      expect(formatDate('not a date')).toBe('')
      expect(formatDate(new Date('invalid'))).toBe('')
      expect(formatDate(20261301)).toBe('')

      log.mockRestore()
    })

    it('keeps the calendar day of a date without a time in any time zone', () => {
      for (const timeZone of [
        'UTC',
        'Europe/Oslo',
        'Asia/Tokyo',
        'Pacific/Auckland',
        'America/Los_Angeles',
      ]) {
        expect(
          formatDate('2026-03-29', { locale: 'nb-NO', timeZone })
        ).toBe('29.03.2026')
      }
    })

    it('formats an instant in the given time zone', () => {
      expect(
        formatDate('2026-03-28T23:30:00Z', {
          locale: 'nb-NO',
          timeZone: 'Europe/Oslo',
        })
      ).toBe('29.03.2026')
      expect(
        formatDate('2026-03-29T00:30:00+01:00', {
          locale: 'nb-NO',
          timeZone: 'UTC',
        })
      ).toBe('28.03.2026')
    })
  })

  describe('convertNumberToDate', () => {
    beforeEach(() => {
      vi.spyOn(console, 'log').mockImplementation(() => null)
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('reads a number with up to 8 digits as a date', () => {
      expect(convertNumberToDate(20250801)).toEqual(new Date(2025, 7, 1))
    })

    it('does not read a number with up to 8 digits as a timestamp', () => {
      expect(convertNumberToDate(20251301)).toBeNull()
      expect(convertNumberToDate(99999999)).toBeNull()
      expect(convertNumberToDate(1)).toBeNull()
      expect(convertNumberToDate(-1)).toBeNull()
      expect(convertNumberToDate(NaN)).toBeNull()
    })

    it('reads a number with more than 8 digits as a timestamp', () => {
      expect(convertNumberToDate(100000000)?.toISOString()).toBe(
        '1970-01-02T03:46:40.000Z'
      )
      expect(convertNumberToDate(1791412200000)?.toISOString()).toBe(
        '2026-10-07T22:30:00.000Z'
      )
      expect(convertNumberToDate(-315619200000)?.toISOString()).toBe(
        '1960-01-01T00:00:00.000Z'
      )
    })
  })

  describe('getDateTimeSeparator', () => {
    it('returns locale-appropriate separator for Norwegian', () => {
      const separator = getDateTimeSeparator('nb-NO', 'long', 'short')
      expect(separator).toBe(' kl. ')
    })

    it('returns locale-appropriate separator for British English', () => {
      const separator = getDateTimeSeparator('en-GB', 'long', 'short')
      expect(separator).toBe(' at ')
    })

    it('returns locale-appropriate separator for US English', () => {
      const separator = getDateTimeSeparator('en-US', 'long', 'short')
      expect(separator).toBe(' at ')
    })

    it('returns different separators based on dateStyle', () => {
      const shortSeparator = getDateTimeSeparator(
        'nb-NO',
        'short',
        'short'
      )
      const longSeparator = getDateTimeSeparator('nb-NO', 'long', 'short')

      expect(shortSeparator).toBe(', ')
      expect(longSeparator).toBe(' kl. ')
    })

    it('handles invalid locale by using browser fallback', () => {
      const separator = getDateTimeSeparator('xx-XX', 'long', 'short')
      expect(typeof separator).toBe('string')
      expect(separator.length).toBeGreaterThan(0)
    })

    it('returns fallback separator when Intl fails', () => {
      const separator = getDateTimeSeparator('en-GB', undefined, undefined)
      expect(typeof separator).toBe('string')
      expect(separator.length).toBeGreaterThan(0)
    })
  })

  describe('formatDateRange', () => {
    it('formats a date range using formatRange when available', () => {
      const opts: DateFormatOptions = {
        locale: 'en-GB',
        options: { dateStyle: 'long' },
      }
      // We cannot assert exact string because the i18n API may vary per environment,
      // but we can assert it contains both formatted dates separated by something
      const res = formatDateRange(
        { startDate: '2024-10-01', endDate: '2024-10-31' },
        opts
      )
      expect(res).toContain('2024')
    })

    it('returns an empty string when a date is invalid', () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => null)

      expect(
        formatDateRange({ startDate: '2026-02-30', endDate: '2026-03-10' })
      ).toBe('')
      expect(
        formatDateRange({ startDate: '2026-03-01', endDate: 'not a date' })
      ).toBe('')

      log.mockRestore()
    })
  })

  describe('getRelativeTime', () => {
    beforeAll(() => {
      vi.useFakeTimers({ now: new Date('2024-10-05T12:00:00.000Z') })
    })
    afterAll(() => {
      vi.useRealTimers()
    })

    it('returns past time in words', () => {
      const past = new Date('2024-10-05T11:00:00.000Z')
      const res = getRelativeTime(past, 'en', {
        numeric: 'always',
        style: 'long',
      })
      expect(typeof res).toBe('string')
      expect(res).toMatch(/hour|minute|second/)
    })

    it('returns future time in words', () => {
      const future = new Date('2024-10-05T13:30:00.000Z')
      const res = getRelativeTime(future, 'en', {
        numeric: 'always',
        style: 'long',
      })
      expect(res).toMatch(/in|minute|hour|second/)
    })

    it('uses custom relativeTimeReference Date for relative time calculation', () => {
      const referenceDate = new Date('2024-10-05T12:00:00.000Z')
      const past = new Date('2024-10-05T11:00:00.000Z')
      const res = getRelativeTime(
        past,
        'en',
        {
          numeric: 'always',
          style: 'long',
        },
        undefined,
        referenceDate
      )
      expect(res).toMatch(/hour|minute|second/)
      expect(res).toMatch(/ago|since/)
    })

    it('uses custom relativeTimeReference function for relative time calculation', () => {
      const referenceDate = new Date('2024-10-05T12:00:00.000Z')
      const past = new Date('2024-10-05T11:00:00.000Z')
      const relativeTimeReferenceFn = () => referenceDate
      const res = getRelativeTime(
        past,
        'en',
        {
          numeric: 'always',
          style: 'long',
        },
        undefined,
        relativeTimeReferenceFn
      )
      expect(res).toMatch(/hour|minute|second/)
      expect(res).toMatch(/ago|since/)
    })

    it('defaults to current time when relativeTimeReference is not provided', () => {
      const past = new Date('2024-10-05T11:00:00.000Z')
      const res = getRelativeTime(past, 'en', {
        numeric: 'always',
        style: 'long',
      })
      expect(typeof res).toBe('string')
      expect(res).toMatch(/hour|minute|second/)
    })

    it('switches to the larger unit when the rounded value reaches it', () => {
      const reference = new Date('2024-10-05T12:00:00.000Z')
      const second = 1000
      const minute = 60 * second
      const hour = 60 * minute
      const day = 24 * hour

      const format = (ms: number) =>
        getRelativeTime(
          new Date(reference.getTime() + ms),
          'en',
          undefined,
          'long',
          reference
        )

      expect(format(59.6 * second)).toBe('in 1 minute')
      expect(format(-59.6 * second)).toBe('1 minute ago')
      expect(format(59.5 * minute)).toBe('in 1 hour')
      expect(format(-59.5 * minute)).toBe('1 hour ago')
      expect(format(23.6 * hour)).toBe('in 1 day')
      expect(format(-23.6 * hour)).toBe('1 day ago')
      expect(format(6.6 * day)).toBe('in 1 week')
      expect(format(-6.6 * day)).toBe('1 week ago')
      expect(format(364 * day)).toBe('in 1 year')
      expect(format(-364 * day)).toBe('1 year ago')

      expect(format(59.4 * second)).toBe('in 59 seconds')
      expect(format(-59.4 * second)).toBe('59 seconds ago')
      expect(format(30 * day)).toBe('in 4 weeks')
      expect(format(31 * day)).toBe('in 1 month')
      expect(format(-340 * day)).toBe('11 months ago')
    })
  })

  describe('getRelativeTimeNextUpdateMs', () => {
    it('schedules the update for when the unit changes', () => {
      const reference = new Date('2024-10-05T12:00:00.000Z')

      // "in 1 minute" turns into "in 59 seconds" at 59.5 seconds
      const future = new Date(reference.getTime() + 61_000)
      expect(getRelativeTimeNextUpdateMs(future, reference)).toBe(1550)

      // "4 weeks ago" turns into "1 month ago" after 30.4375 days
      const past = new Date(reference.getTime() - 30 * 86_400_000)
      expect(getRelativeTimeNextUpdateMs(past, reference)).toBe(
        0.4375 * 86_400_000 + 50
      )
    })

    it('returns minimum threshold for seconds granularity', () => {
      const relativeTimeReference = new Date('2024-10-05T12:00:00.000Z')
      const date = new Date(relativeTimeReference.getTime() + 5_500) // 5.5s in future
      const ms = getRelativeTimeNextUpdateMs(date, relativeTimeReference)
      expect(ms).toBeGreaterThanOrEqual(500)
      expect(ms).toBeLessThan(2000)
    })

    it('returns a sane delay for larger units', () => {
      const relativeTimeReference = new Date('2024-10-05T12:00:00.000Z')
      const date = new Date(
        relativeTimeReference.getTime() + 60 * 60 * 1000
      ) // +1h
      const ms = getRelativeTimeNextUpdateMs(date, relativeTimeReference)
      expect(ms).toBeGreaterThan(1000)
    })

    it('accepts relativeTimeReference as a function', () => {
      const relativeTimeReference = new Date('2024-10-05T12:00:00.000Z')
      const relativeTimeReferenceFn = () => relativeTimeReference
      const date = new Date(relativeTimeReference.getTime() + 5_500) // 5.5s in future
      const ms = getRelativeTimeNextUpdateMs(date, relativeTimeReferenceFn)
      expect(ms).toBeGreaterThanOrEqual(500)
      expect(ms).toBeLessThan(2000)
    })

    it('defaults to current time when relativeTimeReference is not provided', () => {
      const date = new Date(Date.now() + 5_500) // 5.5s in future
      const ms = getRelativeTimeNextUpdateMs(date)
      expect(ms).toBeGreaterThanOrEqual(500)
    })
  })

  describe('parseDuration', () => {
    it('parses ISO 8601 durations', () => {
      expect(parseDuration('PT30S')).toBe(30_000)
      expect(parseDuration('PT2M')).toBe(120_000)
      expect(parseDuration('PT1H30M')).toBe(90 * 60 * 1000)
      expect(parseDuration('P1DT2H')).toBe(
        24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000
      )
      expect(parseDuration('P1W')).toBe(7 * 24 * 60 * 60 * 1000)
    })

    it('handles invalid or empty strings as 0', () => {
      expect(parseDuration('')).toBe(0)
      expect(parseDuration(null)).toBe(0)
      expect(parseDuration('INVALID')).toBe(0)
    })
  })

  describe('formatDuration', () => {
    type DurationFormatCtor = new (
      locales?: string | string[],
      options?: { style?: 'long' | 'short' | 'narrow' }
    ) => { format(value: Record<string, number>): string }
    type IntlWithDuration = typeof Intl & {
      DurationFormat?: DurationFormatCtor
    }
    const intlRef = Intl as IntlWithDuration
    const originalDuration = intlRef.DurationFormat

    beforeEach(() => {
      // Mock Intl.DurationFormat where available behavior is uncertain
      intlRef.DurationFormat = class {
        constructor(
          public locales?: string | string[],
          public options?: { style?: 'long' | 'short' | 'narrow' }
        ) {
          // touch props to avoid unused warnings
          void this.locales
          void this.options
        }
        format(obj: Record<string, number>): string {
          return Object.entries(obj)
            .filter(([, v]) => typeof v === 'number')
            .map(([k, v]) => `${v} ${k}`)
            .join(' ')
        }
      }
    })

    afterEach(() => {
      intlRef.DurationFormat = originalDuration
    })

    it('formats non-zero durations using Intl.DurationFormat when present', () => {
      const ms = parseDuration('PT1H30M20S')
      const str = formatDuration(ms, 'en', 'long', 'PT1H30M20S')
      expect(str).toContain('1 hours')
      expect(str).toContain('30 minutes')
      expect(str).toContain('20 seconds')
    })

    it('falls back to manual formatting when 0 and no output from formatter', () => {
      // Force formatter to return empty string for zero
      intlRef.DurationFormat = class {
        format() {
          return ''
        }
      }

      expect(formatDuration(0, 'en')).toBe('0')
    })

    it('manual fallback lists units when Intl.DurationFormat not available', () => {
      intlRef.DurationFormat = undefined
      const ms = parseDuration('PT2H15M')
      const str = formatDuration(ms, 'en')
      expect(str).toMatch(/2 hours/)
      expect(str).toMatch(/15 minutes/)
    })
  })

  describe('isValidDuration', () => {
    it('accepts valid ISO 8601 duration strings', () => {
      expect(isValidDuration('PT0S')).toBe(true)
      expect(isValidDuration('P1DT2H')).toBe(true)
      expect(isValidDuration('P1Y2M3W4D')).toBe(true)
      expect(isValidDuration('PT5H6M7S')).toBe(true)
    })

    it('rejects invalid strings', () => {
      expect(isValidDuration('')).toBe(false)
      expect(isValidDuration(null)).toBe(false)
      expect(isValidDuration('P')).toBe(false)
      expect(isValidDuration('PT')).toBe(false)
      expect(isValidDuration('INVALID')).toBe(false)
    })
  })

  describe('getOsloDate', () => {
    let previousTZ: string | undefined

    beforeEach(() => {
      previousTZ = process.env.TZ
    })

    afterEach(() => {
      process.env.TZ = previousTZ
    })

    it('returns Oslo date as UTC Date object with midnight when runtime is ahead of Oslo', () => {
      process.env.TZ = 'Pacific/Auckland'
      const date = new Date('2025-11-25T22:00:00.000Z') // 26th in Auckland, still 25th in Oslo
      const result = getOsloDate(date)
      expect(result).toBeInstanceOf(Date)
      expect(result.toISOString()).toBe('2025-11-25T00:00:00.000Z')
    })

    it('returns Oslo date as UTC Date object with midnight when runtime is behind Oslo', () => {
      process.env.TZ = 'America/New_York'
      const date = new Date('2025-11-25T02:00:00.000Z') // 24th in NYC, 25th in Oslo
      const result = getOsloDate(date)
      expect(result).toBeInstanceOf(Date)
      expect(result.toISOString()).toBe('2025-11-25T00:00:00.000Z')
    })
  })
})
