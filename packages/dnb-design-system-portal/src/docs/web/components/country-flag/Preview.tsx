import { CountryFlag } from '@dnb/eufemia/src'
import { CountryFlagProperties } from '@dnb/eufemia/src/components/country-flag/CountryFlagDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="CountryFlag"
      components={{ CountryFlag }}
      initialValues={{ iso: 'NO', size: 'default', shape: 'rectangle' }}
      properties={CountryFlagProperties}
      controls={{
        iso: {
          options: {
            NO: 'Norway',
            SE: 'Sweden',
            DK: 'Denmark',
            GB: 'United Kingdom',
            US: 'United States',
          },
        },
      }}
    >
      <CountryFlag />
    </DemoPreview>
  )
}
