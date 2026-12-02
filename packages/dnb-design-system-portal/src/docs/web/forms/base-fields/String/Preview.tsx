import { Field } from '@dnb/eufemia/src/extensions/forms'
import DemoPreview from '../../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Field.String"
      components={{ 'Field.String': Field.String }}
      initialValues={{
        label: 'Label text',
        placeholder: 'Enter a text…',
        multiline: false,
        labelDescription: '',
        required: false,
        disabled: false,
        readOnly: false,
        width: 'large',
        size: 'default',
      }}
      controls={{
        width: {
          options: {
            small: 'Small',
            medium: 'Medium',
            large: 'Large',
            stretch: 'Stretch',
          },
        },
        size: {
          options: {
            default: 'Default',
            medium: 'Medium',
            large: 'Large',
          },
        },
      }}
      sourceImports={[
        "import { Field } from '@dnb/eufemia/extensions/forms'",
      ]}
    >
      <Field.String />
    </DemoPreview>
  )
}
