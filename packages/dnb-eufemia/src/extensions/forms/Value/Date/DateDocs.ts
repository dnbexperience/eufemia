import type { PropertiesTableProps } from '../../../../shared/types'

export const DateProperties: PropertiesTableProps = {
  variant: {
    doc: 'Defines the variant of the date. Can be `long`, `short` or `numeric`. Defaults to `long`.',
    type: ['"long"', '"short"', '"numeric"'],
    status: 'optional',
  },
  dateFormat: {
    doc: 'Defines the date format for handling the internal date value. The default value is `yyyy-MM-dd`.',
    type: 'string',
    status: 'optional',
  },
  locale: {
    doc: 'Defines the locale of the date. Defaults to the locale from context, which is `nb-NO` unless set.',
    type: 'string',
    status: 'optional',
  },
}
