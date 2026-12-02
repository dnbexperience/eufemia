import { Chip } from '@dnb/eufemia/src'
import { ChipProperties } from '@dnb/eufemia/src/components/chip/ChipDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Chip"
      components={{ Chip }}
      initialValues={{
        children: 'Choice',
        variant: 'default',
        size: '',
        disabled: false,
        readOnly: false,
      }}
      properties={ChipProperties}
      omitEmpty={['size']}
      controls={{
        size: {
          options: { '': 'Default', medium: 'Medium', large: 'Large' },
        },
        variant: {
          options: {
            default: 'Default',
            checkbox: 'Checkbox',
            radio: 'Radio',
            addable: 'Addable',
          },
        },
      }}
    >
      <Chip value="choice" />
    </DemoPreview>
  )
}
