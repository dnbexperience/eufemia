import { Radio } from '@dnb/eufemia/src'
import { RadioGroupProperties } from '@dnb/eufemia/src/components/radio/RadioDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Radio.Group"
      components={{ 'Radio.Group': Radio.Group, Radio }}
      initialValues={{
        label: 'Choose an account',
        layoutDirection: 'horizontal',
        size: 'default',
        readOnly: false,
        skeleton: false,
      }}
      properties={RadioGroupProperties}
    >
      <Radio.Group>
        <Radio label="Checking" value="checking" />
        <Radio label="Savings" value="savings" />
      </Radio.Group>
    </DemoPreview>
  )
}
