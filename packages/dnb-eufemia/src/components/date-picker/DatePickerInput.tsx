/**
 * Web DatePicker Component
 *
 */

import { useCallback, useContext, useMemo, useRef, useState } from 'react'
import type {
  ChangeEvent,
  ClipboardEvent,
  ElementType,
  FocusEvent,
  HTMLProps,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  RefObject,
} from 'react'

// date-fns
import { isValid as isValidFn, parseISO } from 'date-fns'

import { clsx } from 'clsx'
import SegmentedField, {
  type SegmentedFieldItem as MInputs,
  type SegmentedFieldValue as MValues,
} from '../input-masked/segmented-field/SegmentedField'
import Button from '../button/Button'
import type { ButtonProps } from '../Button'
import Input, { SubmitButton } from '../input/Input'
import type { InputElement, InputSize } from '../Input'
import { warn, validateDOMAttributes } from '../../shared/component-helper'
import { convertStringToDate } from './DatePickerCalc'
import DatePickerContext from './DatePickerContext'

import type { FormStatusBaseProps } from '../FormStatus'
import type { SkeletonShow } from '../Skeleton'
import type { DatePickerReturnObject } from './DatePickerProvider'
import type {
  DatePickerEventAttributes,
  DatePickerProps,
} from './DatePicker'
import { Context, useTranslation } from '../../shared'
import type { DatePickerInputDates } from './hooks/useInputDates'
import useInputDates from './hooks/useInputDates'
import useSelectedDateTitle from './hooks/useSelectedDateTitle'
import { formatDate } from '../date-format/DateFormatUtils'

type DatePickerInputProps = Omit<
  HTMLProps<HTMLInputElement>,
  | 'children'
  | 'ref'
  | 'value'
  | 'size'
  | 'onFocus'
  | 'onBlur'
  | 'onSubmit'
  | 'label'
> &
  FormStatusBaseProps & {
    maskOrder?: DatePickerProps['maskOrder']
    maskPlaceholder?: DatePickerProps['maskPlaceholder']
    separatorRegExp?: RegExp
    submitProps?: Record<string, unknown>
    isRange?: boolean
    /**
     * The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default` / `null`.
     */
    size?: InputSize
    /**
     * Gives you the possibility to use a plain/vanilla `<input />` HTML element by defining it as a string `inputElement="input"`, a React element, or a render function `inputElement={(internalProps) => (<Return />)}`. Can also be used in circumstances where the masked input should not be used, e.g. in testing environments. Defaults to custom masked input.
     */
    inputElement?: InputElement
    /**
     * If set to `true`, an overlaying skeleton with animation will be shown.
     */
    skeleton?: SkeletonShow
    stretch?: boolean
    /**
     * To open the date-picker by default. Defaults to `false`.
     */
    open?: boolean
    showInput?: boolean
    onSubmit?: (event: MouseEvent<HTMLButtonElement>) => void
    onChange?: (
      event: DatePickerReturnObject<ChangeEvent<HTMLInputElement>>
    ) => void
    /**
     * Will be called once the input gets focus.
     */
    onFocus?: (
      event: DatePickerReturnObject<FocusEvent<HTMLInputElement>>
    ) => void
    /**
     * Will be called once the input loses focus.
     */
    onBlur?: (
      event: DatePickerReturnObject<FocusEvent<HTMLInputElement>>
    ) => void
    triggerProps?: Partial<
      Pick<
        ButtonProps,
        'variant' | 'text' | 'icon' | 'iconPosition' | 'size'
      >
    >
    /** @internal */
    _omitInputShellClass?: boolean
  }

export type DatePickerInvalidDates = {
  invalidDate?: string
  invalidStartDate?: string
  invalidEndDate?: string
}

const datePickerInputDefaultProps: DatePickerInputProps = {
  separatorRegExp: /[-/ ]/g,
  statusState: 'error',
  open: false,
}

function DatePickerInput(externalProps: DatePickerInputProps) {
  const props = { ...datePickerInputDefaultProps, ...externalProps }

  const {
    maskOrder: defaultMaskOrder,
    maskPlaceholder: defaultMaskPlaceholder,
  } = useTranslation().DatePicker

  const {
    isRange,
    maskOrder,
    separatorRegExp,
    id,
    title,
    submitProps,
    maskPlaceholder,
    onFocus,
    onBlur,
    onChange,
    onSubmit,
    onKeyDown,
    onKeyUp,
    showInput,
    inputElement,
    lang,
    disabled,
    skeleton,
    open,
    size,
    status,
    statusState,
    statusProps,
    triggerProps,
    _omitInputShellClass,
    'aria-label': groupAriaLabel,
    'aria-labelledby': groupAriaLabelledBy,

    ...attributes
  } = props
  const [focusState, setFocusState] = useState<string>('virgin')

  const invalidDatesRef = useRef<DatePickerInvalidDates>({
    invalidStartDate: null,
    invalidEndDate: null,
  })
  const isDateFullyFilledOutRef = useRef(false)

  const {
    updateDates,
    callOnChangeHandler,
    getReturnObject,
    startDate,
    endDate,
    props: { onType, label },
  } = useContext(DatePickerContext)

  const { inputDates, updateInputDates } = useInputDates({
    startDate,
    endDate,
  })

  const translation = useTranslation().DatePicker
  const { locale } = useContext(Context)

  const resolvedMaskOrder =
    maskOrder || (locale === 'en-US' ? 'mm/dd/yyyy' : defaultMaskOrder)

  const resolvedMaskPlaceholder =
    maskPlaceholder ||
    (locale === 'en-US' ? 'mm/dd/yyyy' : defaultMaskPlaceholder)

  const hasHadValidDate = isValidFn(startDate) || isValidFn(endDate)

  const modeDate = useMemo(
    () => ({
      startDate,
      endDate,
    }),
    [startDate, endDate]
  )

  const dateRefs = useRef<DatePickerInputDates>({
    startDay: '',
    startMonth: '',
    startYear: '',
    endDay: '',
    endMonth: '',
    endYear: '',
  })

  // Keep dateRefs in sync with inputDates on re-render
  syncDateRefs(dateRefs, inputDates)

  // Snapshot of last mask values to detect changed field reliably
  const lastMaskValuesRef = useRef<{
    start: { day: string; month: string; year: string }
    end: { day: string; month: string; year: string }
  }>({
    start: { day: '', month: '', year: '' },
    end: { day: '', month: '', year: '' },
  })

  const temporaryDates = useRef<Record<string, Date>>({
    startDate: undefined,
    endDate: undefined,
  })

  const focusMode = useRef<string>(undefined)

  // Build ordered parts from maskOrder (e.g., ['dd','mm','yyyy'])
  const orderedParts = useMemo(() => {
    return resolvedMaskOrder
      .split(separatorRegExp)
      .filter(Boolean)
      .map((p) =>
        p.toLowerCase().startsWith('d')
          ? 'day'
          : p.toLowerCase().startsWith('m')
            ? 'month'
            : 'year'
      ) as Array<'day' | 'month' | 'year'>
  }, [resolvedMaskOrder, separatorRegExp])

  // Extract delimiter from maskPlaceholder to align with visual format shown to user
  const delimiter = useMemo(() => {
    // Match common separator characters directly
    return resolvedMaskPlaceholder.match(/[./-]/)?.[0]
  }, [resolvedMaskPlaceholder])

  const getValues = useCallback(
    (mode: 'start' | 'end'): MValues<'day' | 'month' | 'year'> => {
      return {
        day: String(dateRefs.current[`${mode}Day`] || ''),
        month: String(dateRefs.current[`${mode}Month`] || ''),
        year: String(dateRefs.current[`${mode}Year`] || ''),
      }
    },
    []
  )

  const copyHandler = useCallback(
    (
      event: ClipboardEvent<HTMLInputElement>,
      mode: DatePickerEventAttributes['mode']
    ) => {
      const date = mode === 'end' ? endDate : startDate
      if (isValidFn(date)) {
        event.preventDefault()
        const valueToCopy = getCopyValue(date, locale)
        event.clipboardData.setData('text/plain', valueToCopy)
      }
    },
    [endDate, locale, startDate]
  )

  const pasteHandler = useCallback(
    async (event: ClipboardEvent<HTMLInputElement>) => {
      if (!focusMode.current) {
        return // Stop here
      }

      const success = (
        event.clipboardData ||
        (typeof window !== 'undefined' && window['clipboardData'])
      ).getData('text/plain')

      if (!success) {
        return // stop here
      }

      if (!hasFullDateStructure(success)) {
        return // stop here – let SegmentedField distribute the partial value
      }

      try {
        const maskFormat = resolvedMaskOrder.replace(/\//g, '-')
        const otherOrder = maskFormat.startsWith('y')
          ? 'dd-MM-yyyy'
          : 'yyyy-MM-dd'
        const possibleFormats = [maskFormat, otherOrder].flatMap(
          (format) => [
            format,
            format.replace(/-/g, '.'),
            format.replace(/-/g, '/'),
          ]
        )

        let date: Date
        let index = 0

        for (index; index < possibleFormats.length; ++index) {
          date = convertStringToDate(success, {
            dateFormat: possibleFormats[index],
            strictDateFormat: true,
          })

          if (date) {
            break
          }
        }

        if (!date) {
          return // stop here – let SegmentedField distribute the partial value
        }

        event.preventDefault()

        const mode =
          focusMode.current === 'start' ? 'startDate' : 'endDate'

        {
          invalidDatesRef.current = {
            ...invalidDatesRef.current,
            ...(mode === 'startDate'
              ? { invalidStartDate: null }
              : { invalidEndDate: null }),
          }

          // Update provider dates and tell the app about the new date
          updateDates(
            {
              [mode]: date,
              ...(!isRange && { endDate: date }),
            },
            (dates) => {
              callOnChangeHandler({
                event,
                ...dates,
                ...invalidDatesRef.current,
              })
            }
          )

          // Also update input fields so values reflect immediately
          const mm = String(date.getMonth() + 1).padStart(2, '0')
          const dd = String(date.getDate()).padStart(2, '0')
          const yyyy = String(date.getFullYear()).padStart(4, '0')
          const m = focusMode.current === 'start' ? 'start' : 'end'

          dateRefs.current[`${m}Day`] = dd
          dateRefs.current[`${m}Month`] = mm
          dateRefs.current[`${m}Year`] = yyyy
          updateInputDates({
            [`${m}Day`]: dd,
            [`${m}Month`]: mm,
            [`${m}Year`]: yyyy,
          })
        }
      } catch (error: unknown) {
        warn(error)
      }
    },
    [
      resolvedMaskOrder,
      updateDates,
      updateInputDates,
      callOnChangeHandler,
      isRange,
    ]
  )

  const buildInputs = useCallback(
    (mode: 'start' | 'end'): MInputs<'day' | 'month' | 'year'>[] => {
      const phChars = translation.placeholderCharacters || {
        day: 'd',
        month: 'm',
        year: 'y',
      }
      const byPart = (part: 'day' | 'month' | 'year') => {
        const len = part === 'year' ? 4 : 2
        const placeholder = String(
          phChars[part] || (part === 'year' ? 'y' : part[0])
        ).repeat(len)
        const labelBase = translation[part]
        const label = isRange
          ? `${translation[mode]} ${labelBase}`
          : labelBase
        const cls = `dnb-date-picker__input dnb-date-picker__input--${part}`
        const mask = new Array(len).fill(/[0-9]/)
        const spinButton =
          part === 'day'
            ? {
                min: 1,
                max: 31,
                getInitialValue: () => new Date().getDate(),
              }
            : part === 'month'
              ? {
                  min: 1,
                  max: 12,
                  getInitialValue: () => new Date().getMonth() + 1,
                }
              : {
                  min: 0,
                  max: 9999,
                  getInitialValue: () => new Date().getFullYear(),
                }
        return {
          id: part,
          label,
          placeholder,
          mask,
          spinButton,
          className: cls,
          inputMode: 'numeric' as const,
          onKeyDown,
          onKeyUp,
          onPaste: pasteHandler,
          onCopy: (e: ClipboardEvent<HTMLInputElement>) =>
            copyHandler(e, mode),
        }
      }
      return orderedParts.map((p) => byPart(p))
    },
    [
      isRange,
      orderedParts,
      onKeyDown,
      onKeyUp,
      pasteHandler,
      copyHandler,
      translation,
    ]
  )

  const callOnChangeAsInvalid = useCallback(
    (params: {
      endDate?: Date
      startDate?: Date
      event: ChangeEvent<HTMLInputElement>
    }) => {
      // Should fire if user has filled out an invalid date,
      // or if the date was valid. Like if the user has pressed backspace or removed the valid date.
      if (isDateFullyFilledOutRef.current || hasHadValidDate) {
        const datesFromContext = { startDate, endDate }

        const {
          startDate: derivedStartDate,
          endDate: derivedEndDate,
          event,
        } = {
          ...datesFromContext,
          ...params,
        }

        callOnChangeHandler({
          startDate: derivedStartDate,
          endDate: derivedEndDate,
          event,
          ...invalidDatesRef.current,
        })
      }
    },
    [callOnChangeHandler, hasHadValidDate, startDate, endDate]
  )

  const callOnChange = useCallback(
    ({
      startDate,
      endDate,
      event,
    }: {
      startDate?: Date
      endDate?: Date
      event:
        | ChangeEvent<HTMLInputElement>
        | KeyboardEvent<HTMLInputElement>
    }) => {
      const state = {}
      if (typeof startDate !== 'undefined' && isValidFn(startDate)) {
        state['startDate'] = startDate
      }
      if (!isRange) {
        endDate = startDate
      }
      if (typeof endDate !== 'undefined' && isValidFn(endDate)) {
        state['endDate'] = endDate
      }

      updateDates(state, (dates) => {
        if (
          (typeof startDate !== 'undefined' && isValidFn(startDate)) ||
          (typeof endDate !== 'undefined' && isValidFn(endDate))
        ) {
          callOnChangeHandler({
            event,
            ...dates,
            ...invalidDatesRef.current,
          })
        }
      })
    },
    [updateDates, callOnChangeHandler, isRange]
  )

  const callOnType = useCallback(
    ({ event }: { event: ChangeEvent<HTMLInputElement> }) => {
      const getInputPart = (
        mode: 'start' | 'end',
        part: 'Day' | 'Month' | 'Year',
        fallback: string
      ) => {
        const refValue = dateRefs.current[`${mode}${part}`]
        const inputValue = inputDates[`${mode}${part}`]

        if (refValue === '') {
          if (
            inputValue !== null &&
            typeof inputValue !== 'undefined' &&
            inputValue !== ''
          ) {
            return ''
          }

          return fallback
        }

        if (refValue !== null && typeof refValue !== 'undefined') {
          return refValue
        }

        if (inputValue !== null && typeof inputValue !== 'undefined') {
          return inputValue
        }

        return fallback
      }

      const getDates = () =>
        ['start', 'end'].reduce(
          (acc, mode) => {
            acc[`${mode}Date`] = [
              getInputPart(mode as 'start' | 'end', 'Year', 'yyyy'),
              getInputPart(mode as 'start' | 'end', 'Month', 'mm'),
              getInputPart(mode as 'start' | 'end', 'Day', 'dd'),
            ].join('-')
            return acc
          },
          { startDate: undefined, endDate: undefined }
        )

      // Get the typed dates, so we can ...
      const { startDate, endDate } = getDates()

      const parsedStartDate = parseISO(startDate)
      const parsedEndDate = parseISO(endDate)

      const isStartDateValid = isValidFn(parsedStartDate)
      const isEndDateValid = isValidFn(parsedEndDate)

      const {
        isValid,
        isValidStartDate,
        isValidEndDate,
        ...returnObject
      } = getReturnObject({
        startDate: isStartDateValid ? parsedStartDate : null,
        endDate: isEndDateValid ? parsedEndDate : null,
        event,
        ...invalidDatesRef.current,
      })

      // Re-assigns dates to the typed date, instead of `null` from getReturnObject, if dates are invalid
      const typedDates = {
        ...(!isRange && isValid === false && { date: startDate }),
        ...(isRange &&
          isValidStartDate === false && { startDate: startDate }),
        ...(isRange && isValidEndDate === false && { endDate: endDate }),
      }

      onType?.({
        isValid,
        isValidStartDate,
        isValidEndDate,
        ...returnObject,
        ...typedDates,
      })
    },
    [isRange, getReturnObject, onType, inputDates]
  )

  const setDate = useCallback(
    (
      event: ChangeEvent<HTMLInputElement>,
      mode: 'start' | 'end',
      type: 'Day' | 'Month' | 'Year'
    ) => {
      const value = event.target.value

      dateRefs.current[`${mode}${type}`] = value

      if (modeDate[`${mode}Date`]) {
        temporaryDates.current[`${mode}Date`] = modeDate[`${mode}Date`]
      }

      const fallback = temporaryDates.current[`${mode}Date`]

      // provide fallbacks to create a temp fallback
      const year =
        dateRefs.current[`${mode}Year`] ||
        (fallback && fallback.getFullYear())
      const month =
        dateRefs.current[`${mode}Month`] ||
        (fallback && fallback.getMonth() + 1)
      const day =
        dateRefs.current[`${mode}Day`] || (fallback && fallback.getDate())

      // calculate new date
      const date = new Date(
        parseFloat(String(year)),
        parseFloat(String(month)) - 1,
        parseFloat(String(day))
      )

      const [yStr, mStr, dStr] = [
        String(dateRefs.current[`${mode}Year`] || ''),
        String(dateRefs.current[`${mode}Month`] || ''),
        String(dateRefs.current[`${mode}Day`] || ''),
      ]
      const hasAnyTypedValue = Boolean(yStr || mStr || dStr)

      const fullyTyped =
        /^\d{4}$/.test(yStr) &&
        /^\d{2}$/.test(mStr) &&
        /^\d{2}$/.test(dStr)

      const y = Number(yStr)
      const m = Number(mStr)
      const d = Number(dStr)
      const dt = new Date(y, m - 1, d)

      const isValidDate =
        fullyTyped &&
        dt.getFullYear() === y &&
        dt.getMonth() + 1 === m &&
        dt.getDate() === d

      isDateFullyFilledOutRef.current = fullyTyped

      // update the date
      if (isValidDate) {
        invalidDatesRef.current = {
          ...invalidDatesRef.current,
          ...(mode === 'start'
            ? { invalidStartDate: null }
            : { invalidEndDate: null }),
        }

        callOnChange({
          [`${mode}Date`]: date,
          event,
        })
      } else {
        updateDates({
          [`${mode}Date`]: null,
        })
        updateInputDates({
          [`${mode}Day`]: dateRefs.current[`${mode}Day`] || null,
          [`${mode}Month`]: dateRefs.current[`${mode}Month`] || null,
          [`${mode}Year`]: dateRefs.current[`${mode}Year`] || null,
        })

        const dateString = hasAnyTypedValue ? `${y}-${m}-${d}` : null
        invalidDatesRef.current = {
          ...invalidDatesRef.current,
          ...(mode === 'start'
            ? { invalidStartDate: dateString }
            : { invalidEndDate: dateString }),
        }

        callOnChangeAsInvalid({
          [`${mode}Date`]: null,
          event,
        })
      }

      callOnType({ event })
    },
    [
      updateDates,
      callOnChange,
      callOnChangeAsInvalid,
      callOnType,
      modeDate,
      dateRefs,
      temporaryDates,
      updateInputDates,
    ]
  )

  const onMultiChange = useCallback(
    (mode: 'start' | 'end', values: MValues<'day' | 'month' | 'year'>) => {
      // Use the current controlled values to detect the changed part.
      // This ensures we detect changes correctly after a prop-driven rerender.
      const prev = getValues(mode)
      let changed: 'day' | 'month' | 'year' | null = null
      if (values.day !== prev.day) {
        changed = 'day'
      }
      if (values.month !== prev.month) {
        changed = 'month'
      }
      if (values.year !== prev.year) {
        changed = 'year'
      }
      if (!changed) {
        return // stop here
      }

      // Sync refs with full values before computing validity
      dateRefs.current[`${mode}Day`] = values.day
      dateRefs.current[`${mode}Month`] = values.month
      dateRefs.current[`${mode}Year`] = values.year
      lastMaskValuesRef.current[mode] = {
        day: values.day,
        month: values.month,
        year: values.year,
      }

      const Type =
        changed === 'day' ? 'Day' : changed === 'month' ? 'Month' : 'Year'
      const synthetic = {
        persist: () => null,
        target: { value: values[changed] },
      } as ChangeEvent<HTMLInputElement>
      setDate(synthetic, mode, Type)
    },
    [setDate, getValues]
  )

  const onMultiChangeStart = useCallback(
    (values: MValues<'day' | 'month' | 'year'>) => {
      onMultiChange('start', values)
    },
    [onMultiChange]
  )

  const onMultiChangeEnd = useCallback(
    (values: MValues<'day' | 'month' | 'year'>) => {
      onMultiChange('end', values)
    },
    [onMultiChange]
  )

  const getDerivedDatesFromInputs = useCallback(() => {
    const deriveDate = (mode: 'start' | 'end') => {
      const year = String(dateRefs.current[`${mode}Year`] || '')
      const month = String(dateRefs.current[`${mode}Month`] || '')
      const day = String(dateRefs.current[`${mode}Day`] || '')

      const hasAnyValue = Boolean(year || month || day)

      if (!hasAnyValue) {
        return mode === 'start' ? startDate : endDate
      }

      const isComplete =
        /^\d{4}$/.test(year) &&
        /^\d{2}$/.test(month) &&
        /^\d{2}$/.test(day)

      if (!isComplete) {
        return null
      }

      const parsedDate = new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
      )

      const isValidDate =
        parsedDate.getFullYear() === Number(year) &&
        parsedDate.getMonth() + 1 === Number(month) &&
        parsedDate.getDate() === Number(day)

      return isValidDate ? parsedDate : null
    }

    return {
      startDate: deriveDate('start'),
      endDate: deriveDate('end'),
    }
  }, [endDate, startDate])

  const scopeRef = useRef<HTMLSpanElement>(null)

  const renderInputElement = useCallback(() => {
    return (
      <span
        id={`${id}-input`}
        className="dnb-date-picker__input__wrapper"
        ref={scopeRef}
      >
        <SegmentedField
          id={`${id}-start`}
          _omitInputShellClass
          size={size}
          status={!open ? status : null}
          statusState={statusState}
          inputs={buildInputs('start')}
          values={getValues('start')}
          delimiter={delimiter}
          disabled={disabled || skeleton}
          skeleton={skeleton}
          onChange={onMultiChangeStart}
          scopeRef={scopeRef}
          onFocus={() => {
            focusMode.current = 'start'
            setFocusState('focus')
            onFocus?.({
              ...getReturnObject({
                event: null,
                ...getDerivedDatesFromInputs(),
                ...invalidDatesRef.current,
              }),
            })
          }}
          onBlur={() => {
            // SegmentedField calls onBlur one frame late, so focus may already be in the end field
            if (focusMode.current === 'start') {
              focusMode.current = null
            }
            setFocusState('blur')
            onBlur?.({
              ...getReturnObject({
                event: null,
                ...getDerivedDatesFromInputs(),
                ...invalidDatesRef.current,
              }),
            })
          }}
          {...attributes}
        />
        {isRange && (
          <span className="dnb-date-picker--separator" aria-hidden>
            {' – '}
          </span>
        )}
        {isRange && (
          <SegmentedField
            id={`${id}-end`}
            _omitInputShellClass
            size={size}
            status={!open ? status : null}
            statusState={statusState}
            inputs={buildInputs('end')}
            values={getValues('end')}
            delimiter={delimiter}
            disabled={disabled || skeleton}
            skeleton={skeleton}
            onChange={onMultiChangeEnd}
            scopeRef={scopeRef}
            onFocus={() => {
              focusMode.current = 'end'
              setFocusState('focus')
              onFocus?.({
                ...getReturnObject({
                  event: null,
                  ...getDerivedDatesFromInputs(),
                  ...invalidDatesRef.current,
                }),
              })
            }}
            onBlur={() => {
              // SegmentedField calls onBlur one frame late, so focus may already be in the start field
              if (focusMode.current === 'end') {
                focusMode.current = null
              }
              setFocusState('blur')
              onBlur?.({
                ...getReturnObject({
                  event: null,
                  ...getDerivedDatesFromInputs(),
                  ...invalidDatesRef.current,
                }),
              })
            }}
            {...attributes}
          />
        )}
      </span>
    )
  }, [
    id,
    size,
    buildInputs,
    getValues,
    delimiter,
    disabled,
    skeleton,
    open,
    status,
    statusState,
    attributes,
    isRange,
    onFocus,
    onBlur,
    getReturnObject,
    getDerivedDatesFromInputs,
    onMultiChangeStart,
    onMultiChangeEnd,
  ])

  const selectedDateTitle = useSelectedDateTitle({
    startDate,
    endDate,
    isRange,
  })

  const ariaLabel = useMemo(
    () =>
      selectedDateTitle
        ? `${selectedDateTitle}, ${translation.openPickerText}`
        : translation.openPickerText,
    [selectedDateTitle, translation]
  )

  validateDOMAttributes(props, attributes)
  validateDOMAttributes(null, submitProps)

  const SubmitElement: ElementType = useMemo(
    () => (showInput ? SubmitButton : Button),
    [showInput]
  )

  return (
    <fieldset
      className="dnb-date-picker__fieldset"
      lang={lang}
      aria-label={groupAriaLabel}
      aria-labelledby={groupAriaLabelledBy}
    >
      {label && <legend className="dnb-sr-only">{label}</legend>}
      <Input
        id={`${id}__input`}
        inputState={disabled ? 'disabled' : focusState}
        inputElement={
          inputElement && typeof inputElement !== 'string'
            ? typeof inputElement === 'function'
              ? (inputElement as (...args: unknown[]) => ReactNode)(props)
              : inputElement
            : renderInputElement
        }
        disabled={disabled || skeleton}
        skeleton={skeleton}
        size={size}
        status={!open ? status : null}
        statusState={statusState}
        {...(statusProps as Record<string, unknown>)}
        submitElement={
          <SubmitElement
            id={id}
            disabled={disabled}
            skeleton={skeleton}
            selected={open}
            aria-label={ariaLabel}
            title={title}
            size={size}
            status={status}
            statusState={statusState}
            type="button"
            icon="calendar"
            variant="secondary"
            {...submitProps}
            {...statusProps}
            {...triggerProps}
            className={clsx(showInput && 'dnb-button--input-button')}
            onSubmit={onSubmit}
            onClick={onSubmit}
          />
        }
        lang={lang}
        _omitInputShellClass={_omitInputShellClass}
        {...(attributes as Record<string, unknown>)}
      />
    </fieldset>
  )
}

export default DatePickerInput

function hasFullDateStructure(value: string) {
  const trimmed = String(value).trim()

  if (!trimmed) {
    return false
  }

  return (
    /^\d{4}[./-]\d{1,2}[./-]\d{1,2}$/.test(trimmed) ||
    /^\d{1,2}[./-]\d{1,2}[./-]\d{4}$/.test(trimmed)
  )
}

function getCopyValue(date: Date, locale: string) {
  if (locale === 'en-US') {
    return new Intl.DateTimeFormat(locale, {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    }).format(date)
  }

  return formatDate(date, { locale })
}

function syncDateRefs(
  dateRefs: RefObject<DatePickerInputDates>,
  inputDates: DatePickerInputDates
) {
  for (const date in dateRefs.current) {
    const dateRefValue = dateRefs.current[date]
    const inputDateValue = inputDates[date]

    if (dateRefValue !== inputDateValue) {
      dateRefs.current[date] = inputDateValue
    }
  }
}
