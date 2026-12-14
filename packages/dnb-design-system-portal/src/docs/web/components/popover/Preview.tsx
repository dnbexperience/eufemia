import { Button, Popover } from '@dnb/eufemia/src'
import { PopoverProperties } from '@dnb/eufemia/src/components/popover/PopoverDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Popover"
      components={{ Popover, Button }}
      initialValues={{
        title: 'Need help?',
        children: 'Find more information about this field here.',
        placement: 'bottom',
        hideArrow: false,
        hideCloseButton: false,
        noInnerSpace: false,
      }}
      properties={PopoverProperties}
      controls={{
        placement: {
          options: {
            top: 'Top',
            bottom: 'Bottom',
            left: 'Left',
            right: 'Right',
          },
        },
      }}
    >
      <Popover trigger={<Button text="Open popover" />} />
    </DemoPreview>
  )
}
