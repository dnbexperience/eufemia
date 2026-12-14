import { TermDefinition } from '@dnb/eufemia/src'
import { TermDefinitionProperties } from '@dnb/eufemia/src/components/term-definition/TermDefinitionDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  const initialValues = {
    children: 'Interest rate',
    content:
      'The percentage charged or earned on an amount over a period of time.',
    placement: 'bottom' as const,
    skeleton: false,
  }

  return (
    <DemoPreview
      component="TermDefinition"
      components={{ TermDefinition }}
      initialValues={initialValues}
      properties={TermDefinitionProperties}
    >
      <TermDefinition {...initialValues} />
    </DemoPreview>
  )
}
