import { Dropdown } from '@dnb/eufemia/src'
import { DropdownProperties } from '@dnb/eufemia/src/components/dropdown/DropdownDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Dropdown"
      components={{ Dropdown }}
      initialValues={{
        label: 'Choose a city',
        title: 'Select a city',
        variant: 'secondary',
        stretch: false,
        independentWidth: false,
        disabled: false,
      }}
      properties={DropdownProperties}
    >
      <Dropdown data={['Oslo', 'Bergen', 'Trondheim']} />
    </DemoPreview>
  )
}
