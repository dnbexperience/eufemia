import { Button, P, SkipContent } from '@dnb/eufemia/src'
import { SkipContentProperties } from '@dnb/eufemia/src/components/skip-content/SkipContentDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="SkipContent"
      components={{ SkipContent, Button, P }}
      initialValues={{ text: 'Skip to last button', focusDelay: 400 }}
      properties={SkipContentProperties}
      controls={{
        focusDelay: {
          options: { 0: 'None', 400: '400 ms', 800: '800 ms' },
        },
      }}
    >
      <div>
        <P bottom="small">
          Focus the first button and press Tab to reveal the skip button.
        </P>
        <Button text="First button" right="small" />
        <SkipContent selector="#component-preview-skip-target" />
        <Button text="Second button" right="small" />
        <Button id="component-preview-skip-target" text="Last button" />
      </div>
    </DemoPreview>
  )
}
