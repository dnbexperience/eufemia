import { Icon } from '@dnb/eufemia/src'
import { IconProperties } from '@dnb/eufemia/src/components/icon/IconDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Icon"
      components={{ Icon }}
      initialValues={{
        icon: 'bell',
        size: 'default',
        alt: '',
        skeleton: false,
      }}
      properties={IconProperties}
      controls={{
        icon: {
          options: {
            bell: 'Bell',
            information: 'Information',
            calendar: 'Calendar',
            check: 'Check',
          },
        },
        size: {
          options: { default: 'Default', medium: 'Medium', auto: 'Auto' },
        },
      }}
    >
      <Icon />
    </DemoPreview>
  )
}
