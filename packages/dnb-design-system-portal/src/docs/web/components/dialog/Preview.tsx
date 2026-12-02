import { Dialog, P } from '@dnb/eufemia/src'
import { DialogProperties } from '@dnb/eufemia/src/components/dialog/DialogDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Dialog"
      components={{ Dialog, P }}
      initialValues={{
        title: 'Dialog title',
        variant: 'information',
        description: '',
        verticalAlignment: 'center',
        alignContent: 'left',
        fullscreen: false,
        spacing: true,
      }}
      properties={DialogProperties}
    >
      <Dialog triggerProps={{ text: 'Open dialog' }}>
        <P>Some additional information goes here.</P>
      </Dialog>
    </DemoPreview>
  )
}
