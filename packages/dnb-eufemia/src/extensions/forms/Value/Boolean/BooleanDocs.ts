import type { PropertiesTableProps } from '../../../../shared/types'

export const BooleanProperties: PropertiesTableProps = {
  trueText: {
    doc: 'The text to use when the value is true.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  falseText: {
    doc: 'The text to use when the value is false.',
    type: 'React.ReactNode',
    status: 'optional',
  },
}
