import { Upload } from '@dnb/eufemia/src'
import { UploadProperties } from '@dnb/eufemia/src/components/upload/UploadDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Upload"
      components={{ Upload }}
      initialValues={{
        variant: 'default',
        title: 'Upload a document',
        text: 'Choose a file or drag it here.',
        filesAmountLimit: 100,
        disableDragAndDrop: false,
        allowDuplicates: false,
        skeleton: false,
      }}
      properties={UploadProperties}
      controls={{
        filesAmountLimit: {
          options: {
            '1': 'One',
            '2': 'Two',
            '3': 'Three',
            '5': 'Five',
            '100': '100 (default)',
          },
        },
      }}
    >
      <Upload acceptedFileTypes={['jpg', 'png']} />
    </DemoPreview>
  )
}
