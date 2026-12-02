import { HelpButton } from '@dnb/eufemia/src'
import { HelpButtonProperties } from '@dnb/eufemia/src/components/help-button/HelpButtonDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="HelpButton"
      components={{ HelpButton }}
      initialValues={{
        title: 'About this field',
        children: 'Enter the name that appears on your statement.',
        icon: 'question',
      }}
      properties={HelpButtonProperties}
      controls={{
        icon: {
          options: { question: 'Question', information: 'Information' },
        },
      }}
    >
      <HelpButton />
    </DemoPreview>
  )
}
