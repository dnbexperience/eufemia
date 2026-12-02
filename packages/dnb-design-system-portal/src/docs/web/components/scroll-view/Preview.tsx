import { ScrollView } from '@dnb/eufemia/src/fragments'
import { ScrollViewProperties } from '@dnb/eufemia/src/components/scroll-view/ScrollViewDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="ScrollView"
      components={{ ScrollView }}
      initialValues={{
        interactive: 'auto',
        scrollbarGutter: 'stable',
        'aria-label': 'Scrollable example',
      }}
      properties={ScrollViewProperties}
      controls={{
        interactive: {
          options: { auto: 'Automatic', true: 'Always', false: 'Never' },
        },
        scrollbarGutter: {
          options: { auto: 'Automatic', stable: 'Stable' },
        },
      }}
      sourceImports={[
        "import { ScrollView } from '@dnb/eufemia/fragments'",
      ]}
    >
      <ScrollView style={{ maxHeight: '7rem' }}>
        <div style={{ minHeight: '14rem' }}>
          Scroll to see the rest of this content.
        </div>
      </ScrollView>
    </DemoPreview>
  )
}
