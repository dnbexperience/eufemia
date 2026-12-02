import { Modal, P } from '@dnb/eufemia/src'
import { ModalProperties } from '@dnb/eufemia/src/components/modal/ModalDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Modal"
      components={{ Modal, P }}
      initialValues={{
        title: 'Account details',
        fullscreen: false,
        verticalAlignment: 'center',
        alignContent: 'left',
        spacing: true,
        hideCloseButton: false,
        preventOverlayClose: false,
      }}
      properties={ModalProperties}
      controls={{
        verticalAlignment: { options: { center: 'Center', top: 'Top' } },
        alignContent: {
          options: { left: 'Left', center: 'Center', right: 'Right' },
        },
      }}
    >
      <Modal triggerProps={{ text: 'Open modal' }}>
        <P>Use a modal to display focused content.</P>
      </Modal>
    </DemoPreview>
  )
}
