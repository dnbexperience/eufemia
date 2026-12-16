type PropertiesTableProps = Record<
  string,
  { doc: string; type: string | string[]; status: string }
>

const sharedProperties: PropertiesTableProps = {
  value: {
    doc: 'The value to show.',
    type: 'string',
    status: 'optional',
  },
}

export const WidgetNumberProperties: PropertiesTableProps = {
  ...sharedProperties,
  mode: {
    doc: 'How the number is shown.',
    type: 'string',
    status: 'optional',
  },
}

export const WidgetCurrencyProperties: PropertiesTableProps = {
  ...sharedProperties,
  mode: {
    doc: 'How the currency is shown.',
    type: 'string',
    status: 'optional',
  },
}

export const WidgetPanelProperties: PropertiesTableProps = {
  title: {
    doc: 'Title of the panel.',
    type: 'string',
    status: 'optional',
  },
}
