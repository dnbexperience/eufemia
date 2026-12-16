import { elementProperty as sharedElement } from './sharedEntries'

const localProperty = {
  doc: 'Local shared doc.',
  type: 'string',
  status: 'optional',
}

export const AlphaProperties = {
  element: sharedElement,
  local: localProperty,
}
