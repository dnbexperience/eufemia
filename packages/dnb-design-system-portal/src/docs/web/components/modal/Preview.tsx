import { Modal, P } from '@dnb/eufemia/src'
import { ModalProperties } from '@dnb/eufemia/src/components/modal/ModalDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Modal"
      components={{
        Modal,
        'Modal.Bar': Modal.Bar,
        'Modal.Header': Modal.Header,
        P,
      }}
      initialValues={{
        title: 'Account details',
        fullscreen: false,
        verticalAlignment: 'center',
        hideCloseButton: false,
        preventOverlayClose: false,
      }}
      properties={ModalProperties}
      controls={{
        verticalAlignment: { options: { center: 'Center', top: 'Top' } },
      }}
    >
      <Modal id="preview-modal" triggerProps={{ text: 'Open modal' }}>
        <div
          style={{
            padding: '2rem',
            backgroundColor: 'var(--token-color-background-neutral)',
          }}
        >
          <Modal.Bar>
            <Modal.Header />
          </Modal.Bar>
          <P id="dnb-modal-preview-modal-content">
            Use a modal to display focused content.
          </P>
        </div>
      </Modal>
    </DemoPreview>
  )
}
