import { Tag } from '@dnb/eufemia/src'
import { TagProperties } from '@dnb/eufemia/src/components/tag/TagDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Tag"
      components={{ 'Tag.Group': Tag.Group, Tag }}
      initialValues={{
        text: 'AvtaleGiro',
        variant: 'default',
        icon: '',
        skeleton: false,
      }}
      properties={TagProperties}
      controls={{
        icon: {
          options: { '': 'None', check: 'Check', calendar: 'Calendar' },
        },
      }}
    >
      <Tag.Group label="Payment tags">
        <Tag />
      </Tag.Group>
    </DemoPreview>
  )
}
