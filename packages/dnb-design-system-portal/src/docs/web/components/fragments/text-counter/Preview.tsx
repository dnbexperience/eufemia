import { TextCounter } from '@dnb/eufemia/src/fragments'
import { TextCounterProperties } from '@dnb/eufemia/src/fragments/text-counter/TextCounterDocs'
import DemoPreview from '../../../../../shared/parts/DemoPreview'

export default function Preview() {
  const initialValues = {
    text: 'Payment description',
    variant: 'down' as const,
    max: 30,
  }

  return (
    <DemoPreview
      component="TextCounter"
      components={{ TextCounter }}
      initialValues={initialValues}
      properties={TextCounterProperties}
      controls={{
        max: {
          options: { '10': '10', '20': '20', '30': '30', '50': '50' },
        },
      }}
      sourceImports={[
        "import { TextCounter } from '@dnb/eufemia/fragments'",
      ]}
    >
      <TextCounter {...initialValues} />
    </DemoPreview>
  )
}
