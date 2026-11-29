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
import { convertStringToDate } from '../../../../components/date-picker/DatePickerCalc'
import { isValid, parseISO } from 'date-fns'

export type ValueDateProps = StringValueProps & {
  variant?: 'long' | 'short' | 'numeric'
  locale?: AnyLocale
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

// Else a value that is not a date is shown as 1 January 1970
function isReadableDate(value: string) {
  return (
    !value ||
    typeof value !== 'string' ||
    Boolean(convertStringToDate(value, { strictDateFormat: true }))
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

function formatCustomDate(value: string, dateFormat: string): string {
  try {
    // A value that is not ISO is in the given date format
    const date =
      typeof value !== 'string' || isValid(parseISO(value))
        ? new Date(value)
        : convertStringToDate(value, {
            dateFormat,
            strictDateFormat: true,
          })

    if (!date || isNaN(date.getTime())) {
      return value
    }

    // JavaScript reads an ISO calendar date as UTC midnight. A timestamp,
    // in contrast, identifies an instant and should keep its local date.
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value)
    const year = dateOnly ? date.getUTCFullYear() : date.getFullYear()
    const month = dateOnly ? date.getUTCMonth() : date.getMonth()
    const day = dateOnly ? date.getUTCDate() : date.getDate()

    return dateFormat
      .replace('yyyy', year.toString())
      .replace('MM', String(month + 1).padStart(2, '0'))
      .replace('dd', String(day).padStart(2, '0'))
  } catch (error) {
    return value // Return original value if formatting fails
  }
}

withComponentMarkers(DateComponent, {
  _supportsSpacingProps: true,
})

export default DateComponent
