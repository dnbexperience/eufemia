import { Anchor } from '@dnb/eufemia/src'
import { AnchorProperties } from '@dnb/eufemia/src/components/anchor/AnchorDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Anchor"
      components={{ Anchor }}
      initialValues={{
        children: 'Visit dnb.no',
        icon: '',
        noUnderline: false,
        iconPosition: 'left',
        disabled: false,
      }}
      properties={AnchorProperties}
      controls={{
        icon: {
          options: {
            '': 'None',
            arrow_right: 'Arrow right',
            download: 'Download',
            information: 'Information',
          },
        },
      }}
    >
      <Anchor href="https://dnb.no/" target="_blank" rel="noreferrer" />
    </DemoPreview>
  )
}
