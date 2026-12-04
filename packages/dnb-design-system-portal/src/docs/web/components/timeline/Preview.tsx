import { Timeline } from '@dnb/eufemia/src'
import { TimelineItemProperties } from '@dnb/eufemia/src/components/timeline/TimelineDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  const initialValues = {
    title: 'Payment received',
    state: 'completed' as const,
    subtitle: 'April 15',
    infoMessage: '',
    skeleton: false,
  }

  return (
    <DemoPreview
      component="Timeline.Item"
      components={{ Timeline, 'Timeline.Item': Timeline.Item }}
      initialValues={initialValues}
      properties={TimelineItemProperties}
    >
      <Timeline>
        <Timeline.Item {...initialValues} />
      </Timeline>
    </DemoPreview>
  )
}
