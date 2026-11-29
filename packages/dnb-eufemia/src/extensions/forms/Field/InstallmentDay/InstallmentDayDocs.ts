import type { PropertiesTableProps } from '../../../../shared/types'

export const InstallmentDayProperties: PropertiesTableProps = {
  width: {
    doc: '`small`, `medium` or `large` (default) for predefined standard widths, `stretch` for fill available width. The selected day text, such as "21st day of the month", needs the `large` width; `small` and `medium` cut it off.',
    type: ['string', 'false'],
    status: 'optional',
  },
  size: {
    doc: 'The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default` / `null`. Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).',
    type: ['"small"', '"default"', '"medium"', '"large"'],
    status: 'optional',
  },
  days: {
    doc: 'Constrains which days are available for selection. When not provided, days 1\u201328 are shown. The given order is kept. If the current `value` is not among them, it is still shown and added to the list.',
    type: 'Array<number>',
    status: 'optional',
  },
  showLastDay: {
    doc: 'Set to `false` to remove the "Last day of the month" option from the list. Defaults to `true`. The option is still shown when the current `value` is `\'last\'`.',
    type: 'boolean',
    status: 'optional',
  },
}
