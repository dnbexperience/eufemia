import { Input } from '@dnb/eufemia/src'
import { InputProperties } from '@dnb/eufemia/src/components/input/InputDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Input"
      components={{ Input }}
      initialValues={{
        label: 'Account name',
        placeholder: 'Enter a name',
        icon: '',
        size: 'default',
        stretch: false,
        showClearButton: false,
        disabled: false,
        readOnly: false,
      }}
      properties={InputProperties}
      controls={{
        size: {
          options: {
            small: 'Small',
            default: 'Default',
            medium: 'Medium',
            large: 'Large',
          },
        },
        icon: {
          options: {
            '': 'None',
            search: 'Search',
            information: 'Information',
          },
        },
      }}
    >
      <Input />
    </DemoPreview>
  )
}
