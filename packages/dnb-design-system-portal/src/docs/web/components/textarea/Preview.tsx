import { Textarea } from '@dnb/eufemia/src'
import { TextareaProperties } from '@dnb/eufemia/src/components/textarea/TextareaDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Textarea"
      components={{ Textarea }}
      initialValues={{
        label: 'Description',
        placeholder: 'Enter a description',
        autoResize: true,
        characterCounter: 100,
        stretch: false,
        size: 'default',
        disabled: false,
      }}
      properties={TextareaProperties}
      controls={{
        characterCounter: {
          options: { '0': 'None', '50': '50', '100': '100', '200': '200' },
        },
      }}
    >
      <Textarea />
    </DemoPreview>
  )
}
