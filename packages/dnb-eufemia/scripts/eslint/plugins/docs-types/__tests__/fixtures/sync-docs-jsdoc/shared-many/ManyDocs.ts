type PropertiesTableProps = Record<
  string,
  { doc: string; type: string | string[]; status: string }
>

export const ManySortProperties: PropertiesTableProps = {
  value: {
    doc: 'The selected sort value.',
    type: 'string',
    status: 'optional',
  },
}

export const ManySearchProperties: PropertiesTableProps = {
  placeholder: {
    doc: 'Placeholder text for the search input.',
    type: 'string',
    status: 'optional',
  },
}
