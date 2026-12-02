import { Button, Tooltip } from '@dnb/eufemia/src'
import { TooltipProperties } from '@dnb/eufemia/src/components/tooltip/TooltipDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Tooltip"
      components={{ Button, Tooltip }}
      initialValues={{
        children: 'More information',
        placement: 'top',
        size: 'default',
        open: true,
        arrow: true,
      }}
      properties={TooltipProperties}
    >
      <Button text="More info">
        <Tooltip />
      </Button>
    </DemoPreview>
  )
}
