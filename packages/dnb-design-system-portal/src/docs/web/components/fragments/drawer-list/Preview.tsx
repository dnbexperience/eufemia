import { DrawerList } from '@dnb/eufemia/src/fragments'
import { DrawerListProperties } from '@dnb/eufemia/src/fragments/drawer-list/DrawerListDocs'
import DemoPreview from '../../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="DrawerList"
      components={{ DrawerList }}
      initialValues={{
        noDivider: false,
        preventSelection: false,
        focusable: true,
        skipKeysearch: false,
      }}
      properties={DrawerListProperties}
      sourceImports={[
        "import { DrawerList } from '@dnb/eufemia/fragments'",
      ]}
    >
      <DrawerList
        aria-label="Account type"
        data={['Everyday account', 'Savings account', 'Joint account']}
        open
        inline
        preventClose
      />
    </DemoPreview>
  )
}
