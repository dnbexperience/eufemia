import { StepIndicator } from '@dnb/eufemia/src'
import { StepIndicatorProperties } from '@dnb/eufemia/src/components/step-indicator/StepIndicatorDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <ComponentPreview
      component="StepIndicator"
      code={(element) => elementCode(element, { StepIndicator })}
      initialValues={{
        overviewTitle: '',
        currentStep: 0,
        expandedInitially: false,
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
      {({ overviewTitle, expandedInitially, ...values }) => (
        <StepIndicator
          key={String(expandedInitially)}
          mode="static"
          data={['Your details', 'Review', 'Confirmation']}
          {...values}
          overviewTitle={overviewTitle || undefined}
          expandedInitially={expandedInitially}
        />
      )}
    </ComponentPreview>
  )
}
