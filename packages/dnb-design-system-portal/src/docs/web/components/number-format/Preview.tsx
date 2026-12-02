import { NumberFormat } from '@dnb/eufemia/src'
import { NumberFormatNumberProperties } from '@dnb/eufemia/src/components/number-format/NumberFormatDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="NumberFormat.Number"
      components={{ 'NumberFormat.Number': NumberFormat.Number }}
      initialValues={{
        value: 12345.67,
        decimals: 2,
        compact: false,
        suffix: '',
        monospace: false,
        skeleton: false,
      }}
      properties={NumberFormatNumberProperties}
      controls={{
        decimals: {
          options: { '0': 'None', '1': 'One', '2': 'Two', '3': 'Three' },
        },
      }}
    >
      <NumberFormat.Number />
    </DemoPreview>
  )
}
