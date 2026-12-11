/**
 * Web DatePicker Component
 *
 */

import { useCallback, useContext, useEffect, useMemo, useRef } from 'react'
import type {
  ElementRef,
  HTMLProps,
  KeyboardEvent,
  MouseEvent,
  RefObject,
} from 'react'
import { clsx } from 'clsx'
import useMountEffect from '../../shared/helpers/useMountEffect'
import {
  combineDescribedBy,
  combineLabelledBy,
} from '../../shared/component-helper'

// date-fns
import {
  format,
  startOfWeek,
  endOfWeek,
  addMonths,
  addWeeks,
  addDays,
  isSameDay,
  isSameMonth,
  startOfDay,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  differenceInMonths,
  setDate,
} from 'date-fns'

import {
  isDisabled,
  makeDayObject,
  toRange,
  getWeek,
  dayOffset,
  getCalendar,
  convertStringToDate,
} from './DatePickerCalc'
import type { ButtonProps } from '../button/Button'
import Button from '../button/Button'
import type { DatePickerContextValue } from './DatePickerContext'
import DatePickerContext from './DatePickerContext'
import type { InternalLocale } from '../../shared/Context'
import useIsomorphicLayoutEffect from '../../shared/helpers/useIsomorphicLayoutEffect'
import type { DatePickerChangeEvent } from './DatePickerProvider'
import type { DatePickerDates } from './hooks/useDates'
import type { DatePickerCalendarNavButtonProps } from './DatePickerCalendarNavigator'
import { DatePickerCalendarNav } from './DatePickerCalendarNavigator'
import { formatDate } from '../date-format/DateFormatUtils'

export type DatePickerCalendarDay = {
  date: Date
  isDisabled?: boolean
  isEndDate?: boolean
  isInactive?: boolean
  isLastMonth?: boolean
  isNextMonth?: boolean
  isPreview?: boolean
  isSelectable?: boolean
  isStartDate?: boolean
  isToday?: boolean
  isWithinSelection?: boolean
  className?: string
}

export type DatePickerCalendarNavigationEvent = {
  nr: number
  type?: DatePickerCalendarNavButtonProps['type']
  months?: number
}

export type DatePickerCalendarProps = Omit<
  HTMLProps<HTMLElement>,
  'onSelect' | 'onChange'
> & {
  id?: string
  nr?: number
  /**
   * To display what month should be shown in the first calendar by default. Defaults to the `date` respective `startDate`.
   */
  month?: Date
  hoverDate?: Date
  firstDayOfWeek?: string
  hideNavigation?: boolean
  hideDays?: boolean
  hideAdjacentMonthDates?: boolean
  onlyMonth?: boolean
  hideMonthLabel?: boolean
  hideNextMonthWeek?: boolean
  onSelect?(
    event: DatePickerChangeEvent<
      | MouseEvent<HTMLSpanElement>
      | KeyboardEvent<HTMLTableElement | HTMLButtonElement>
    >
  ): void
  onKeyDown?: (
    event: KeyboardEvent<HTMLTableElement | HTMLButtonElement>,
    tableRef: RefObject<HTMLTableElement>,
    nr: number
  ) => void
  /**
   * To define the locale used in the calendar. Needs to be an `date-fns` locale object, like `import { enGB } from 'date-fns/locale/en-GB'`. Defaults to `nb-NO`.
   */
  locale?: InternalLocale
  rtl?: boolean
  isRange?: boolean
  resetDate?: boolean
}

const datePickerCalendarDefaultProps: DatePickerCalendarProps = {
  hideNavigation: false,
  hideDays: false,
  hideAdjacentMonthDates: false,
  onlyMonth: false,
  hideMonthLabel: false,
  hideNextMonthWeek: false,
  rtl: false,
  resetDate: true,
}

const arrowKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
const keysToHandle = [
  'Enter',
  'Space',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ...arrowKeys,
]

function DatePickerCalendar(restOfProps: DatePickerCalendarProps) {
  const props = { ...datePickerCalendarDefaultProps, ...restOfProps }

  const {
    updateDates,
    setHasClickedCalendarDay,
    startDate,
    endDate,
    maxDate,
    minDate,
    startMonth,
    endMonth,
    hoverDate,
    setHoverDate,
    setSubmittedDates,
    views,
    setViews,
    props: {
      link: isLinkedCalendars,
      onDaysRender,
      yearNavigation,
      skeleton,
    },
    translation: {
      DatePicker: {
        firstDay: defaultFirstDayOfWeek,
        selectedMonth,
        today: todayText,
        withinSelectedRange,
      },
    },
  } = useContext(DatePickerContext)

  const {
    id,
    nr,
    rtl,
    month,
    isRange,
    firstDayOfWeek = defaultFirstDayOfWeek,
    hideNavigation,
    locale,
    hideDays,
    hideAdjacentMonthDates,
    onSelect,
    onKeyDown,
    resetDate,
    hideNextMonthWeek,
    onlyMonth,
    hideMonthLabel,
  } = props

  const tableRef = useRef<ElementRef<'table'> | null>(null)
  const days = useRef<Record<string, Array<DatePickerCalendarDay>>>({})
  const cache = useRef<Record<string, DatePickerCalendarDay[][]>>({})
  const focusedDateRef = useRef<Date | null>(null)
  const pendingFocusDateRef = useRef<Date | null>(null)
  const currentDatesRef = useRef({
    startDate,
    endDate,
    startMonth,
    endMonth,
  })

  // Store the initial selected date on calendar render, to be used for `onCancel` in DatePickerFooter
  useMountEffect(() => {
    setSubmittedDates({ startDate, endDate })
  })

  useEffect(() => {
    currentDatesRef.current = {
      startDate,
      endDate,
      startMonth,
      endMonth,
    }
  }, [endDate, endMonth, startDate, startMonth])

  const onMouseLeaveHandler = useCallback(() => {
    setHoverDate(undefined)
  }, [setHoverDate])

  const focusDayButton = useCallback((date: Date) => {
    if (tableRef.current) {
      const dateStr = format(date, 'yyyy-MM-dd')
      const button = tableRef.current.querySelector(
        `td[data-date="${dateStr}"] button`
      ) as HTMLElement
      button?.focus({ preventScroll: true })
    }
  }, [])

  const focusEndCalendar = useCallback(() => {
    const viewsContainer = tableRef.current?.closest(
      '.dnb-date-picker__views'
    )
    const endTable = viewsContainer?.querySelectorAll('table')?.[1]
    const endDateValue = currentDatesRef.current.endDate
    const endButton = endDateValue
      ? (endTable?.querySelector(
          `td[data-date="${format(endDateValue, 'yyyy-MM-dd')}"] button`
        ) as HTMLElement | undefined)
      : null

    if (endButton) {
      endButton.focus({ preventScroll: true })
    } else {
      ;(endTable as HTMLElement | undefined)?.focus({
        preventScroll: true,
      })
    }
  }, [])

  useIsomorphicLayoutEffect(() => {
    if (pendingFocusDateRef.current) {
      focusDayButton(pendingFocusDateRef.current)
      pendingFocusDateRef.current = null
    }
  }, [views, focusDayButton])

  const callOnSelect = useCallback(
    (
      event: DatePickerChangeEvent<
        MouseEvent<HTMLSpanElement> | KeyboardEvent<HTMLTableElement>
      > &
        DatePickerDates
    ) => {
      onSelect?.(event)
    },
    [onSelect]
  )

  const getDays = useCallback(
    (month: Date): DatePickerCalendarDay[] => {
      let daysFromCalendar: Array<DatePickerCalendarDay> = getCalendar(
        month || new Date(),
        dayOffset(firstDayOfWeek),
        {
          onlyMonth,
          hideNextMonthWeek,
        }
      ).map((date) =>
        makeDayObject(date, {
          startDate,
          endDate,
          hoverDate,
          minDate,
          maxDate,
          month,
        })
      )

      if (onDaysRender) {
        const changedDays = onDaysRender(daysFromCalendar, nr)
        if (Array.isArray(changedDays)) {
          daysFromCalendar = changedDays
        }
      }

      // Save for later check against disabled days during key navigation
      days.current[format(month, 'yyyy-MM')] = daysFromCalendar

      return daysFromCalendar
    },
    [
      endDate,
      firstDayOfWeek,
      hideNextMonthWeek,
      hoverDate,
      maxDate,
      minDate,
      nr,
      onDaysRender,
      onlyMonth,
      startDate,
    ]
  )

  const keyNavCalc = useCallback(
    (date: Date, keyCode: string, shiftKey = false) => {
      if (keyCode === 'PageUp' || keyCode === 'PageDown') {
        const months =
          (shiftKey ? 12 : 1) * (keyCode === 'PageUp' ? -1 : 1)
        return addMonths(date, months)
      }

      if (keyCode === 'Home' || keyCode === 'End') {
        const weekStartsOn = dayOffset(firstDayOfWeek)
        return keyCode === 'Home'
          ? startOfWeek(date, { weekStartsOn })
          : startOfDay(endOfWeek(date, { weekStartsOn }))
      }

      // Return date if arrow keys are not pressed
      if (!arrowKeys.includes(keyCode)) {
        return date
      }

      const dateHandler = /(ArrowLeft|ArrowRight)/g.test(keyCode)
        ? addDays
        : addWeeks
      const shiftAmount = /(ArrowLeft|ArrowUp)/g.test(keyCode) ? -1 : 1

      return dateHandler(date, shiftAmount)
    },
    [firstDayOfWeek]
  )

  const findValid = useCallback(
    (date: Date, keyCode: string, steps = 0): Date | null => {
      if (
        !onDaysRender ||
        !days.current ||
        isDisabled(date, minDate, maxDate)
      ) {
        return date
      }

      // Stop after 366 steps without a selectable day, so the search always ends
      if (steps > 366) {
        return null
      }

      const month = format(date, 'yyyy-MM')

      // re-render with new month
      if (!days.current[month]) {
        getDays(date)
      }

      if (Array.isArray(days.current[month])) {
        const foundDate = days.current[month].find((cur) =>
          isSameDay(cur.date, date)
        )

        if (
          foundDate?.date &&
          (foundDate.isDisabled ||
            foundDate.isSelectable === false ||
            foundDate.isInactive)
        ) {
          const nextDate = keyNavCalc(foundDate.date, keyCode)
          return findValid(nextDate, keyCode, steps + 1)
        }

        if (foundDate?.date) {
          return foundDate.date
        }
      }

      return date
    },
    [onDaysRender, getDays, keyNavCalc, minDate, maxDate]
  )

  const navigateToAdjacentMonth = useCallback(
    (day: DatePickerCalendarDay) => {
      if (!isRange || (!day.isLastMonth && !day.isNextMonth)) {
        return
      }

      const monthOffset = day.isLastMonth ? -1 : 1
      const updatedViews = views.map((view) => {
        if (view.nr === nr || isLinkedCalendars) {
          return {
            ...view,
            month: addMonths(view.month, monthOffset),
          }
        }

        return view
      })

      pendingFocusDateRef.current = day.date
      setViews(updatedViews)
    },
    [isLinkedCalendars, isRange, nr, setViews, views]
  )

  const hasReachedEnd = useCallback(
    (date: Date) => isDisabled(date, minDate, maxDate),
    [minDate, maxDate]
  )

  const onKeyDownHandler = useCallback(
    (event: KeyboardEvent<HTMLTableElement>) => {
      const pressedKey = event.code

      // call onKeyDown prop if given
      if (typeof onKeyDown === 'function') {
        return onKeyDown(event, tableRef, nr)
      }

      // only continue if key is one of these
      if (!keysToHandle.includes(pressedKey)) {
        return
      }

      // Sync focusedDateRef from DOM when a date button is focused
      // (e.g. after cross-calendar focus jump or mouse click on a day)
      if (tableRef.current) {
        const td = document.activeElement?.closest('td[data-date]')
        if (td && tableRef.current.contains(td)) {
          const dateStr = td.getAttribute('data-date')
          if (dateStr) {
            // Read the yyyy-MM-dd value as a local date. new Date() reads
            // it as UTC, which is the previous day west of UTC.
            focusedDateRef.current = convertStringToDate(dateStr)
          }
        }
      }

      // Handle Enter/Space
      if (pressedKey === 'Enter' || pressedKey === 'Space') {
        event.preventDefault()

        if (focusedDateRef.current) {
          const focusedDate = focusedDateRef.current

          if (!isRange) {
            focusedDateRef.current = null

            updateDates(
              {
                startDate: startOfDay(focusedDate),
                endDate: startOfDay(focusedDate),
              },
              (allDates) => {
                callOnSelect({
                  ...allDates,
                  event,
                  nr,
                  hidePicker: true,
                })
              }
            )

            return
          }

          // Range mode: use same selection logic as mouse clicks
          setHasClickedCalendarDay(true)

          const { startDate: currentStart, endDate: currentEnd } =
            currentDatesRef.current

          if (!currentStart || (resetDate && currentEnd)) {
            // First selection: set start date, clear end date
            // Keep focusedDateRef so arrow keys continue from this date
            if (currentEnd) {
              // The hover date can still point at the previous end date
              setHoverDate(startOfDay(focusedDate))
            }

            updateDates(
              {
                startDate: startOfDay(focusedDate),
                endDate: undefined,
              },
              (allDates) => {
                callOnSelect({
                  ...allDates,
                  event,
                  nr,
                  hidePicker: false,
                })
              }
            )
          } else {
            // Second selection: create range
            focusedDateRef.current = null

            const range = getSelectedRange({
              startDate: currentStart,
              endDate: currentEnd,
              date: focusedDate,
              resetDate,
            })

            updateDates(
              {
                startDate: startOfDay(range.startDate),
                endDate: startOfDay(range.endDate),
              },
              (allDates) => {
                callOnSelect({
                  ...allDates,
                  event,
                  nr,
                  hidePicker: true,
                })
              }
            )
          }

          return
        }

        // Focus is on the table (no date navigated to)
        if (isRange && nr === 0) {
          focusEndCalendar()
        } else {
          callOnSelect({ event, nr, hidePicker: true })
        }
        return
      }

      // Handle arrow keys: move focus without changing the date
      event.preventDefault()

      const currentDates = currentDatesRef.current
      const dateType = !isRange || nr === 0 ? 'start' : 'end'
      const currentFocused =
        focusedDateRef.current || currentDates[`${dateType}Date`]
      const viewMonth = views.find((v) => v.nr === nr)?.month
      const isArrowKey = arrowKeys.includes(pressedKey)

      let newDate = currentFocused
        ? keyNavCalc(currentFocused, pressedKey, event.shiftKey)
        : viewMonth ||
          (isRange && nr === 1 ? addMonths(new Date(), 1) : new Date())

      if (
        // in case we don't have a focused date, then we use the current view month
        (viewMonth && !currentFocused) ||
        // if we have a larger gap between the focused date and the current view month
        (viewMonth &&
          currentFocused &&
          Math.abs(
            differenceInMonths(
              isArrowKey ? newDate : currentFocused,
              viewMonth
            )
          ) > 1)
      ) {
        newDate = !isRange ? viewMonth : setDate(viewMonth, 1)
      }

      // Skip days that cannot be selected: forward for PageDown and Home, backward for PageUp and End
      const skipBackward = pressedKey === 'PageUp' || pressedKey === 'End'
      const targetDate = newDate
      newDate = findValid(
        targetDate,
        isArrowKey ? pressedKey : skipBackward ? 'ArrowLeft' : 'ArrowRight'
      )

      // Stay in the target month when PageUp or PageDown would skip out of it
      if (
        (pressedKey === 'PageUp' || pressedKey === 'PageDown') &&
        (!newDate || !isSameMonth(newDate, targetDate))
      ) {
        const fallbackDate = findValid(
          targetDate,
          skipBackward ? 'ArrowRight' : 'ArrowLeft'
        )
        if (fallbackDate && isSameMonth(fallbackDate, targetDate)) {
          newDate = fallbackDate
        }
      }

      if (!newDate || hasReachedEnd(newDate)) {
        return // stop here
      }

      // Prevent navigating to different month when onlyMonth or hideNavigation
      if (onlyMonth || hideNavigation) {
        if (viewMonth && !isSameMonth(newDate, viewMonth)) {
          return
        }
      }

      // Calendars without link cannot pass each other
      const otherMonth =
        isRange && !isLinkedCalendars
          ? views.find((v) => v.nr !== nr)?.month
          : undefined
      if (
        otherMonth &&
        !isSameMonth(newDate, otherMonth) &&
        (nr === 0 ? newDate > otherMonth : newDate < otherMonth)
      ) {
        return // stop here
      }

      focusedDateRef.current = newDate

      // Navigate to a different month if needed
      if (viewMonth && !isSameMonth(newDate, viewMonth)) {
        // In range mode, jump to the other calendar if it shows the target month
        if (isRange) {
          const otherNr = nr === 0 ? 1 : 0
          const otherViewMonth = views.find((v) => v.nr === otherNr)?.month

          if (otherViewMonth && isSameMonth(newDate, otherViewMonth)) {
            const viewsContainer = tableRef.current?.closest(
              '.dnb-date-picker__views'
            )
            const otherTable =
              viewsContainer?.querySelectorAll('table')?.[otherNr]
            const dateStr = format(newDate, 'yyyy-MM-dd')
            const button = otherTable?.querySelector(
              `td[data-date="${dateStr}"] button`
            ) as HTMLElement | undefined

            if (button) {
              focusedDateRef.current = null
              button.focus({ preventScroll: true })
              return // stop here
            }
          }
        }

        // Keep focus on the table during re-render to prevent the Popover from closing
        tableRef.current?.focus({ preventScroll: true })

        const monthOffset = differenceInCalendarMonths(newDate, viewMonth)
        const updatedViews = views.map((view) => {
          if (view.nr === nr) {
            return { ...view, month: newDate }
          }
          if (isLinkedCalendars) {
            return { ...view, month: addMonths(view.month, monthOffset) }
          }
          return view
        })
        setViews(updatedViews)
        pendingFocusDateRef.current = newDate
      } else {
        focusDayButton(newDate)
      }
    },
    [
      callOnSelect,
      findValid,
      focusDayButton,
      focusEndCalendar,
      hasReachedEnd,
      onKeyDown,
      updateDates,
      hideNavigation,
      isRange,
      keyNavCalc,
      nr,
      onlyMonth,
      resetDate,
      setHasClickedCalendarDay,
      setHoverDate,
      views,
      setViews,
      isLinkedCalendars,
    ]
  )

  const cacheKey = useMemo(() => {
    return [
      nr,
      month,
      firstDayOfWeek,
      onlyMonth,
      hideNextMonthWeek,
      startDate,
      endDate,
      hoverDate,
      maxDate,
      minDate,
    ].join('|')
  }, [
    nr,
    month,
    firstDayOfWeek,
    onlyMonth,
    hideNextMonthWeek,
    startDate,
    endDate,
    hoverDate,
    maxDate,
    minDate,
  ])

  const weekDays = useMemo(() => {
    // Cache the result, just because we then avoid at least double calc because of reconciliation,
    // but we do not avoid calculating every day during hover or select

    if (cache.current[cacheKey]) {
      return cache.current[cacheKey]
    }

    let count = 0

    const days = getDays(month).reduce((acc, cur, i) => {
      // Normalize the data for table consumption
      acc[count] = acc[count] || []
      acc[count].push(cur)
      if (i % 7 === 6) {
        count++
      }

      return acc
    }, {})

    cache.current[cacheKey] = Object.values(days)

    return cache.current[cacheKey]
  }, [cacheKey, getDays, month])

  const hasNavigation = !hideNavigation && !onlyMonth
  const hasMonthLabel = onlyMonth && !hideMonthLabel

  return (
    <div
      className={clsx('dnb-date-picker__calendar', rtl && 'rtl')}
      lang={locale}
    >
      {hasNavigation && (
        <div className="dnb-date-picker__header">
          <DatePickerCalendarNav
            type={yearNavigation ? 'month' : 'both'}
            id={id}
            nr={nr}
            date={month}
            locale={locale}
          />
          {yearNavigation && (
            <DatePickerCalendarNav
              type="year"
              id={id}
              nr={nr}
              date={month}
              locale={locale}
            />
          )}
        </div>
      )}
      {hasMonthLabel && (
        <div className="dnb-date-picker__header dnb-date-picker__header--only-month-label">
          <label
            id={`${id}--title`}
            className="dnb-date-picker__header__title dnb-no-focus"
            title={selectedMonth.replace(
              /%s/,
              formatDate(month, {
                locale,
                options: { month: 'long' },
              })
            )}
            tabIndex={-1}
          >
            {formatDate(month, {
              locale,
              options: { month: 'long' },
            })}
          </label>
        </div>
      )}
      <table
        role="grid"
        className="dnb-no-focus"
        tabIndex={skeleton ? -1 : 0}
        aria-labelledby={combineLabelledBy(
          (hasNavigation || hasMonthLabel) && `${id}--title`,
          hasNavigation && yearNavigation && `${id}--year-title`
        )}
        aria-label={
          hasNavigation || hasMonthLabel
            ? undefined
            : formatDate(month, {
                locale,
                options: onlyMonth
                  ? { month: 'long' }
                  : { month: 'long', year: 'numeric' },
              })
        }
        onKeyDown={skeleton ? undefined : onKeyDownHandler}
        onMouseLeave={onMouseLeaveHandler}
        ref={tableRef}
      >
        {!hideDays && !onlyMonth && (
          <thead aria-hidden>
            <tr role="row" className="dnb-date-picker__labels">
              {getWeek(dayOffset(firstDayOfWeek)).map((day) => (
                <th
                  key={day.toISOString()}
                  role="columnheader"
                  scope="col"
                  className="dnb-date-picker__labels__day"
                  aria-label={formatDate(day, {
                    locale,
                    options: { weekday: 'long' },
                  })}
                >
                  {formatDate(day, {
                    locale,
                    options: { weekday: 'short' },
                  }).substring(0, 2)}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {weekDays.map((week, i) => {
            return (
              <tr
                key={'week' + i}
                role="row"
                className="dnb-date-picker__days"
              >
                {(week as DatePickerCalendarDay[]).map((day, i) => {
                  const isOutsideMonth = day.isLastMonth || day.isNextMonth
                  const isDuplicateAdjacentMonth =
                    isRange &&
                    isOutsideMonth &&
                    views.some(
                      (view) =>
                        view.nr !== nr && isSameMonth(day.date, view.month)
                    )
                  const title = formatDate(day.date, {
                    locale,
                    options: {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    },
                  })

                  const isHiddenAdjacentMonthDate =
                    hideAdjacentMonthDates &&
                    (day.isLastMonth || day.isNextMonth)
                  const handleAsDisabled =
                    day.isDisabled ||
                    day.isInactive ||
                    isDuplicateAdjacentMonth

                  const dateType = !isHiddenAdjacentMonthDate
                    ? day.isStartDate
                      ? 'start'
                      : day.isEndDate
                        ? 'end'
                        : undefined
                    : undefined
                  const isSelectedDate =
                    !isHiddenAdjacentMonthDate &&
                    !isDuplicateAdjacentMonth &&
                    Boolean(
                      (startDate && isSameDay(day.date, startDate)) ||
                      (endDate && isSameDay(day.date, endDate))
                    )

                  // cell params
                  const paramsCell = {
                    tabIndex: -1,
                    ...(dateType && { id: `${id}--button-${dateType}` }),
                    ...(isSelectedDate && { ['aria-selected']: true }),
                  } as HTMLProps<HTMLTableCellElement>

                  // cell + button params
                  const paramsButton = {
                    ...(isSelectedDate && { ['aria-current']: 'date' }),
                  } as ButtonProps

                  return (
                    <td
                      key={'day' + i}
                      role="gridcell"
                      data-date={format(day.date, 'yyyy-MM-dd')}
                      className={clsx(
                        'dnb-date-picker__day',
                        'dnb-no-focus',
                        buildDayClassNames(day)
                      )}
                      {...paramsCell}
                    >
                      <Button
                        size="medium"
                        variant="secondary"
                        text={day.date.getDate()}
                        bounding
                        skeleton={skeleton}
                        hidden={isHiddenAdjacentMonthDate}
                        disabled={handleAsDisabled}
                        tabIndex={
                          isDuplicateAdjacentMonth
                            ? -1
                            : handleAsDisabled
                              ? 0
                              : -1
                        } // fix for NVDA
                        aria-disabled={handleAsDisabled}
                        aria-hidden={isDuplicateAdjacentMonth || undefined}
                        aria-label={title}
                        aria-describedby={combineDescribedBy(
                          day.isToday && `${id}--today`,
                          day.isWithinSelection &&
                            !day.isStartDate &&
                            !day.isEndDate &&
                            `${id}--within-range`
                        )}
                        {...paramsButton}
                        onClick={
                          handleAsDisabled
                            ? undefined
                            : ({ event }) => {
                                navigateToAdjacentMonth(day)
                                onSelectRange({
                                  day,
                                  isRange,
                                  startDate,
                                  endDate,
                                  resetDate,
                                  event,
                                  setHasClickedCalendarDay,
                                  setHoverDate,
                                  onSelect: (state) => {
                                    updateDates(state, (dates) =>
                                      callOnSelect({
                                        ...dates,
                                        event,
                                        nr,
                                        hidePicker: !isRange,
                                      })
                                    )
                                  },
                                })
                              }
                        }
                        onMouseOver={
                          handleAsDisabled
                            ? undefined
                            : () =>
                                onHoverDay({
                                  day,
                                  hoverDate,
                                  setHoverDate,
                                })
                        }
                        onFocus={
                          handleAsDisabled
                            ? undefined
                            : () =>
                                onHoverDay({
                                  day,
                                  hoverDate,
                                  setHoverDate,
                                })
                        }
                      />
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
      <span id={`${id}--today`} hidden>
        {todayText}
      </span>
      <span id={`${id}--within-range`} hidden>
        {withinSelectedRange}
      </span>
    </div>
  )
}

export default DatePickerCalendar

type SelectRangeEvent = Pick<
  DatePickerContextValue,
  'setHasClickedCalendarDay' | 'setHoverDate'
> & {
  day: DatePickerCalendarDay
  event?: MouseEvent<HTMLButtonElement>
  startDate?: Date
  endDate?: Date
  resetDate?: boolean
  isRange?: boolean
  onSelect?: DatePickerCalendarProps['onSelect']
}

function onSelectRange({
  day,
  isRange,
  startDate,
  endDate,
  onSelect,
  resetDate,
  event,
  setHasClickedCalendarDay,
  setHoverDate,
}: SelectRangeEvent) {
  if (!isRange) {
    // set only date
    return onSelect({
      startDate: startOfDay(day.date),
      endDate: startOfDay(day.date),
      event,
    })

    // for setting date new on every selection, do this here
  }

  // Set to true to stop calendar views from changing in range mode when clicking a day
  setHasClickedCalendarDay(true)

  if (!startDate || (resetDate && endDate)) {
    // set startDate
    // user is selecting startDate
    if (endDate) {
      // The hover date can still point at the previous end date
      setHoverDate(startOfDay(day.date))
    }

    return onSelect({
      startDate: startOfDay(day.date),
      endDate: undefined,
      event,
    })
  }

  const range = getSelectedRange({
    startDate,
    endDate,
    date: day.date,
    resetDate,
  })

  return onSelect({
    startDate: startOfDay(range.startDate),
    endDate: startOfDay(range.endDate),
    event,
  })
}

// Moves the nearer end of an existing range to the given date
function getSelectedRange({
  startDate,
  endDate,
  date,
  resetDate,
}: {
  startDate: Date
  endDate?: Date
  date: Date
  resetDate?: boolean
}) {
  const daysToStartDate = Math.abs(
    differenceInCalendarDays(startDate, date)
  )
  const daysToEndDate = Math.abs(differenceInCalendarDays(endDate, date))

  return toRange(
    endDate && !resetDate && daysToStartDate < daysToEndDate
      ? endDate
      : startDate,
    date
  )
}

function onHoverDay({
  day,
  hoverDate,
  setHoverDate,
}: {
  day: DatePickerCalendarDay
  hoverDate?: Date
  setHoverDate: (date: Date) => void
}) {
  if (day.isStartDate || day.isEndDate) {
    return // stop here – no hover effect needed on the already-selected date
  }
  if (!isSameDay(day.date, hoverDate)) {
    setHoverDate?.(day.date)
  }
}

function buildDayClassNames(day: DatePickerCalendarDay) {
  return clsx(
    {
      'dnb-date-picker__day--start-date': day.isStartDate,
      'dnb-date-picker__day--end-date': day.isEndDate,
      'dnb-date-picker__day--preview': day.isPreview,
      'dnb-date-picker__day--within-selection': day.isWithinSelection,
      'dnb-date-picker__day--selectable': day.isSelectable,
      'dnb-date-picker__day--inactive': day.isInactive,
      'dnb-date-picker__day--outside-month':
        day.isLastMonth || day.isNextMonth,
      'dnb-date-picker__day--disabled': day.isDisabled,
      'dnb-date-picker__day--today': day.isToday,
    },
    day.className
  )
}
