import { Field } from '@dnb/eufemia/src/extensions/forms'
import DemoPreview from '../../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Field.Number"
      components={{ 'Field.Number': Field.Number }}
      initialValues={{
        showStepControls: false,
        allowNegative: true,
        width: 'medium',
        required: false,
        disabled: false,
        label: 'Number',
        placeholder: 'Enter a number…',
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
      }}
      sourceImports={[
        "import { Field } from '@dnb/eufemia/extensions/forms'",
      ]}
    >
      <Field.Number />
    </DemoPreview>
  )
}
