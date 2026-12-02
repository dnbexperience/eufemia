import { InfoCard } from '@dnb/eufemia/src'
import { InfoCardProperties } from '@dnb/eufemia/src/components/info-card/InfoCardDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="InfoCard"
      components={{ InfoCard }}
      initialValues={{
        title: 'Keep your details up to date',
        text: 'Check that your contact information is correct.',
        centered: false,
        dropShadow: false,
        stretch: false,
        skeleton: false,
      }}
      properties={InfoCardProperties}
    >
      <InfoCard />
    </DemoPreview>
  )
}
