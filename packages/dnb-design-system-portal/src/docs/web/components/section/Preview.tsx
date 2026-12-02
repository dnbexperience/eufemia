import { Section, P } from '@dnb/eufemia/src'
import { SectionProperties } from '@dnb/eufemia/src/components/section/SectionDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Section"
      components={{ Section, P }}
      initialValues={{
        variant: 'information',
        outline: false,
        dropShadow: false,
        roundedCorner: true,
        breakout: false,
      }}
      properties={SectionProperties}
      controls={{
        variant: {
          options: {
            error: 'Error',
            information: 'Information',
            warning: 'Warning',
            success: 'Success',
            divider: 'Divider',
            transparent: 'Transparent',
          },
        },
      }}
    >
      <Section>
        <P>A section groups related content.</P>
      </Section>
    </DemoPreview>
  )
}
