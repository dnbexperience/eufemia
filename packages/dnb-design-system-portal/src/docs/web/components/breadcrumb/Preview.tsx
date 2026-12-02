import { Breadcrumb } from '@dnb/eufemia/src'
import { BreadcrumbProperties } from '@dnb/eufemia/src/components/breadcrumb/BreadcrumbDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Breadcrumb"
      components={{ Breadcrumb }}
      initialValues={{
        navText: 'Back to accounts',
        spacing: true,
        collapsed: false,
      }}
      properties={BreadcrumbProperties}
    >
      <Breadcrumb
        data={[
          { text: 'Home', href: '/' },
          { text: 'Accounts', href: '/web/components/' },
          { text: 'Account details' },
        ]}
      />
    </DemoPreview>
  )
}
