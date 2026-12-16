import { useCallback, useContext } from 'react'
import type { ValueStringProps as StringValueProps } from '../String'
import StringValue from '../String'
import useTranslation from '../../hooks/useTranslation'
import type { AnyLocale } from '../../../../shared/Context'
import SharedContext from '../../../../shared/Context'

import { parseRangeValue } from '../../Field/Date'
import {
  formatDate,
  formatDateRange,
} from '../../../../components/date-format/DateFormatUtils'
import { DEFAULT_DATE_FORMAT } from '../../Field/DateOfBirth/DateOfBirth'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'
import {
  convertValueToDate,
  normalizeDateFormat,
} from '../../../../components/date-picker/DatePickerCalc'
import { format } from 'date-fns'

export type ValueDateProps = StringValueProps & {
  /**
   * Defines the variant of the date. Can be `long`, `short` or `numeric`. Defaults to `long`.
   */
  variant?: 'long' | 'short' | 'numeric'
  /**
   * Defines the locale of the date. Defaults to the locale from context, which is `nb-NO` unless set.
   */
  locale?: AnyLocale
  /**
   * Defines the date format for handling the internal date value. The default value is `yyyy-MM-dd`.
   */
  dateFormat?: string
}

function DateComponent(props: ValueDateProps) {
  const translations = useTranslation().Date
  const { locale: contextLocale } = useContext(SharedContext)
  const locale = props.locale ?? contextLocale
  const { dateFormat, variant = 'long' } = props
  const options = convertVariantToDateStyle(variant)

  const toInput = useCallback(
    (value: string) => {
      if (!value) {
        return undefined
      }

      // Range values contains the pipe separator in the middle
      const isRange = /\|/.test(value)

      if (isRange) {
        const [startDate, endDate] = parseRangeValue(value)

        if (!isReadableDate(startDate) || !isReadableDate(endDate)) {
          return value
        }

        // Show the date that is set, when the range only has one of them
        if (!startDate || !endDate) {
          const date = startDate || endDate

          return date ? formatDate(date, { locale, options }) : undefined
        }

        return formatDateRange({ startDate, endDate }, { locale, options })
      }

      // If custom dateFormat is provided, use it instead of the variant
      if (dateFormat && dateFormat !== DEFAULT_DATE_FORMAT) {
        return formatCustomDate(value, dateFormat)
      }

      if (!isReadableDate(value)) {
        return value
      }

      return formatDate(value, { locale, options })
    },
    [locale, options, dateFormat]
  )

  const stringProps: ValueDateProps = {
    ...props,
    defaultLabel: props.defaultLabel ?? translations.label,
    toInput,
  }
  return <StringValue {...stringProps} />
}

// Else a value that is not a date is not shown at all
function isReadableDate(value: string) {
  return (
    !value ||
    typeof value !== 'string' ||
    Boolean(convertValueToDate(value))
  )
}

function convertVariantToDateStyle(
  variant: ValueDateProps['variant']
): Intl.DateTimeFormatOptions {
  if (variant === 'long') {
    return { dateStyle: 'long' }
  }
  if (variant === 'short') {
    return { dateStyle: 'medium' }
  }

  return { dateStyle: 'short' }
}

// Else a value such as 2024/02/01, from a Field.Date returnFormat, is not
// formatted. An ISO value is not read again: convertValueToDate already
// refused it, for example 2028-02-30, and new Date() would move it to
// another day.
function parseOtherDate(value: string): Date | null {
  if (typeof value !== 'string' || /^[+-]?\d{4,6}-\d{2}/.test(value)) {
    return null
  }

  const date = new Date(value)
  return isNaN(date.getTime()) ? null : date
}

function formatCustomDate(value: string, dateFormat: string): string {
  try {
    // A date without a time is read as local midnight, so it keeps its
    // calendar day in every time zone. A timestamp keeps its local day.
    const date =
      convertValueToDate(value, [dateFormat]) ?? parseOtherDate(value)

    if (!date) {
      return value
    }

    // Write the date like DatePicker writes its returnFormat
    return format(date, normalizeDateFormat(dateFormat))
  } catch (error) {
    return value // An unsupported date format, such as YYYY, throws
  }
}

withComponentMarkers(DateComponent, {
  _supportsSpacingProps: true,
})

export default DateComponent
