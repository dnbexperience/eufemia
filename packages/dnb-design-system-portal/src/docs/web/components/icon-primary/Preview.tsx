import { IconPrimary } from '@dnb/eufemia/src'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="IconPrimary"
      components={{ IconPrimary }}
      initialValues={{
        icon: 'bell',
        size: 'default',
        alt: '',
        skeleton: false,
      }}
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
      <IconPrimary />
    </DemoPreview>
  )
}
