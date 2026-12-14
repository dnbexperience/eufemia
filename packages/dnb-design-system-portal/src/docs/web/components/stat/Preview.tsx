import { Stat } from '@dnb/eufemia/src'
import { NumberProperties } from '@dnb/eufemia/src/components/stat/NumberDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Stat.Number"
      components={{
        'Stat.Root': Stat.Root,
        'Stat.Label': Stat.Label,
        'Stat.Content': Stat.Content,
        'Stat.Number': Stat.Number,
      }}
      initialValues={{
        value: 1234.5,
        fontSize: 'large',
        decimals: 0,
        signDisplay: 'auto',
        colorizeBySign: false,
        compact: false,
        skeleton: false,
      }}
      properties={NumberProperties}
      controls={{ decimals: { options: { 0: '0', 1: '1', 2: '2' } } }}
    >
      <Stat.Root>
        <Stat.Label>Points earned</Stat.Label>
        <Stat.Content>
          <Stat.Number />
        </Stat.Content>
      </Stat.Root>
    </DemoPreview>
  )
}
