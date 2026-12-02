import { GlobalStatus } from '@dnb/eufemia/src'
import { GlobalStatusProperties } from '@dnb/eufemia/src/components/global-status/GlobalStatusDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="GlobalStatus"
      components={{ GlobalStatus }}
      initialValues={{
        title: 'Some information needs attention',
        text: 'Review the highlighted details.',
        state: 'error',
        hideCloseButton: true,
      }}
      properties={GlobalStatusProperties}
    >
      <GlobalStatus show autoScroll={false} omitSetFocus />
    </DemoPreview>
  )
}
