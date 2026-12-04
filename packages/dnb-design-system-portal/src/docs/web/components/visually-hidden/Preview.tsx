import { VisuallyHidden, Anchor } from '@dnb/eufemia/src'
import { VisuallyHiddenProperties } from '@dnb/eufemia/src/components/visually-hidden/VisuallyHiddenDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="VisuallyHidden"
      components={{ VisuallyHidden, Anchor }}
      initialValues={{ focusable: true }}
      properties={VisuallyHiddenProperties}
    >
      <VisuallyHidden>
        <Anchor href="/web/components/button/">
          Skip to the Button documentation
        </Anchor>
      </VisuallyHidden>
    </DemoPreview>
  )
}
