import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import { clsx } from 'clsx'
import StringField from '../String'
import type { FieldCompositionProps as CompositionFieldProps } from '../Composition'
import CompositionField from '../Composition'
import SelectionField from '../Selection'
import SharedContext from '../../../../shared/Context'
import {
  DEFAULT_DATE_FORMAT,
  splitValue,
  validateDateOfBirth,
} from './validators'

import useTranslation from '../../hooks/useTranslation'
import type {
  FieldPropsWithExtraValue,
  Validator,
  ValidatorWithCustomValidators,
} from '../../types'
import { formatDate } from '../../../../components/date-format/DateFormatUtils'
import { useFieldProps } from '../../hooks'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type AdditionalArgs = {
  day: string
  month: string
  year: string
}

type EventValues = {
  day?: string
  month?: string
  year?: string
}

export type DateOfBirthValidator = ValidatorWithCustomValidators<
  string,
  {
    dateOfBirthValidator: Validator<string>
  }
>

export type FieldDateOfBirthProps = Omit<
  FieldPropsWithExtraValue<string, AdditionalArgs, undefined | string>,
  'layout' | 'layoutOptions'
> & {
  /**
   * Using this prop you can disable the default validation.
   */
  validate?: boolean
  /**
   * Defines the date format. The default value is `yyyy-MM-dd`.
   */
  dateFormat?: string
  onDayChange?: (value: string | undefined) => void
  onMonthChange?: (value: string | undefined) => void
  onYearChange?: (value: string | undefined) => void
  /**
   * Custom validator function that is triggered when the user leaves a field (e.g., blurring a text input or closing a dropdown). The function can be either asynchronous or synchronous. The first parameter is the value, and the second parameter returns an object containing { errorMessages, connectWithPath, validators }. Defaults to date of birth validation, using `dateOfBirthValidator`. Can be disabled using `false`.
   */
  onBlurValidator?: DateOfBirthValidator | false
}

export { DEFAULT_DATE_FORMAT }

function DateOfBirth(props: FieldDateOfBirthProps) {
  const [, forceUpdate] = useReducer(() => ({}), {})
  const {
    errorDateOfBirth,
    errorDateOfBirthFuture,
    errorRequired,
    label,
    dayLabel,
    monthLabel,
    yearLabel,
    dayPlaceholder,
    monthPlaceholder,
    yearPlaceholder,
  } = useTranslation().DateOfBirth
  const { locale } = useContext(SharedContext)

  const { dateFormat = DEFAULT_DATE_FORMAT } = props

  const dayRef = useRef<FieldDateOfBirthProps['value']>(props?.emptyValue)
  const monthRef = useRef<FieldDateOfBirthProps['value']>(
    props?.emptyValue
  )
  const yearRef = useRef<FieldDateOfBirthProps['value']>(props?.emptyValue)

  const errorMessages = useMemo(() => {
    return {
      'Field.errorRequired': errorRequired,
      'Field.errorPattern': errorDateOfBirth,
      ...props.errorMessages,
    }
  }, [errorDateOfBirth, errorRequired, props.errorMessages])

  const provideAdditionalArgs = useCallback(
    (value: string) => {
      const [year, month, day] = splitValue(value, dateFormat)

      if (year && month && day) {
        return {
          year,
          month,
          day,
        }
      }

      return undefined
    },
    [dateFormat]
  )

  const dateOfBirthValidator = useCallback(
    (value: string) =>
      validateDateOfBirth(value, {
        dateFormat,
        errorDateOfBirth,
        errorDateOfBirthFuture,
      }),
    [errorDateOfBirth, errorDateOfBirthFuture, dateFormat]
  )

  const {
    onBlurValidator: propOnBlurValidator,
    onChangeValidator,
    value: propValue,
    space,
    ...otherProps
  } = props

  const onBlurValidator = useMemo(() => {
    if (propOnBlurValidator === false) {
      return undefined
    }

    if (typeof propOnBlurValidator === 'function') {
      // Prioritize the internal validator first; only then run the external one
      return (value: string, args) => {
        const coreResult = dateOfBirthValidator(value)
        if (coreResult instanceof Error) {
          return coreResult
        }
        return propOnBlurValidator(value, args)
      }
    }

    return dateOfBirthValidator
  }, [propOnBlurValidator, dateOfBirthValidator])

  const preparedProps: FieldDateOfBirthProps = useMemo(
    () => ({
      ...otherProps,
      value: propValue,
      errorMessages,
      onBlurValidator,
      onChangeValidator,
      exportValidators: { dateOfBirthValidator },
      provideAdditionalArgs,
    }),
    [
      otherProps,
      propValue,
      errorMessages,
      onBlurValidator,
      onChangeValidator,
      dateOfBirthValidator,
      provideAdditionalArgs,
    ]
  )

  const {
    id,
    className,
    fieldBlockProps: sharedFieldBlockProps,
    emptyValue,
    label: labelProp,
    width = 'large',
    help,
    labelSrOnly,
    labelSize,
    labelDescription,
    labelDescriptionInline,
    error,
    disabled,
    htmlAttributes,
    handleChange,
    onDayChange,
    onMonthChange,
    onYearChange,
    setHasFocus,
    value: fieldValue,
  } = useFieldProps(preparedProps)

  const prepareEventValues = useCallback(
    ({
      day = dayRef.current || emptyValue,
      month = monthRef.current || emptyValue,
      year = yearRef.current || emptyValue,
    }: EventValues = {}) => {
      return {
        year,
        month,
        day,
      }
    },
    [emptyValue]
  )

  const callOnChange = useCallback(
    (data: EventValues) => {
      const eventValues = prepareEventValues(data)
      handleChange(
        joinValue(
          [eventValues.year, eventValues.month, eventValues.day],
          dateFormat
        ),
        eventValues
      )
    },
    [prepareEventValues, handleChange, dateFormat]
  )

  const callOnBlurOrFocus = useCallback(
    (hasFocus: boolean) => {
      setHasFocus(hasFocus, undefined, prepareEventValues())
    },
    [prepareEventValues, setHasFocus]
  )

  useEffect(() => {
    if (fieldValue) {
      const [year, month, day] = splitValue(fieldValue, dateFormat)

      // Only update refs if they are empty or if the fieldValue represents a complete date
      // This prevents overriding user input while typing
      const currentValues = joinValue(
        [yearRef.current, monthRef.current, dayRef.current],
        dateFormat
      )
      const shouldUpdate =
        (!dayRef.current && !monthRef.current && !yearRef.current) ||
        fieldValue !== currentValues

      if (shouldUpdate) {
        dayRef.current = day
        monthRef.current = month
        yearRef.current = year

        forceUpdate()
      }
    } else {
      // Clear refs when the external value is reset (e.g. form reset).
      // Only clear when the refs still form a complete date, which means
      // the reset came from outside. During normal editing the individual
      // change handlers already set the cleared ref to emptyValue, so
      // joinValue will return undefined and we skip the clear.
      const currentValues = joinValue(
        [yearRef.current, monthRef.current, dayRef.current],
        dateFormat
      )

      if (currentValues) {
        dayRef.current = emptyValue
        monthRef.current = emptyValue
        yearRef.current = emptyValue

        forceUpdate()
      }
    }
  }, [fieldValue, dateFormat, emptyValue])

  const handleDayChange = useCallback(
    (value: string) => {
      const day = (dayRef.current = value || emptyValue)
      forceUpdate()

      callOnChange({ day, month: monthRef.current, year: yearRef.current })
      onDayChange?.(day)
    },
    [emptyValue, callOnChange, onDayChange]
  )

  const handleMonthChange = useCallback(
    (value: string) => {
      const month = (monthRef.current = value || emptyValue)
      forceUpdate()

      callOnChange({ day: dayRef.current, month, year: yearRef.current })
      onMonthChange?.(month)
    },
    [emptyValue, callOnChange, onMonthChange]
  )

  const handleYearChange = useCallback(
    (value: string) => {
      const year = (yearRef.current = value || emptyValue)
      forceUpdate()

      callOnChange({ day: dayRef.current, month: monthRef.current, year })
      onYearChange?.(year)
    },
    [emptyValue, callOnChange, onYearChange]
  )

  const normalizeDay = useCallback((value: string | undefined) => {
    if (!value) {
      return value
    }

    const trimmed = value.trim()
    if (/^[1-9]$/.test(trimmed)) {
      return trimmed.padStart(2, '0')
    }

    return trimmed
  }, [])

  const normalizeYear = useCallback((value: string | undefined) => {
    if (!value) {
      return value
    }

    const trimmed = value.trim()

    if (/^\d{1,2}$/.test(trimmed)) {
      const padded = trimmed.padStart(2, '0')
      const currentYear = new Date().getFullYear()
      const currentCentury = Math.floor(currentYear / 100) * 100
      let normalized = currentCentury + parseInt(padded, 10)

      if (normalized > currentYear) {
        normalized -= 100
      }

      return String(normalized)
    }

    return trimmed
  }, [])

  const handleOnBlur = useCallback(() => {
    callOnBlurOrFocus(false)
  }, [callOnBlurOrFocus])

  const handleDayBlur = useCallback(() => {
    const normalized = normalizeDay(dayRef.current)

    if (normalized && normalized !== dayRef.current) {
      handleDayChange(normalized)
    }

    handleOnBlur()
  }, [handleDayChange, handleOnBlur, normalizeDay])

  const handleYearBlur = useCallback(() => {
    const normalized = normalizeYear(yearRef.current)

    if (normalized && normalized !== yearRef.current) {
      handleYearChange(normalized)
    }

    handleOnBlur()
  }, [handleOnBlur, handleYearChange, normalizeYear])

  const handleOnFocus = useCallback(() => {
    callOnBlurOrFocus(true)
  }, [callOnBlurOrFocus])

  const compositionFieldProps: CompositionFieldProps = {
    ...sharedFieldBlockProps,
    // The inputs point to the status messages by this id
    id,
    className: clsx('dnb-forms-field-date-of-birth', className),
    error,
    // FieldBlock replaces {itemNo} and adds the labelSuffix
    label: labelProp ?? label,
    labelSrOnly,
    labelSize,
    labelDescription,
    labelDescriptionInline,
    space,
  }

  const months = useMemo(() => {
    return [...Array(12)].map((_, i) => {
      const nr = String(i + 1)
      const value = nr.padStart(2, '0')
      const title = capitalizeFirstLetter(
        formatDate(new Date(0, i, 1), {
          locale,
          options: { month: 'long' },
        })
      )

      return { value, title, searchContent: [title, nr, value] }
    })
  }, [locale])

  const onBlurAutocomplete = useCallback(
    (event: { value?: string }) => {
      // If the value is a number, find the corresponding month
      const nr = parseFloat(event.value ?? '')
      if (!isNaN(nr)) {
        const monthValue = months.find(
          (m) => parseFloat(m.value) === nr
        )?.value
        const month = monthValue || emptyValue
        monthRef.current = month
        forceUpdate()
        callOnChange({ month })
      } else {
        // If the value is a month name, find the corresponding value
        const monthValue = months.find(
          (m) => m.title === event.value
        )?.value
        if (monthValue) {
          monthRef.current = monthValue
          forceUpdate()
          callOnChange({ month: monthValue })
        }
      }
    },
    [callOnChange, emptyValue, months]
  )

  return (
    <CompositionField width={width} help={help} {...compositionFieldProps}>
      <StringField
        value={dayRef.current}
        autoComplete="bday-day"
        labelDescription={dayLabel}
        labelSize={labelSize}
        width="3.5rem" // Enough width for 2 digits and placeholder in large size
        inputMode="numeric"
        mask={[/[0-9]/, /[0-9]/]}
        placeholder={dayPlaceholder}
        onChange={handleDayChange}
        onFocus={handleOnFocus}
        onBlur={handleDayBlur}
        disabled={disabled}
        htmlAttributes={htmlAttributes}
      />
      <SelectionField
        className="dnb-forms-field-date-of-birth__month"
        value={monthRef.current}
        variant="autocomplete"
        labelDescription={monthLabel}
        labelSize={labelSize}
        width="10.75rem"
        placeholder=""
        autocompleteProps={{
          openOnFocus: true,
          icon: '',
          placeholder: monthPlaceholder,
          autoComplete: 'bday-month',
          independentWidth: true,
          search: { reorder: false },
          onBlur: onBlurAutocomplete,
        }}
        data={months}
        onChange={handleMonthChange}
        onFocus={handleOnFocus}
        onBlur={handleOnBlur}
        disabled={disabled}
        htmlAttributes={htmlAttributes}
      />
      <StringField
        value={yearRef.current}
        autoComplete="bday-year"
        labelDescription={yearLabel}
        width="stretch"
        inputMode="numeric"
        mask={[/[0-9]/, /[0-9]/, /[0-9]/, /[0-9]/]}
        placeholder={yearPlaceholder}
        onChange={handleYearChange}
        onFocus={handleOnFocus}
        onBlur={handleYearBlur}
        disabled={disabled}
        htmlAttributes={htmlAttributes}
      />
    </CompositionField>
  )
}

withComponentMarkers(DateOfBirth, {
  _supportsSpacingProps: undefined,
})

export default DateOfBirth

function capitalizeFirstLetter(s) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function joinValue(
  array: Array<string>,
  dateFormat = DEFAULT_DATE_FORMAT
) {
  const [year, month, day] = array
  if (!year || !month || !day) {
    return undefined
  }

  return dateFormat
    .replace('yyyy', year)
    .replace('MM', month)
    .replace('dd', day)
}
