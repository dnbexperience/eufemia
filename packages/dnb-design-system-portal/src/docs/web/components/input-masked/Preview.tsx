import { InputMasked } from '@dnb/eufemia/src'
import { InputMaskedProperties } from '@dnb/eufemia/src/components/input-masked/InputMaskedDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="InputMasked"
      components={{ InputMasked }}
      initialValues={{
        label: 'Amount',
        placeholder: 'Enter an amount',
        asCurrency: true,
        stretch: false,
        disabled: false,
      }}
      properties={InputMaskedProperties}
    >
      <InputMasked />
    </DemoPreview>
  )
}
