import { Drawer, P } from '@dnb/eufemia/src'
import { DrawerProperties } from '@dnb/eufemia/src/components/drawer/DrawerDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <ComponentPreview
      component="Drawer"
      sourceImports={["import { Drawer, P } from '@dnb/eufemia'"]}
      code={(element) => elementCode(element, { Drawer, P })}
      initialValues={{
        title: 'Drawer title',
        containerPlacement: 'right' as const,
        fullscreen: '',
        alignContent: 'left' as const,
        spacing: true,
      }}
      properties={DrawerProperties}
      controls={{
        fullscreen: {
          options: {
            '': 'Default',
            auto: 'Automatic',
            always: 'Always',
            never: 'Never',
          },
        },
        alignContent: {
          options: { left: 'Left', center: 'Center', right: 'Right' },
        },
      }}
    >
      {({ fullscreen, ...values }) => (
        <Drawer
          {...values}
          fullscreen={
            fullscreen === ''
              ? undefined
              : fullscreen === 'auto'
                ? fullscreen
                : fullscreen === 'always'
          }
          triggerProps={{ text: 'Open drawer' }}
        >
          <P>Drawer content</P>
        </Drawer>
      )}
    </ComponentPreview>
  )
}
