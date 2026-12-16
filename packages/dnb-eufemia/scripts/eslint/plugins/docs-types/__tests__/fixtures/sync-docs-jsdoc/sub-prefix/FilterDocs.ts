type PropertiesTableProps = Record<
  string,
  { doc: string; type: string | string[]; status: string }
>

export const PanelProperties: PropertiesTableProps = {
  children: {
    doc: 'Filters rendered inside the panel.',
    type: 'React.ReactNode',
    status: 'optional',
  },
}

export const PanelButtonProperties: PropertiesTableProps = {
  children: {
    doc: 'Button label text.',
    type: 'React.ReactNode',
    status: 'optional',
  },
}

export const ToolbarProperties: PropertiesTableProps = {
  children: {
    doc: 'Toolbar content.',
    type: 'React.ReactNode',
    status: 'optional',
  },
}

export const ToolbarActionsProperties: PropertiesTableProps = {
  children: {
    doc: 'Action buttons.',
    type: 'React.ReactNode',
    status: 'optional',
  },
}

export const TdProperties: PropertiesTableProps = {
  children: {
    doc: 'Cell content.',
    type: 'React.ReactNode',
    status: 'optional',
  },
}

export const TdEventProperties: PropertiesTableProps = {
  onClick: {
    doc: 'Called when the cell is clicked.',
    type: 'function',
    status: 'optional',
  },
}

export const FilterGroupProperties: PropertiesTableProps = {
  label: {
    doc: 'Label of the group.',
    type: 'string',
    status: 'optional',
  },
}
