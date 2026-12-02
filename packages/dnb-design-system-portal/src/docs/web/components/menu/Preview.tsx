import { Menu } from '@dnb/eufemia/src'
import { MenuRootProperties } from '@dnb/eufemia/src/components/menu/MenuDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Menu.Root"
      components={{
        'Menu.Root': Menu.Root,
        'Menu.Button': Menu.Button,
        'Menu.List': Menu.List,
        'Menu.Action': Menu.Action,
      }}
      initialValues={{
        placement: 'bottom',
        arrowPosition: 'center',
        alignOnTarget: 'center',
      }}
      properties={MenuRootProperties}
      controls={{
        placement: {
          options: {
            top: 'Top',
            bottom: 'Bottom',
            left: 'Left',
            right: 'Right',
          },
        },
        arrowPosition: {
          options: { left: 'Left', center: 'Center', right: 'Right' },
        },
      }}
    >
      <Menu.Root>
        <Menu.Button text="Menu" icon="chevron_down" />
        <Menu.List>
          <Menu.Action text="Account details" />
          <Menu.Action text="Manage notifications" />
        </Menu.List>
      </Menu.Root>
    </DemoPreview>
  )
}
