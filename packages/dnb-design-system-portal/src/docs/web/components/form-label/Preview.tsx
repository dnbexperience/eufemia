import { FormLabel } from '@dnb/eufemia/src'
import { FormLabelProperties } from '@dnb/eufemia/src/components/form-label/FormLabelDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="FormLabel"
      components={{ FormLabel }}
      initialValues={{
        text: 'Account name',
        vertical: false,
        size: 'default',
        disabled: false,
        skeleton: false,
      }}
      properties={FormLabelProperties}
    >
      <FormLabel />
    </DemoPreview>
  )
}
