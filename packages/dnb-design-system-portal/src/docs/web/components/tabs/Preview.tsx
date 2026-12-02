import { Tabs } from '@dnb/eufemia/src'
import { TabsProperties } from '@dnb/eufemia/src/components/tabs/TabsDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Tabs"
      components={{ Tabs, 'Tabs.Content': Tabs.Content }}
      initialValues={{
        align: 'left',
        tabsStyle: 'default',
        contentStyle: 'default',
        noBorder: false,
        breakout: false,
        skeleton: false,
      }}
      properties={TabsProperties}
    >
      <Tabs>
        <Tabs.Content title="Overview">Account overview</Tabs.Content>
        <Tabs.Content title="Activity">Recent activity</Tabs.Content>
      </Tabs>
    </DemoPreview>
  )
}
