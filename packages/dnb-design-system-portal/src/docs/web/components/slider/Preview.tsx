import { Slider } from '@dnb/eufemia/src'
import { SliderProperties } from '@dnb/eufemia/src/components/slider/SliderDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Slider"
      components={{ Slider }}
      initialValues={{
        label: 'Amount',
        vertical: false,
        hideButtons: false,
        step: 5,
        stretch: false,
        alwaysShowTooltip: false,
        reverse: false,
        skeleton: false,
      }}
      properties={SliderProperties}
      controls={{
        step: { options: { '1': '1', '5': '5', '10': '10', '25': '25' } },
      }}
    >
      <Slider min={0} max={100} />
    </DemoPreview>
  )
}
