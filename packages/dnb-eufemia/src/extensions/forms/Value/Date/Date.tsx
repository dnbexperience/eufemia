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
  convertStringToDate,
  normalizeDateFormat,
} from '../../../../components/date-picker/DatePickerCalc'
import { format } from 'date-fns'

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
    Boolean(convertValueToDate(value))
  )
}

// Read the value like DatePicker reads its date (see useDates):
// as ISO first, then in the date format, then in the common formats.
// strictDateFormat only skips the warning for a value that is not a date.
function convertValueToDate(value: string, dateFormat?: string): Date {
  return (
    (dateFormat &&
      convertStringToDate(value, {
        dateFormat,
        strictDateFormat: true,
      })) ||
    convertStringToDate(value, { strictDateFormat: true })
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
    // A date without a time is read as local midnight, so it keeps its
    // calendar day in every time zone. A timestamp keeps its local day.
    const date = convertValueToDate(value, dateFormat)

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
