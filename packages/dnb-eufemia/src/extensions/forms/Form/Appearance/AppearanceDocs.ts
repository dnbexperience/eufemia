import type { PropertiesTableProps } from '../../../../shared/types'

export const FormAppearanceProperties: PropertiesTableProps = {
  size: {
    doc: 'The size of the nested form fields. Can be `medium` or `large`. When not set, the fields use their default size.',
    type: ['"medium"', '"large"'],
    status: 'optional',
  },
}
