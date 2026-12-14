import { CopyOnClick } from '@dnb/eufemia/src'
import { CopyOnClickProperties } from '@dnb/eufemia/src/components/copy-on-click/CopyOnClickDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  const label = 'Example reference'

  return (
    <DemoPreview
      component="CopyOnClick"
      components={{ CopyOnClick }}
      initialValues={{
        children: label,
        copyContent: '123456789',
        showCursor: true,
        disabled: false,
      }}
      properties={CopyOnClickProperties}
    >
      <CopyOnClick>{label}</CopyOnClick>
    </DemoPreview>
  )
}
