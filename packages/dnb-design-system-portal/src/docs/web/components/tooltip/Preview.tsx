import { Button, Tooltip } from '@dnb/eufemia/src'
import { TooltipProperties } from '@dnb/eufemia/src/components/tooltip/TooltipDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

const components = { Button, Tooltip }

export default function Preview() {
  return (
    <ComponentPreview
      component="Tooltip"
      sourceImports={["import { Button, Tooltip } from '@dnb/eufemia'"]}
      code={(element) => elementCode(element, components)}
      initialValues={{
        children: 'More information',
        open: '',
        placement: 'top' as const,
        size: 'default' as const,
        arrow: 'center' as const,
      }}
      properties={TooltipProperties}
      controls={{
        open: {
          label: 'Visibility',
          options: {
            '': 'On hover or focus',
            open: 'Open',
            closed: 'Closed',
          },
        },
      }}
    >
      {({ open, ...values }) => (
        <Tooltip
          {...values}
          open={open === '' ? undefined : open === 'open'}
          targetElement={<Button text="More info" />}
        />
      )}
    </ComponentPreview>
  )
}
