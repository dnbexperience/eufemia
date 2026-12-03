import { Modal, P } from '@dnb/eufemia/src'
import { ModalProperties } from '@dnb/eufemia/src/components/modal/ModalDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <ComponentPreview
      component="Modal"
      sourceImports={["import { Modal, P } from '@dnb/eufemia'"]}
      code={(element) =>
        elementCode(element, {
          Modal,
          'Modal.Bar': Modal.Bar,
          'Modal.Header': Modal.Header,
          P,
        })
      }
      initialValues={{
        title: 'Account details',
        fullscreen: '',
        verticalAlignment: 'center' as const,
        hideCloseButton: false,
        preventOverlayClose: false,
      }}
      properties={ModalProperties}
      controls={{
        fullscreen: {
          options: {
            '': 'Default',
            auto: 'Automatic',
            always: 'Always',
            never: 'Never',
          },
        },
        verticalAlignment: { options: { center: 'Center', top: 'Top' } },
      }}
    >
      {({ fullscreen, ...values }) => (
        <Modal
          {...values}
          fullscreen={
            fullscreen === ''
              ? undefined
              : fullscreen === 'auto'
                ? fullscreen
                : fullscreen === 'always'
          }
          id="preview-modal-example"
          triggerProps={{ text: 'Open modal' }}
        >
          <div
            style={{
              padding: '2rem',
              backgroundColor: 'var(--token-color-background-neutral)',
            }}
          >
            <Modal.Bar>
              <Modal.Header />
            </Modal.Bar>
            <P id="dnb-modal-preview-modal-example-content">
              Use a modal to display focused content.
            </P>
          </div>
        </Modal>
      )}
    </ComponentPreview>
  )
}
