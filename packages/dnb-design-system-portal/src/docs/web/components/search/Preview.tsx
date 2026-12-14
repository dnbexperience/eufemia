import { Search } from '@dnb/eufemia/src'
import { SearchProperties } from '@dnb/eufemia/src/components/search/SearchDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Search.Input"
      components={{ 'Search.Input': Search.Input }}
      initialValues={{
        label: 'Search',
        placeholder: 'Find a component',
        variant: 'default',
        stretch: false,
        disabled: false,
      }}
      properties={SearchProperties}
      controls={{
        variant: {
          options: {
            default: 'Default',
            compact: 'Compact',
            hero: 'Hero',
          },
        },
      }}
    >
      <Search.Input />
    </DemoPreview>
  )
}
