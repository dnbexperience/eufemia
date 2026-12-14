import { DateFormat } from '@dnb/eufemia/src'
import { DateFormatProperties } from '@dnb/eufemia/src/components/date-format/DateFormatDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="DateFormat"
      components={{ DateFormat }}
      initialValues={{
        value: '2025-08-01',
        dateStyle: 'long',
        hideYear: false,
        hideCurrentYear: false,
        skeleton: false,
      }}
      properties={DateFormatProperties}
      controls={{
        value: {
          options: {
            '2025-08-01': 'August 1, 2025',
            '2026-03-15': 'March 15, 2026',
          },
        },
      }}
    >
      <DateFormat />
    </DemoPreview>
  )
}
