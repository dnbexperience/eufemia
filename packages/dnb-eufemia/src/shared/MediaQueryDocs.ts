import type { PropertiesTableProps } from '../shared/types'

export const MediaQueryProperties: PropertiesTableProps = {
  when: {
    doc: "Define a list of sizes to match, given as an object `{ min: 'small', max: 'medium' }` or as an array `[{ min: 'small', max: 'medium' }, { min: 'medium', max: 'large' }]`.",
    type: 'object',
    status: 'optional',
  },
  query: {
    doc: 'A MediaQuery as a string similar to the CSS API, but without `@media`.',
    type: 'object',
    status: 'optional',
  },
  not: {
    doc: 'Reverts the defined queries as a whole.',
    type: 'boolean',
    status: 'optional',
  },
  matchOnSSR: {
    doc: 'If set to `true`, it will match and return the given children during SSR.',
    type: 'boolean',
    status: 'optional',
  },
  disabled: {
    doc: 'If set to `true`, no media query is used, and the children are not rendered.',
    type: 'boolean',
    status: 'optional',
  },
  correctRange: {
    doc: 'Corrects the size of the media query ranges, so they do not overlap (e.g. `medium` will be from `40.00625em` to `60em`). Defaults to `true`.',
    type: 'boolean',
    status: 'optional',
  },
  log: {
    doc: 'If set to `true`, the resulting media query string is logged to the console. For debugging.',
    type: 'boolean',
    status: 'optional',
  },
  children: {
    doc: 'The content to be wrapped in the media query.',
    type: 'React.ReactNode',
    status: 'optional',
  },

  // Conditions given in `when` or `query`, not as properties.
  min: undefined,
  max: undefined,
  screen: undefined,
  minWidth: undefined,
  maxWidth: undefined,
  orientation: undefined,
  all: undefined,
  monochrome: undefined,
  aspectRatio: undefined,
}
