export const ButtonProperties = {
  text: { doc: 'Text.', type: 'string', status: 'optional' },
  stale: { doc: 'Stale.', type: 'string', status: 'optional' },
  removed: undefined,
}

export const ButtonEvents = {
  onClick: { doc: 'Click.', type: 'function', status: 'optional' },
}
