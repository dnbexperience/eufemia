import { Badge } from '@dnb/eufemia/src'
import { BadgeProperties } from '@dnb/eufemia/src/components/badge/BadgeDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Badge"
      components={{ Badge }}
      initialValues={{
        content: 'New',
        status: 'default',
        subtle: false,
        icon: '',
        skeleton: false,
      }}
      properties={BadgeProperties}
      controls={{
        icon: {
          options: {
            '': 'None',
            information: 'Information',
            bell: 'Bell',
            calendar: 'Calendar',
          },
        },
      }}
    >
      <Badge content="New" />
    </DemoPreview>
  )
}
