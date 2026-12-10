import { DatePicker } from '@dnb/eufemia/src'
import { DatePickerProperties } from '@dnb/eufemia/src/components/date-picker/DatePickerDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="DatePicker"
      components={{ DatePicker }}
      initialValues={{
        label: 'Choose a date',
        date: '',
        onlyMonth: false,
        inline: false,
        stretch: false,
        showResetButton: false,
        showSubmitButton: false,
      }}
      properties={DatePickerProperties}
      omitEmpty={['date']}
      controls={{
        date: {
          options: {
            '': 'No date selected',
            '2026-04-15': 'April 15, 2026',
            '2026-06-05': 'June 5, 2026',
          },
        },
      }}
    >
      <DatePicker />
    </DemoPreview>
  )
}
