import type { PropertiesTableProps } from '../../shared/types'

export const AnimatedDigitsProperties: PropertiesTableProps = {
  value: {
    doc: 'Already formatted text to display. Formatting and update timing belong to the consumer.',
    type: 'string',
    status: 'required',
  },
  previousValue: {
    doc: 'Previous formatted text. Omit to display the value without motion, for example after a locale change. Defaults to `value`.',
    type: 'string',
    status: 'optional',
  },
  direction: {
    doc: 'Direction in which the digits slide during the cascade. Defaults to `up`.',
    type: ['"up"', '"down"'],
    status: 'optional',
  },
  reserveWidth: {
    doc: "Minimum inline size, for example `'6ch'`. Reserves space for the largest expected value and follows the surrounding text alignment.",
    type: 'string',
    status: 'optional',
  },
  decorative: {
    doc: 'Generates decorative text when a parent already provides the complete accessible value. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
}
