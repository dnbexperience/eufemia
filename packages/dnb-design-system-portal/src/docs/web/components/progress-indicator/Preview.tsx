import { ProgressIndicator } from '@dnb/eufemia/src'
import { ProgressIndicatorProperties } from '@dnb/eufemia/src/components/progress-indicator/ProgressIndicatorDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="ProgressIndicator"
      components={{ ProgressIndicator }}
      initialValues={{
        type: 'linear',
        progress: 50,
        label: 'Loading',
        size: 'default',
        showDefaultLabel: false,
        show: true,
      }}
      properties={ProgressIndicatorProperties}
      controls={{
        size: {
          options: {
            default: 'Default',
            small: 'Small',
            medium: 'Medium',
            large: 'Large',
            huge: 'Huge',
          },
        },
        progress: {
          options: {
            '0': '0%',
            '25': '25%',
            '50': '50%',
            '75': '75%',
            '100': '100%',
          },
        },
      }}
    >
      <ProgressIndicator />
    </DemoPreview>
  )
}
