import type { PropertiesTableProps } from '../../shared/types'

export const DateFormatProperties: PropertiesTableProps = {
  value: {
    doc: 'The date that will be formatted. A number is read as a date (like `20250801`) or as a timestamp in milliseconds (like `Date.now()`). A number with up to 8 digits is only read as a date.',
    type: ['Date', 'string', 'number'],
    status: 'optional',
  },
  children: {
    doc: 'The date or ISO 8601 duration to format, given as text. Used when `value` is not set.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  dateStyle: {
    doc: 'Defines the style used to format the date. Also affects duration formatting when using ISO 8601 duration strings. Defaults to `long`.',
    type: ['"long"', '"medium"', '"short"', '"full"'],
    status: 'optional',
  },
  hideCurrentYear: {
    doc: 'When `true`, the year is hidden if the date is in the current year, for any `dateStyle` (e.g. "4. feb." instead of "4. feb. 2025"). Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  hideYear: {
    doc: 'When `true`, the year is always hidden from the formatted date, for any `dateStyle`. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  hideDate: {
    doc: 'Shows only the time for absolute dates. Defaults to `false`. Uses `timeStyle="short"` unless specified. Ignores `dateStyle`, `hideYear`, and `hideCurrentYear`. The tooltip still shows the full date and time. UTC strings keep UTC time. Pass a `Date` object for local time.',
    type: 'boolean',
    status: 'optional',
  },
  timeStyle: {
    doc: 'Defines the style used to format the time. If provided, time is included in the output.',
    type: ['"long"', '"medium"', '"short"', '"full"'],
    status: 'optional',
  },
  animate: {
    doc: 'Cascades digits within each changing numeric date or time field from left to right, 25 ms apart with a 160 ms slide per digit. Text such as month names changes immediately. Initial values, formatting changes, and values revealed after a skeleton appear without motion. Respects reduced motion. Relative times and durations are not animated. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  dateTimeSeparator: {
    doc: 'Custom separator used between date and time when both are rendered (e.g. " - "). When not provided, uses the locale-appropriate separator (e.g. " kl. " for Norwegian, " at " for English).',
    type: 'string',
    status: 'optional',
  },
  relativeTime: {
    doc: 'If set to `true`, actual dates will be formatted as relative time (e.g., "2 hours ago"). ISO 8601 duration strings (e.g., "PT1H") are automatically detected and formatted without this property. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  relativeTimeStyle: {
    doc: 'Defines the style used to format relative time. Defaults to `dateStyle` when not provided.',
    type: ['"long"', '"medium"', '"short"', '"full"'],
    status: 'optional',
  },
  relativeTimeReference: {
    doc: 'A function that returns a Date object to use as the reference point for relative time calculations. If not provided, the current time is used.',
    type: 'function',
    status: 'optional',
  },
  locale: {
    doc: "A string in [Intl.DateTimeFormat locale](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl#locales_argument) format. Duration formatting supports all locales using the browser's built-in internationalization. Defaults to `nb-NO`.",
    type: 'string',
    status: 'optional',
  },
  skeleton: {
    doc: 'If set to `true`, an overlaying skeleton with animation will be shown.',
    type: 'boolean',
    status: 'optional',
  },
  id: {
    doc: 'The `id` of the root element, which is a `time` element for valid dates.',
    type: 'string',
    status: 'optional',
  },
  title: {
    doc: 'The `title` attribute of the root element.',
    type: 'string',
    status: 'optional',
  },
  'aria-label': {
    doc: 'The `aria-label` attribute of the root element.',
    type: 'string',
    status: 'optional',
  },
  'aria-labelledby': {
    doc: 'The `aria-labelledby` attribute of the root element.',
    type: 'string',
    status: 'optional',
  },
  'aria-describedby': {
    doc: 'The `aria-describedby` attribute of the root element.',
    type: 'string',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}
