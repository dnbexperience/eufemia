import { Card, P } from '@dnb/eufemia/src'
import { CardProperties } from '@dnb/eufemia/src/components/card/CardDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Card"
      components={{ Card, P }}
      initialValues={{
        title: 'Card title',
        filled: true,
        outline: false,
        dropShadow: false,
        stack: false,
      }}
      properties={CardProperties}
    >
      <Card>
        <P>Keep related content together in a card.</P>
      </Card>
    </DemoPreview>
  )
}
