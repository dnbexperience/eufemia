export const ButtonProperties = {
  text: { doc: 'Text.', type: 'string', status: 'optional' },
  label: { doc: 'Label.', type: 'string', status: 'optional' },
  variant: { doc: 'Variant.', type: ['"primary"'], status: 'optional' },
  title: { doc: 'Title.', type: 'string', status: 'optional' },
  stale: { doc: 'Stale.', type: 'string', status: 'optional' },
}

export const ButtonEvents = {
  onClick: { doc: 'Click.', type: 'function', status: 'optional' },
}
