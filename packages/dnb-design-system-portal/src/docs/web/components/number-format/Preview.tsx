import { NumberFormat } from '@dnb/eufemia/src'
import { NumberFormatNumberProperties } from '@dnb/eufemia/src/components/number-format/NumberFormatDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <ComponentPreview
      component="NumberFormat.Number"
      sourceImports={["import { NumberFormat } from '@dnb/eufemia'"]}
      code={(element) =>
        elementCode(element, {
          'NumberFormat.Number': NumberFormat.Number,
        })
      }
      initialValues={{
        value: 12345.67,
        decimals: '',
        compact: false,
        suffix: '',
        monospace: false,
        skeleton: false,
      }}
      properties={NumberFormatNumberProperties}
      controls={{
        decimals: {
          options: {
            '': 'Automatic',
            '0': 'None',
            '1': 'One',
            '2': 'Two',
            '3': 'Three',
          },
        },
      }}
    >
      {({ decimals, ...values }) => (
        <NumberFormat.Number
          {...values}
          decimals={decimals ? Number(decimals) : undefined}
        />
      )}
    </ComponentPreview>
  )
}
