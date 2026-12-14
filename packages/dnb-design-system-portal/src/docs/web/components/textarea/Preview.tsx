import { Textarea } from '@dnb/eufemia/src'
import type { TextareaSize } from '@dnb/eufemia/src/components/Textarea'
import { TextareaProperties } from '@dnb/eufemia/src/components/textarea/TextareaDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'

export default function Preview() {
  return (
    <ComponentPreview
      component="Textarea"
      initialValues={{
        label: 'Description',
        placeholder: 'Enter a description',
        autoResize: false,
        characterCounter: 0,
        stretch: false,
        size: '' as TextareaSize | '',
        disabled: false,
      }}
      properties={TextareaProperties}
      controls={{
        characterCounter: {
          options: { '0': 'None', '50': '50', '100': '100', '200': '200' },
        },
        size: {
          options: {
            '': 'Default (small)',
            medium: 'Medium',
            large: 'Large',
          },
        },
      }}
    >
      {({ characterCounter, size, ...values }) => (
        <Textarea
          {...values}
          characterCounter={characterCounter || undefined}
          size={size || undefined}
        />
      )}
    </ComponentPreview>
  )
}
