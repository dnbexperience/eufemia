import { Tabs } from '@dnb/eufemia/src'
import { TabsProperties } from '@dnb/eufemia/src/components/tabs/TabsDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

const styleOptions = {
  '': 'Default',
  divider: 'Divider',
  white: 'White',
  transparent: 'Transparent',
}

export default function Preview() {
  return (
    <DemoPreview
      component="Tabs"
      components={{ Tabs, 'Tabs.Content': Tabs.Content }}
      initialValues={{
        align: 'left',
        tabsStyle: '',
        contentStyle: '',
        noBorder: false,
        breakout: false,
        skeleton: false,
      }}
      properties={TabsProperties}
      controls={{
        tabsStyle: { options: styleOptions },
        contentStyle: { options: styleOptions },
      }}
      omitEmpty={['tabsStyle', 'contentStyle']}
    >
      <Tabs>
        <Tabs.Content title="Overview">Account overview</Tabs.Content>
        <Tabs.Content title="Activity">Recent activity</Tabs.Content>
      </Tabs>
    </DemoPreview>
  )
}
