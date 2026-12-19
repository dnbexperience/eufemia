type PropertiesTableProps = Record<
  string,
  {
    doc: string
    type: string | string[]
    status: string
    defaultValue?: string
  }
>

const sharedProperties: PropertiesTableProps = {
  value: {
    doc: 'The value to show.',
    type: 'string',
    status: 'optional',
  },
}

const numberProperties: PropertiesTableProps = {
  mode: {
    doc: 'How the number is shown.',
    type: 'string',
    status: 'optional',
  },
  size: {
    doc: 'The size of the widget.',
    type: 'string',
    status: 'optional',
    defaultValue: 'small',
  },
}

const currencyProperties: PropertiesTableProps = {
  mode: {
    doc: 'How the currency is shown.',
    type: 'string',
    status: 'optional',
  },
  size: {
    doc: 'The size of the widget.',
    type: 'string',
    status: 'optional',
    defaultValue: 'large',
  },
}

export const WidgetNumberProperties: PropertiesTableProps = {
  ...sharedProperties,
  ...numberProperties,
}

export const WidgetCurrencyProperties: PropertiesTableProps = {
  ...sharedProperties,
  ...currencyProperties,
}

export const WidgetPanelProperties: PropertiesTableProps = {
  title: {
    doc: 'Title of the panel.',
    type: 'string',
    status: 'optional',
  },
}
