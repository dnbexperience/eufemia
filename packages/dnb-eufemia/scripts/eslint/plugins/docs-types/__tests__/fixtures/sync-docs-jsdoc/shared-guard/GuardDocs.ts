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

export const GuardNumberProperties: PropertiesTableProps = {
  ...sharedProperties,
}

export const GuardEvents: PropertiesTableProps = {
  onChange: {
    doc: 'Called when the value changes.',
    type: 'function',
    status: 'optional',
  },
}
