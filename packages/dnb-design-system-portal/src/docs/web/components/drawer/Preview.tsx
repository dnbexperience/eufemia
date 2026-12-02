import { Drawer, P } from '@dnb/eufemia/src'
import { DrawerProperties } from '@dnb/eufemia/src/components/drawer/DrawerDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Drawer"
      components={{ Drawer, P }}
      initialValues={{
        title: 'Drawer title',
        containerPlacement: 'right',
        fullscreen: false,
        alignContent: 'left',
        spacing: true,
      }}
      properties={DrawerProperties}
      controls={{
        alignContent: {
          options: { left: 'Left', center: 'Center', right: 'Right' },
        },
      }}
    >
      <Drawer triggerProps={{ text: 'Open drawer' }}>
        <P>Drawer content</P>
      </Drawer>
    </DemoPreview>
  )
}
