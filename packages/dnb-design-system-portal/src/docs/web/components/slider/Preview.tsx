import { useState } from 'react'
import { Slider } from '@dnb/eufemia/src'
import { SliderProperties } from '@dnb/eufemia/src/components/slider/SliderDocs'
import type { SliderValue } from '@dnb/eufemia/src/components/slider/types'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  const [value, setValue] = useState<SliderValue>(0)

  return (
    <ComponentPreview
      component="Slider"
      code={(element) => elementCode(element, { Slider })}
      initialValues={{
        label: 'Amount',
        vertical: false,
        hideButtons: false,
        step: '',
        stretch: false,
        alwaysShowTooltip: false,
        reverse: false,
        skeleton: false,
      }}
      properties={SliderProperties}
      controls={{
        step: {
          options: {
            '': 'Default',
            '1': '1',
            '5': '5',
            '10': '10',
            '25': '25',
          },
        },
      }}
    >
      {({ step, vertical, reverse, ...values }) => {
        const slider = (
          <Slider
            // Slider reads its orientation and direction when it mounts.
            key={`${vertical}-${reverse}`}
            {...values}
            vertical={vertical}
            reverse={reverse}
            min={0}
            max={100}
            step={step ? Number(step) : undefined}
            value={value === 0 ? undefined : value}
            onChange={({ value }) => setValue(value)}
          />
        )

        return vertical ? (
          <div style={{ display: 'inline-block', height: '12rem' }}>
            {slider}
          </div>
        ) : (
          slider
        )
      }}
    </ComponentPreview>
  )
}
