import { Accordion, P } from '@dnb/eufemia/src'
import { AccordionProperties } from '@dnb/eufemia/src/components/accordion/AccordionDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Accordion"
      components={{ Accordion, P }}
      initialValues={{
        title: 'What is an accordion?',
        variant: 'outlined',
        iconPosition: 'left',
        expanded: false,
        disabled: false,
      }}
      properties={AccordionProperties}
    >
      <Accordion>
        <P>Use an accordion to show and hide additional content.</P>
      </Accordion>
    </DemoPreview>
  )
}
