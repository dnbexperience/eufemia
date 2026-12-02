import { ListFormat } from '@dnb/eufemia/src'
import { ListFormatProperties } from '@dnb/eufemia/src/components/list-format/ListFormatDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="ListFormat"
      components={{ ListFormat }}
      initialValues={{ variant: 'text' }}
      properties={ListFormatProperties}
      controls={{
        variant: {
          options: {
            text: 'Text',
            ul: 'Bulleted list',
            ol: 'Numbered list',
          },
        },
      }}
    >
      <ListFormat value={['Oslo', 'Bergen', 'Trondheim']} />
    </DemoPreview>
  )
}
