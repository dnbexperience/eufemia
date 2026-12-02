import { ScrollView } from '@dnb/eufemia/src'
import { ScrollViewProperties } from '@dnb/eufemia/src/components/scroll-view/ScrollViewDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="ScrollView"
      components={{ ScrollView }}
      initialValues={{
        scrollbarGutter: 'stable',
        'aria-label': 'Scrollable example',
      }}
      properties={ScrollViewProperties}
      omitEmpty={['scrollbarGutter']}
      controls={{
        scrollbarGutter: {
          options: { '': 'Automatic', stable: 'Stable' },
        },
      }}
    >
      <ScrollView interactive="auto" style={{ maxHeight: '7rem' }}>
        <div style={{ minHeight: '14rem' }}>
          Scroll to see the rest of this content.
        </div>
      </ScrollView>
    </DemoPreview>
  )
}
