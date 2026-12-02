import { Autocomplete } from '@dnb/eufemia/src'
import { AutocompleteProperties } from '@dnb/eufemia/src/components/autocomplete/AutocompleteDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Autocomplete"
      components={{ Autocomplete }}
      initialValues={{
        label: 'Choose a city',
        placeholder: 'Start typing',
        showClearButton: true,
        size: 'default',
        stretch: false,
        openOnFocus: true,
      }}
      properties={AutocompleteProperties}
    >
      <Autocomplete data={['Oslo', 'Bergen', 'Trondheim']} />
    </DemoPreview>
  )
}
