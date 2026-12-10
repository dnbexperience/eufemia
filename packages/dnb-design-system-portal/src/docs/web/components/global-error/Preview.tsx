import { GlobalError } from '@dnb/eufemia/src'
import { GlobalErrorProperties } from '@dnb/eufemia/src/components/global-error/GlobalErrorDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="GlobalError"
      components={{ GlobalError }}
      initialValues={{
        statusCode: '404',
        title: '',
        text: '',
        center: false,
        skeleton: false,
      }}
      properties={GlobalErrorProperties}
      omitEmpty={['title', 'text']}
      controls={{
        statusCode: { options: { '404': '404', '500': '500' } },
      }}
    >
      <GlobalError />
    </DemoPreview>
  )
}
