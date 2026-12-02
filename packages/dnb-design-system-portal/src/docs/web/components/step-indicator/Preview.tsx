import { StepIndicator } from '@dnb/eufemia/src'
import { StepIndicatorProperties } from '@dnb/eufemia/src/components/step-indicator/StepIndicatorDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="StepIndicator"
      components={{ StepIndicator }}
      initialValues={{
        overviewTitle: 'Open an account',
        currentStep: 1,
        expandedInitially: true,
        hideNumbers: false,
        skeleton: false,
      }}
      properties={StepIndicatorProperties}
      controls={{
        currentStep: {
          options: {
            '0': 'Your details',
            '1': 'Review',
            '2': 'Confirmation',
          },
        },
      }}
    >
      <StepIndicator
        mode="static"
        data={['Your details', 'Review', 'Confirmation']}
      />
    </DemoPreview>
  )
}
