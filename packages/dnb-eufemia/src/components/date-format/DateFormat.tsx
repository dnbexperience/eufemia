import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { InternalLocale } from '../../shared/Context'
import SharedContext from '../../shared/Context'
import { convertStringToDate } from '../date-picker/DatePickerCalc'
import {
  formatDate,
  getRelativeTime,
  getRelativeTimeNextUpdateMs,
  parseDuration,
  formatDuration,
  isValidDuration,
  getDateTimeSeparator,
  convertNumberToDate,
  isUTCDateString,
} from './DateFormatUtils'
import { format } from 'date-fns'
import type { SpacingProps } from '../../shared/types'
import { clsx } from 'clsx'
import { useSpacing } from '../space/SpacingUtils'
import useCanUseDOM from '../../shared/helpers/useCanUseDOM'
import type { SkeletonShow } from '../Skeleton'
import Tooltip from '../Tooltip'
import {
  createSkeletonClass,
  skeletonDOMAttributes,
} from '../skeleton/SkeletonHelper'
import { useTranslation } from '../../shared'
import { convertJsxToString } from '../../shared/component-helper'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import AnimatedDate from './AnimatedDate'

type DateFormatProps = SpacingProps & {
  /**
   * The date that will be formatted. A number is read as a date (like `20250801`) or as a timestamp in milliseconds (like `Date.now()`). A number with up to 8 digits is only read as a date.
   */
  value?: Date | string | number
  /**
   * The date or ISO 8601 duration to format, given as text. Used when `value` is not set.
   */
  children?: ReactNode
  /**
   * A string in [Intl.DateTimeFormat locale](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl#locales_argument) format. Duration formatting supports all locales using the browser's built-in internationalization. Defaults to `nb-NO`.
   */
  locale?: InternalLocale
  /**
   * Defines the style used to format the date. Also affects duration formatting when using ISO 8601 duration strings. Defaults to `long`.
   */
  dateStyle?: Intl.DateTimeFormatOptions['dateStyle']
  /**
   * Defines the style used to format the time. If provided, time is included in the output.
   */
  timeStyle?: Intl.DateTimeFormatOptions['timeStyle']
  /**
   * Cascades digits within each changing numeric date or time field from left to right, 25 ms apart with a 160 ms slide per digit. Text such as month names changes immediately. Initial values, formatting changes, and values revealed after a skeleton appear without motion. Respects reduced motion. Relative times and durations are not animated. Defaults to `false`.
   */
  animate?: boolean
  /**
   * Custom separator used between date and time when both are rendered (e.g. " - "). When not provided, uses the locale-appropriate separator (e.g. " kl. " for Norwegian, " at " for English).
   */
  dateTimeSeparator?: string
  /**
   * When `true`, the year is hidden if the date is in the current year, for any `dateStyle` (e.g. "4. feb." instead of "4. feb. 2025"). Defaults to `false`.
   */
  hideCurrentYear?: boolean
  /**
   * When `true`, the year is always hidden from the formatted date, for any `dateStyle`. Defaults to `false`.
   */
  hideYear?: boolean
  /**
   * Shows only the time for absolute dates. Defaults to `false`. Uses `timeStyle="short"` unless specified. Ignores `dateStyle`, `hideYear`, and `hideCurrentYear`. The tooltip still shows the full date and time. UTC strings keep UTC time. Pass a `Date` object for local time.
   */
  hideDate?: boolean
  /**
   * Defines the style used to format relative time. Defaults to `dateStyle` when not provided.
   */
  relativeTimeStyle?: Intl.DateTimeFormatOptions['dateStyle']
  /**
   * If set to `true`, actual dates will be formatted as relative time (e.g., "2 hours ago"). ISO 8601 duration strings (e.g., "PT1H") are automatically detected and formatted without this property. Defaults to `false`.
   */
  relativeTime?: boolean
  /**
   * A function that returns a Date object to use as the reference point for relative time calculations. If not provided, the current time is used.
   */
  relativeTimeReference?: () => Date
  /**
   * If set to `true`, an overlaying skeleton with animation will be shown.
   */
  skeleton?: SkeletonShow
  className?: string
  /**
   * The `id` of the root element, which is a `time` element for valid dates.
   */
  id?: string
  /**
   * The `title` attribute of the root element.
   */
  title?: string
  /**
   * The `aria-label` attribute of the root element.
   */
  'aria-label'?: string
  /**
   * The `aria-labelledby` attribute of the root element.
   */
  'aria-labelledby'?: string
  /**
   * The `aria-describedby` attribute of the root element.
   */
  'aria-describedby'?: string
}

function DateFormat(props: DateFormatProps) {
  const context = useContext(SharedContext)
  const { invalidDate } = useTranslation().DateFormat

  const {
    value,
    children,
    locale: localeProp,
    dateStyle = 'long',
    timeStyle: timeStyleProp,
    animate = false,
    dateTimeSeparator,
    hideCurrentYear = false,
    hideYear = false,
    hideDate = false,
    relativeTimeStyle,
    skeleton,
    relativeTime = false,
    relativeTimeReference,
    className,
    id,
    title,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
  } = props

  const locale = localeProp || context.locale
  const timeStyle = timeStyleProp ?? (hideDate ? 'short' : undefined)
  const ref = useRef<HTMLTimeElement>(undefined)

  // The server cannot know the time and time zone of the browser, so keep the
  // server text while hydrating and let React replace it right after
  const canUseDOM = useCanUseDOM()
  const isHydrating = !canUseDOM && typeof document !== 'undefined'
  const hydrationProps = isHydrating
    ? { suppressHydrationWarning: true, dateTime: undefined }
    : undefined

  const date = useMemo(() => {
    // Always call getDate to maintain expected console.log behavior
    return getDate({ value, children })
  }, [value, children])

  const durationValue = useMemo(() => {
    const durationString = String(value || children)

    if (!durationString || !isValidDuration(durationString)) {
      return undefined // stop here
    }

    return parseDuration(durationString)
  }, [value, children])

  const getDuration = useCallback(
    (dateStyle: Intl.DateTimeFormatOptions['dateStyle']) => {
      if (durationValue === undefined) {
        return undefined // stop here
      }

      return formatDuration(
        durationValue,
        locale,
        dateStyle,
        String(value || children)
      )
    },
    [children, durationValue, locale, value]
  )
  const durationFormatted = useMemo(() => {
    return getDuration(dateStyle)
  }, [dateStyle, getDuration])
  const durationFormattedFull = useMemo(() => {
    return getDuration('full')
  }, [getDuration])

  const attributes = useSpacing(props, {
    id,
    title,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    className: clsx(
      'dnb-date-format',
      createSkeletonClass('font', skeleton, context),
      className
    ),
    lang: locale, // Makes sure that screen readers are reading the date correctly in the system language.
  })
  skeletonDOMAttributes(attributes, skeleton, context)

  const isUTCValue = useMemo(() => {
    const originalValue =
      value !== undefined
        ? value
        : children !== undefined
          ? convertJsxToString(children)
          : undefined

    return (
      typeof originalValue === 'string' && isUTCDateString(originalValue)
    )
  }, [value, children])

  const getAbsoluteDateTime = useCallback(
    ({ withTime = false, inUTC = false } = {}) => {
      if (!date || isNaN(date.getTime())) {
        return undefined // stop here
      }

      if (inUTC) {
        const [day, time] = date.toISOString().split('T')
        return withTime ? `${day} ${time.slice(0, 8)}Z` : day
      }

      return format(date, withTime ? 'yyyy-MM-dd HH:mm:ss' : 'yyyy-MM-dd')
    },
    [date]
  )

  const getAbsoluteDateFormatted = useCallback(
    ({
      options = {
        dateStyle: hideDate ? undefined : dateStyle,
        timeStyle,
      },
      hideYear: hideYearOverride,
      hideCurrentYear: hideCurrentYearOverride,
    }: {
      options?: Intl.DateTimeFormatOptions
      /**
       * When `true`, the year is always hidden from the formatted date, for any `dateStyle`. Defaults to `false`.
       */
      hideYear?: boolean
      /**
       * When `true`, the year is hidden if the date is in the current year, for any `dateStyle` (e.g. "4. feb." instead of "4. feb. 2025"). Defaults to `false`.
       */
      hideCurrentYear?: boolean
    } = {}) => {
      if (!date || isNaN(date.getTime())) {
        return undefined // stop here
      }

      // Get the original input value to detect UTC dates
      // Convert children to string if needed, otherwise use value
      const originalValue =
        value !== undefined
          ? value
          : children !== undefined
            ? convertJsxToString(children)
            : date

      // Format date and time separately to support a custom separator
      if (options.dateStyle && options.timeStyle) {
        const formattedDate = formatDate(originalValue, {
          locale,
          options: { dateStyle: options.dateStyle },
          // formatDate keeps the time of UTC values in UTC, so the date has to follow
          timeZone: isUTCValue ? 'UTC' : undefined,
          hideCurrentYear:
            hideCurrentYearOverride !== undefined
              ? hideCurrentYearOverride
              : hideCurrentYear,
          hideYear:
            hideYearOverride !== undefined ? hideYearOverride : hideYear,
        })
        const formattedTime = formatDate(originalValue, {
          locale,
          options: { timeStyle: options.timeStyle },
        })

        // Use custom separator if provided, otherwise use locale-aware separator
        const separator =
          dateTimeSeparator !== undefined
            ? dateTimeSeparator
            : getDateTimeSeparator(
                locale,
                options.dateStyle,
                options.timeStyle
              )

        return `${formattedDate}${separator}${formattedTime}`
      }

      return formatDate(originalValue, {
        locale,
        options,
        hideCurrentYear:
          hideCurrentYearOverride !== undefined
            ? hideCurrentYearOverride
            : hideCurrentYear,
        hideYear:
          hideYearOverride !== undefined ? hideYearOverride : hideYear,
      })
    },
    [
      date,
      locale,
      dateStyle,
      timeStyle,
      dateTimeSeparator,
      hideCurrentYear,
      hideYear,
      hideDate,
      value,
      children,
      isUTCValue,
    ]
  )

  // Auto-updating relative time with minimal CPU: schedule updates only when the label changes next
  const [label, setLabel] = useState(() => {
    return relativeTime && date
      ? getRelativeTime(
          date,
          locale,
          undefined,
          relativeTimeStyle || dateStyle,
          relativeTimeReference
        )
      : undefined
  })

  useEffect(() => {
    if (!relativeTime || !date) {
      return undefined
    }

    let timeoutId: NodeJS.Timeout

    const scheduleNextUpdate = () => {
      const delay = getRelativeTimeNextUpdateMs(
        date,
        relativeTimeReference
      )
      timeoutId = setTimeout(() => {
        const next = getRelativeTime(
          date,
          locale,
          undefined,
          relativeTimeStyle || dateStyle,
          relativeTimeReference
        )
        setLabel((prev) => (prev !== next ? next : prev))
        scheduleNextUpdate()
      }, delay)
    }

    setLabel(
      getRelativeTime(
        date,
        locale,
        undefined,
        relativeTimeStyle || dateStyle,
        relativeTimeReference
      )
    )
    scheduleNextUpdate()

    return () => {
      clearTimeout(timeoutId)
    }
  }, [
    date,
    locale,
    relativeTime,
    dateStyle,
    relativeTimeStyle,
    relativeTimeReference,
  ])

  // Check if we have a valid date (not invalid Date object)
  const hasValidDate = date && !isNaN(date.getTime())

  // Tooltip always shows the full date format
  const tooltipContent = useMemo(() => {
    if (!hasValidDate) {
      return undefined
    }

    return getAbsoluteDateFormatted({
      options: {
        dateStyle: 'full',
        ...(timeStyle ? { timeStyle } : {}),
      },
      hideYear: false,
      hideCurrentYear: false,
    })
  }, [hasValidDate, getAbsoluteDateFormatted, timeStyle])

  // Always handle duration strings first if they exist
  if (durationValue !== undefined) {
    const originalDurationString = String(value || children)
    const hasScreenReaderText = durationFormattedFull !== durationFormatted
    const showTooltip = durationFormattedFull !== durationFormatted

    return (
      <>
        <time
          {...attributes}
          dateTime={originalDurationString}
          suppressHydrationWarning={isHydrating || undefined}
          ref={showTooltip ? ref : undefined}
        >
          <span
            aria-hidden={hasScreenReaderText}
            suppressHydrationWarning={isHydrating || undefined}
          >
            {isHydrating ? '' : durationFormatted}
          </span>
          {hasScreenReaderText && (
            <span
              className="dnb-sr-only"
              suppressHydrationWarning={isHydrating || undefined}
            >
              {isHydrating ? '' : durationFormattedFull}
            </span>
          )}
        </time>
        {showTooltip && (
          // The screen reader text already contains the full duration
          <Tooltip
            targetElement={ref}
            tooltip={durationFormattedFull}
            triggerOffset={8}
            omitDescribedBy
          />
        )}
      </>
    )
  }

  // Handle invalid dates
  if (!hasValidDate) {
    return (
      // The message is translated with the locale of the context
      <span {...attributes} lang={context.locale}>
        {invalidDate.replace(
          '{value}',
          getInvalidValue({ value, children })
        )}
      </span>
    )
  }

  // Handle relative time mode - always show tooltip (relative time differs from absolute)
  if (relativeTime) {
    const relativeTooltip = getAbsoluteDateFormatted({
      options: {
        dateStyle: 'full',
        timeStyle: timeStyle || 'short',
      },
      hideYear: false,
      hideCurrentYear: false,
    })

    return (
      <>
        <time
          dateTime={getAbsoluteDateTime({
            withTime: true,
            inUTC: isUTCValue,
          })}
          {...attributes}
          {...hydrationProps}
          ref={ref}
        >
          {isHydrating ? '' : label}
        </time>
        <Tooltip
          targetElement={ref}
          tooltip={relativeTooltip}
          triggerOffset={8}
        />
      </>
    )
  }

  // Default date rendering - only show tooltip if content differs
  const displayedContent = getAbsoluteDateFormatted()
  const showTooltip = tooltipContent && tooltipContent !== displayedContent

  return (
    <>
      <time
        dateTime={
          hideDate
            ? date.toISOString()
            : getAbsoluteDateTime({
                // The date of UTC values is only shown in UTC together with the time
                inUTC: isUTCValue && Boolean(timeStyle),
              })
        }
        {...attributes}
        {...hydrationProps}
        ref={showTooltip ? ref : undefined}
      >
        {isHydrating ? (
          ''
        ) : animate && !attributes['aria-disabled'] ? (
          <AnimatedDate
            key={JSON.stringify([
              locale,
              dateStyle,
              timeStyle,
              dateTimeSeparator,
              hideYear,
              hideCurrentYear,
              hideDate,
            ])}
            value={displayedContent}
            timestamp={date.getTime()}
          />
        ) : (
          displayedContent
        )}
      </time>
      {showTooltip && (
        <Tooltip
          targetElement={ref}
          tooltip={tooltipContent}
          triggerOffset={8}
        />
      )}
    </>
  )
}

function getDate({
  value,
  children,
}: Pick<DateFormatProps, 'value' | 'children'>) {
  if (value) {
    // Check if it's a duration string first to avoid unnecessary date conversion
    if (typeof value === 'string' && isValidDuration(value)) {
      return undefined // stop here // Return undefined for duration strings to avoid date conversion
    }
    if (typeof value === 'string') {
      return convertStringToDate(value)
    }
    if (value instanceof Date) {
      return value
    }
    return convertNumberToDate(value)
  }

  const childrenValue = convertJsxToString(children)
  // Check if it's a duration string first to avoid unnecessary date conversion
  if (childrenValue && isValidDuration(childrenValue)) {
    return undefined // stop here // Return undefined for duration strings to avoid date conversion
  }
  return convertStringToDate(childrenValue)
}

function getInvalidValue({
  value,
  children,
}: Pick<DateFormatProps, 'value' | 'children'>): string {
  if (value instanceof Date) {
    return value.toString()
  }

  if (children !== undefined && value === undefined) {
    return String(children)
  }

  return String(value)
}

export default DateFormat

withComponentMarkers(DateFormat, { _supportsSpacingProps: true })
