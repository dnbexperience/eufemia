import type { AnyLocale } from '../../shared/Context'
import { LOCALE as defaultLocale } from '../../shared/defaults'
import { convertStringToDate } from '../date-picker/DatePickerCalc'
import type { DatePickerDateType } from '../date-picker/DatePickerContext'

// Type definitions for Intl.DurationFormat (newer API)
type DurationFormatInput = {
  years?: number
  months?: number
  weeks?: number
  days?: number
  hours?: number
  minutes?: number
  seconds?: number
}

type DurationFormatOptions = {
  style?: 'long' | 'short' | 'narrow'
}

type DurationFormat = {
  format(duration: DurationFormatInput): string
}

type DurationFormatConstructor = {
  new (locale?: string, options?: DurationFormatOptions): DurationFormat
}

// Augment the global Intl namespace with the newer DurationFormat API,
// which is not yet part of the bundled TypeScript lib definitions.
// Runtime availability is guarded with a try/catch where it is used.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Intl {
    const DurationFormat: DurationFormatConstructor
  }
}

export type DateFormatOptions = {
  /**
   * A string in [Intl.DateTimeFormat locale](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl#locales_argument) format. Duration formatting supports all locales using the browser's built-in internationalization. Defaults to `nb-NO`.
   */
  locale?: AnyLocale
  options?: Intl.DateTimeFormatOptions
  timeZone?: string
  /**
   * When `true`, the year is hidden if the date is in the current year, for any `dateStyle` (e.g. "4. feb." instead of "4. feb. 2025"). Defaults to `false`.
   */
  hideCurrentYear?: boolean
  /**
   * When `true`, the year is always hidden from the formatted date, for any `dateStyle`. Defaults to `false`.
   */
  hideYear?: boolean
}

type FormatDateInput = DatePickerDateType | number | string

/**
 * Reads a number as a date first (like 20250801), and as a timestamp in milliseconds otherwise.
 * A number with up to 8 digits is only read as a date, so an invalid one, such as 20251301, stays invalid.
 */
export function convertNumberToDate(value: number): Date {
  // Up to 8 digits can only be a date like 20250801 (NaN is handled here too)
  if (!(Math.abs(value) > 99999999)) {
    return convertStringToDate(String(value))
  }

  return (
    convertStringToDate(String(value), { strictDateFormat: true }) ??
    new Date(value)
  )
}

/**
 * Detects if a date string represents a UTC date
 * by checking if it ends with 'Z' or contains a timezone offset
 */
export function isUTCDateString(dateValue: string): boolean {
  // Check for UTC indicator 'Z' at the end
  if (dateValue.endsWith('Z')) {
    return true
  }

  // Check for timezone offset pattern (+HH:MM or -HH:MM or +HHMM or -HHMM)
  const timezonePattern = /[+-]\d{2}:?\d{2}$/
  if (timezonePattern.test(dateValue)) {
    // If it has a timezone offset, check if it's UTC (+00:00 or +0000)
    const offsetMatch = dateValue.match(/([+-]\d{2}:?\d{2})$/)?.[1]
    if (offsetMatch) {
      const normalizedOffset = offsetMatch.replace(':', '')
      return normalizedOffset === '+0000' || normalizedOffset === '-0000'
    }
  }

  return false
}

/**
 * Gets the locale-appropriate separator between date and time parts
 * by using Intl.DateTimeFormat.formatToParts()
 */
export function getDateTimeSeparator(
  locale: AnyLocale,
  dateStyle: Intl.DateTimeFormatOptions['dateStyle'],
  timeStyle: Intl.DateTimeFormatOptions['timeStyle']
): string {
  try {
    const formatter = new Intl.DateTimeFormat(locale, {
      dateStyle,
      timeStyle,
    })
    const parts = formatter.formatToParts(new Date())

    const datePartTypes = ['day', 'month', 'year', 'weekday']
    const timePartTypes = ['hour', 'minute', 'second', 'dayPeriod']

    for (let i = 0; i < parts.length; i++) {
      if (parts[i].type === 'literal') {
        const prevType = parts[i - 1]?.type
        const nextType = parts[i + 1]?.type

        // Found the literal between date parts and time parts
        if (
          datePartTypes.includes(prevType) &&
          timePartTypes.includes(nextType)
        ) {
          return parts[i].value
        }
      }
    }

    return ', ' // Fallback
  } catch {
    return ', '
  }
}

/**
 * Formats a date without the year by using formatToParts with the original
 * dateStyle, then stripping the year and any adjacent separators.
 * This preserves the locale-specific formatting (e.g. leading zeros for short style).
 */
function formatDateWithoutYear(
  date: Date,
  locale: AnyLocale,
  dateStyle: NonNullable<Intl.DateTimeFormatOptions['dateStyle']>,
  timeZone?: string
): string {
  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle,
    ...(timeZone ? { timeZone } : {}),
  })

  const parts = formatter.formatToParts(date)

  // Remove year parts and any adjacent literal separators
  const isYearType = (type: string) =>
    type === 'year' || type === 'relatedYear'

  const filtered: typeof parts = []
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]

    if (isYearType(part.type)) {
      continue
    }

    // Skip literal separators adjacent to the year
    if (part.type === 'literal') {
      const prev = parts[i - 1]
      const next = parts[i + 1]

      if (
        (prev && isYearType(prev.type)) ||
        (next && isYearType(next.type))
      ) {
        continue
      }
    }

    filtered.push(part)
  }

  return filtered.map((p) => p.value).join('')
}

export function formatDate(
  dateValue: FormatDateInput,
  {
    locale = defaultLocale,
    options = { dateStyle: 'short' },
    timeZone,
    hideCurrentYear,
    hideYear,
  }: DateFormatOptions = {}
) {
  // Preserve original string for UTC detection
  const originalString =
    typeof dateValue === 'string'
      ? dateValue
      : typeof dateValue === 'number'
        ? String(dateValue)
        : null

  const date =
    typeof dateValue === 'number'
      ? convertNumberToDate(dateValue)
      : convertStringToDate(dateValue)

  if (!date || isNaN(date.getTime())) {
    return ''
  }

  // If timeZone is explicitly provided, use it
  // Otherwise, if formatting time and input is UTC, use UTC timezone
  const finalOptions = { ...options }
  if (timeZone) {
    finalOptions.timeZone = timeZone
  } else if (
    options.timeStyle &&
    originalString &&
    isUTCDateString(originalString)
  ) {
    // When formatting time for a UTC date, preserve UTC timezone
    finalOptions.timeZone = 'UTC'
  }

  // A date without a time is a calendar day, so it keeps its day in any time zone
  if (
    !finalOptions.timeStyle &&
    typeof dateValue === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
  ) {
    delete finalOptions.timeZone
  }

  if (typeof Intl === 'undefined') {
    return date.toLocaleString(locale, finalOptions)
  }

  // Hide year: always hide when hideYear is true, or hide when hideCurrentYear is true and date is in current year
  const dateStyle = finalOptions.dateStyle
  const shouldHideYear =
    dateStyle &&
    (hideYear ||
      (hideCurrentYear &&
        // Use the year of the formatted date, which may be in another time zone
        Number(
          new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            timeZone: finalOptions.timeZone,
          }).format(date)
        ) === new Date().getFullYear()))

  if (shouldHideYear) {
    const datePart = formatDateWithoutYear(
      date,
      locale,
      dateStyle,
      finalOptions.timeZone
    )

    if (finalOptions.timeStyle) {
      const timeOnlyOptions: Intl.DateTimeFormatOptions = {
        timeStyle: finalOptions.timeStyle,
        ...(finalOptions.timeZone
          ? { timeZone: finalOptions.timeZone }
          : {}),
      }

      const timePart = new Intl.DateTimeFormat(
        locale,
        timeOnlyOptions
      ).format(date)

      const separator = getDateTimeSeparator(
        locale,
        dateStyle,
        finalOptions.timeStyle
      )

      return `${datePart}${separator}${timePart}`
    }
    return datePart
  }

  return new Intl.DateTimeFormat(locale, finalOptions).format(date)
}

export function formatDateRange(
  dates: { startDate: DatePickerDateType; endDate: DatePickerDateType },
  {
    locale = defaultLocale,
    options = { dateStyle: 'long' },
  }: DateFormatOptions = {}
) {
  const startDate = convertStringToDate(dates.startDate)
  const endDate = convertStringToDate(dates.endDate)

  if (!startDate || !endDate) {
    return ''
  }

  if (typeof Intl !== 'undefined') {
    return new Intl.DateTimeFormat(locale, options).formatRange(
      startDate,
      endDate
    )
  }

  const startDateString = startDate.toLocaleString(locale, options)
  const endDateString = endDate.toLocaleString(locale, options)

  return `${startDateString}-${endDateString}`
}

// Set of constants that represent how many ms per unit
const timeUnitsInMs = {
  seconds: 1000,
  minutes: 60_000,
  hours: 3_600_000,
  days: 86_400_000,
  weeks: 604_800_000,
  months: 30.4375 * 86_400_000, // avg month (365.25 / 12 days)
  years: 365.25 * 86_400_000, // avg year including leap years
} as const
export type DateFormatRelativeTimeUnit = keyof typeof timeUnitsInMs

/**
 * Returns a relative time string, e.g. "3 days ago"
 *
 * Note: The dateStyle prop maps to Intl.RelativeTimeFormat styles in an intuitive way:
 * - short -> narrow (most abbreviated, e.g., "2t, 30m")
 * - medium -> short (medium abbreviation, e.g., "2 t, 30 min")
 * - long -> long (full words, e.g., "2 hours, 30 minutes")
 */
export function getRelativeTime(
  date: Date,
  locale: AnyLocale = defaultLocale,
  options: Intl.RelativeTimeFormatOptions = {
    numeric: 'always',
    style: 'long',
  },
  dateStyle?: Intl.DateTimeFormatOptions['dateStyle'],
  relativeTimeReference?: Date | (() => Date)
) {
  // Map dateStyle to RelativeTimeFormat style for consistent styling
  // short -> narrow (most abbreviated), medium -> short (medium abbreviation), long -> long (full words)
  const relativeTimeOptions: Intl.RelativeTimeFormatOptions = {
    ...options,
    style:
      dateStyle === 'short'
        ? 'narrow'
        : dateStyle === 'medium'
          ? 'short'
          : 'long',
  }
  try {
    const relativeTimeFormatter = new Intl.RelativeTimeFormat(
      locale,
      relativeTimeOptions
    )

    const nowDate =
      relativeTimeReference instanceof Date
        ? relativeTimeReference
        : typeof relativeTimeReference === 'function'
          ? relativeTimeReference()
          : new Date()

    const msDateDifference = date.getTime() - nowDate.getTime()
    const timeUnit = getTimeUnit(msDateDifference)

    const timeUnitDifference = Math.round(
      msDateDifference / timeUnitsInMs[timeUnit]
    )

    return relativeTimeFormatter.format(timeUnitDifference, timeUnit)
  } catch (error) {
    return formatDate(date, {
      locale,
      options: dateStyle ? { dateStyle } : undefined,
    })
  }
}

/**
 * Calculates the optimal delay in milliseconds until the relative time label
 * is expected to change next. Uses the same unit logic as getRelativeTime,
 * and schedules the update at the next rounding threshold to minimize re-renders.
 */
export function getRelativeTimeNextUpdateMs(
  date: Date,
  relativeTimeReference: Date | (() => Date) = new Date()
): number {
  const nowDate =
    relativeTimeReference instanceof Date
      ? relativeTimeReference
      : typeof relativeTimeReference === 'function'
        ? relativeTimeReference()
        : new Date()
  const diff = date.getTime() - nowDate.getTime()
  if (!Number.isFinite(diff)) {
    return 1000
  }

  const unit = getTimeUnit(diff)
  const unitMs = timeUnitsInMs[unit]
  const v = diff / unitMs
  const msUntilRoundingFlip = (v - (Math.round(v) - 0.5)) * unitMs

  // The label also changes when the time crosses a unit threshold
  const abs = Math.abs(diff)
  const msUntilUnitChange = Math.min(
    ...UNIT_THRESHOLDS.map(([limit]) =>
      diff > 0 ? abs - limit : limit - abs
    ).filter((ms) => ms >= 0)
  )

  const msUntilFlip = Math.min(msUntilRoundingFlip, msUntilUnitChange)
  const min = unit === 'seconds' ? 500 : 1000

  // Cap to max 32-bit signed int to avoid setTimeout overflow
  return Math.min(Math.max(min, Math.floor(msUntilFlip) + 50), 2147483647)
}

// Switch to the larger unit before the rounded value would reach it,
// so that e.g. 59.5 seconds is shown as 1 minute instead of 60 seconds
const UNIT_THRESHOLDS: ReadonlyArray<
  [number, DateFormatRelativeTimeUnit]
> = [
  [59.5 * timeUnitsInMs.seconds, 'seconds'],
  [59.5 * timeUnitsInMs.minutes, 'minutes'],
  [23.5 * timeUnitsInMs.hours, 'hours'],
  [6.5 * timeUnitsInMs.days, 'days'],
  [timeUnitsInMs.months, 'weeks'],
  [11.5 * timeUnitsInMs.months, 'months'],
]

function getTimeUnit(msDifference: number): DateFormatRelativeTimeUnit {
  const abs = Math.abs(msDifference)
  return UNIT_THRESHOLDS.find(([limit]) => abs < limit)?.[1] ?? 'years'
}

// ISO 8601 duration regex pattern (defined once)
// Supports: P(optional: Y years, M months, W weeks, D days)T(optional: H hours, M minutes, S seconds)
const DURATION_PATTERN =
  // eslint-disable-next-line security/detect-unsafe-regex -- each optional group is terminated by a distinct literal (Y/M/W/D/H/S), so the quantifiers cannot overlap (no ReDoS)
  /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/

/**
 * Parses an ISO 8601 duration string (e.g., "PT2H30M", "P1DT2H30M")
 * and returns the duration in milliseconds
 */
export function parseDuration(durationString: string): number {
  if (!durationString || typeof durationString !== 'string') {
    return 0
  }

  const match = durationString.match(DURATION_PATTERN)
  if (!match) {
    return 0
  }

  const [
    ,
    years = '0',
    months = '0',
    weeks = '0',
    days = '0',
    hours = '0',
    minutes = '0',
    seconds = '0',
  ] = match

  return (
    parseInt(years, 10) * timeUnitsInMs.years +
    parseInt(months, 10) * timeUnitsInMs.months +
    parseInt(weeks, 10) * timeUnitsInMs.weeks +
    parseInt(days, 10) * timeUnitsInMs.days +
    parseInt(hours, 10) * timeUnitsInMs.hours +
    parseInt(minutes, 10) * timeUnitsInMs.minutes +
    parseInt(seconds, 10) * timeUnitsInMs.seconds
  )
}

/**
 * Builds duration object for Intl.DurationFormat based on milliseconds and original string
 */
function buildDurationObject(
  durationMs: number,
  originalDurationString?: string
): DurationFormatInput {
  // If we have the original string, parse it directly to preserve exact units
  if (originalDurationString) {
    const match = originalDurationString.match(DURATION_PATTERN)
    if (match) {
      const [, years, months, weeks, days, hours, minutes, seconds] = match
      const result: DurationFormatInput = {}

      if (years !== undefined && years !== '0') {
        result.years = parseInt(years, 10)
      }
      if (months !== undefined && months !== '0') {
        result.months = parseInt(months, 10)
      }
      if (weeks !== undefined && weeks !== '0') {
        result.weeks = parseInt(weeks, 10)
      }
      if (days !== undefined && days !== '0') {
        result.days = parseInt(days, 10)
      }
      if (hours !== undefined && hours !== '0') {
        result.hours = parseInt(hours, 10)
      }
      if (minutes !== undefined && minutes !== '0') {
        result.minutes = parseInt(minutes, 10)
      }
      if (seconds !== undefined && seconds !== '0') {
        result.seconds = parseInt(seconds, 10)
      }

      return result
    }
  }

  // Fallback to calculating from milliseconds
  const absDuration = Math.abs(durationMs)
  const units = {
    years: Math.floor(absDuration / timeUnitsInMs.years),
    months: Math.floor(
      (absDuration % timeUnitsInMs.years) / timeUnitsInMs.months
    ),
    weeks: Math.floor(
      (absDuration % timeUnitsInMs.months) / timeUnitsInMs.weeks
    ),
    days: Math.floor(
      (absDuration % timeUnitsInMs.weeks) / timeUnitsInMs.days
    ),
    hours: Math.floor(
      (absDuration % timeUnitsInMs.days) / timeUnitsInMs.hours
    ),
    minutes: Math.floor(
      (absDuration % timeUnitsInMs.hours) / timeUnitsInMs.minutes
    ),
    seconds: Math.floor(
      (absDuration % timeUnitsInMs.minutes) / timeUnitsInMs.seconds
    ),
  }

  if (durationMs === 0 && originalDurationString) {
    // For zero duration, preserve original structure
    const match = originalDurationString.match(DURATION_PATTERN)
    if (match) {
      const [, years, months, weeks, days, hours, minutes, seconds] = match
      const result: DurationFormatInput = {}
      // Check if the unit was specified in the original string (even if 0)
      // The regex groups will be undefined if not present, or a string if present
      if (years !== undefined) {
        result.years = 0
      }
      if (months !== undefined) {
        result.months = 0
      }
      if (weeks !== undefined) {
        result.weeks = 0
      }
      if (days !== undefined) {
        result.days = 0
      }
      if (hours !== undefined) {
        result.hours = 0
      }
      if (minutes !== undefined) {
        result.minutes = 0
      }
      if (seconds !== undefined) {
        result.seconds = 0
      }
      // If no units were specified, default to seconds
      return Object.keys(result).length > 0 ? result : { seconds: 0 }
    }
    return { seconds: 0 }
  }

  // Only include non-zero units for non-zero durations
  return Object.fromEntries(
    Object.entries(units).filter(([, value]) => value > 0)
  )
}

/**
 * Creates a duration formatter with fallback support
 */
function createDurationFormatter(
  locale: string,
  dateStyle?: Intl.DateTimeFormatOptions['dateStyle']
): DurationFormat | null {
  try {
    const DurationFormat = Intl.DurationFormat
    return new DurationFormat(locale, {
      style:
        dateStyle === 'short'
          ? 'narrow'
          : dateStyle === 'medium'
            ? 'short'
            : 'long',
    })
  } catch {
    return null
  }
}

/**
 * Formats a duration in milliseconds to a human-readable string
 * based on the locale and options
 */
export function formatDuration(
  durationMs: number,
  locale: AnyLocale = defaultLocale,
  dateStyle?: Intl.DateTimeFormatOptions['dateStyle'],
  originalDurationString?: string
): string {
  if (!Number.isFinite(durationMs)) {
    return '0 seconds'
  }

  const durationObject = buildDurationObject(
    durationMs,
    originalDurationString
  )

  // Try primary locale
  let formatter = createDurationFormatter(locale, dateStyle)
  if (formatter) {
    try {
      const result = formatter.format(durationObject)
      // For zero durations, Intl.DurationFormat might return empty string
      // so we need to check if it's empty and fall back to manual formatting
      if (result && result.trim() !== '') {
        return result
      }
    } catch {
      // Fallback to next formatter
    }
  }

  // Try English fallback
  formatter = createDurationFormatter('en', dateStyle)
  if (formatter) {
    try {
      const result = formatter.format(durationObject)
      if (result && result.trim() !== '') {
        return result
      }
    } catch {
      // Fallback to manual formatting
    }
  }

  // Ultimate fallback
  if (durationMs === 0) {
    return '0'
  }

  // Format non-zero durations
  const parts: string[] = []
  const unitLabels = {
    years: 'year',
    months: 'month',
    weeks: 'week',
    days: 'day',
    hours: 'hour',
    minutes: 'minute',
    seconds: 'second',
  }

  Object.entries(durationObject).forEach(([unit, value]) => {
    if (value > 0) {
      const label = unitLabels[unit as keyof typeof unitLabels]
      parts.push(`${value} ${label}${value === 1 ? '' : 's'}`)
    }
  })

  return parts.length > 0 ? parts.join(' ') : '0 seconds'
}

/**
 * Checks if a string is a valid ISO 8601 duration
 */
export function isValidDuration(durationString: string): boolean {
  if (!durationString || typeof durationString !== 'string') {
    return false
  }

  const match = durationString.match(DURATION_PATTERN)
  if (!match) {
    return false
  }

  const [, years, months, weeks, days, hours, minutes, seconds] = match
  // Must have at least one component (0 values are valid in ISO 8601)
  return !!(
    years !== undefined ||
    months !== undefined ||
    weeks !== undefined ||
    days !== undefined ||
    hours !== undefined ||
    minutes !== undefined ||
    seconds !== undefined
  )
}

export function getOsloDate(date: Date = new Date()): Date {
  const OSLO_TIMEZONE = 'Europe/Oslo'

  // en-CA matches the ISO date format yyyy-MM-dd
  const osloDateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: OSLO_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  const osloDateString = osloDateFormatter.format(date)
  // Parse the ISO date string and create a UTC Date object with midnight
  return new Date(osloDateString + 'T00:00:00.000Z')
}
