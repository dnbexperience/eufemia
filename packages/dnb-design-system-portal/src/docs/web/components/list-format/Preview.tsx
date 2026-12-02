import { ListFormat } from '@dnb/eufemia/src'
import { ListFormatProperties } from '@dnb/eufemia/src/components/list-format/ListFormatDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="ListFormat"
      components={{ ListFormat }}
      initialValues={{
        variant: 'long',
        format: 'text',
        listType: 'conjunction',
      }}
      properties={ListFormatProperties}
    >
      <ListFormat value={['Oslo', 'Bergen', 'Trondheim']} />
    </DemoPreview>
  )
}
