import {
  elementProperty as sharedElement,
  sizeProperty,
} from './SharedDocsEntries'
import { otherProperty } from './notShared'

const localProperty = {
  doc: 'Local shared doc.',
  type: 'string',
  status: 'optional',
}

export const AlphaProperties = {
  element: sharedElement,
  local: localProperty,
  size: sizeProperty,
  other: otherProperty,
}
