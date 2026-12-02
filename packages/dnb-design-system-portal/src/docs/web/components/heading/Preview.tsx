import { Heading } from '@dnb/eufemia/src'
import { HeadingProperties } from '@dnb/eufemia/src/components/heading/HeadingDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Heading"
      components={{ Heading }}
      initialValues={{
        children: 'Example heading',
        size: 'large',
        level: '2',
        skeleton: false,
      }}
      properties={HeadingProperties}
      controls={{
        level: {
          options: {
            '2': 'H2',
            '3': 'H3',
            '4': 'H4',
            '5': 'H5',
            '6': 'H6',
          },
        },
      }}
    >
      <Heading />
    </DemoPreview>
  )
}
