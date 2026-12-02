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
        variant: 'checkbox',
        size: 'medium',
        disabled: false,
        readOnly: false,
      }}
      properties={ChipProperties}
      controls={{
        variant: {
          options: {
            checkbox: 'Checkbox',
            radio: 'Radio',
            button: 'Button',
          },
        },
      }}
    >
      <Chip value="choice" />
    </DemoPreview>
  )
}
