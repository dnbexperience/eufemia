import { FormStatus } from '@dnb/eufemia/src'
import { FormStatusProperties } from '@dnb/eufemia/src/components/form-status/FormStatusDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="FormStatus"
      components={{ FormStatus }}
      initialValues={{
        text: 'Enter an account name',
        state: 'error',
        variant: 'plain',
        stretch: false,
        show: true,
      }}
      properties={FormStatusProperties}
    >
      <FormStatus />
    </DemoPreview>
  )
}
