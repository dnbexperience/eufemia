import { Anchor } from '@dnb/eufemia/src'
import { AnchorProperties } from '@dnb/eufemia/src/components/anchor/AnchorDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <ComponentPreview
      component="Anchor"
      code={(element) => elementCode(element, { Anchor })}
      initialValues={{
        children: 'Visit dnb.no',
        icon: '',
        iconPosition: 'left' as 'left' | 'right',
        openInNewTab: false,
        disabled: false,
        skeleton: false,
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
        openInNewTab: { label: 'Open in a new tab' },
      }}
    >
      {({ openInNewTab, ...values }) => (
        <Anchor
          href="https://dnb.no/"
          {...values}
          target={openInNewTab ? '_blank' : undefined}
        />
      )}
    </ComponentPreview>
  )
}
