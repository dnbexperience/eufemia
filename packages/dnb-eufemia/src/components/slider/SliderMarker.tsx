import { useMemo } from 'react'
import type { ReactNode } from 'react'
import useId from '../../shared/helpers/useId'
import idSelector from '../../shared/helpers/idSelector'
import { useSliderProps } from './hooks/useSliderProps'
import { clamp, getFormattedNumber } from './SliderHelpers'
import Tooltip from '../tooltip/Tooltip'

type SliderMarkerProps = {
  value: number
  text: ReactNode
}

export default function SliderMarker({ value, text }: SliderMarkerProps) {
  const { isReverse, isVertical, allProps } = useSliderProps()
  const { min, max, numberFormat, skeleton } = allProps
  const markerId = useId()

  const params = useMemo(() => {
    const { number, aria } = getFormattedNumber(value, numberFormat || {})

    let percent = clamp(((value - min) * 100) / (max - min))
    if (isReverse) {
      percent = 100 - percent
    }

    return {
      id: markerId,
      tabIndex: skeleton ? -1 : 0,
      'data-value': value,
      style: {
        [`${isVertical ? 'top' : 'left'}`]: `${percent}%`,
      },
      children: (
        <>
          <span className="dnb-sr-only">{aria}</span>
          {!skeleton && (
            <Tooltip targetSelector={idSelector(markerId)}>
              {text || number}
            </Tooltip>
          )}
        </>
      ),
    }
  }, [
    isReverse,
    isVertical,
    markerId,
    max,
    min,
    numberFormat,
    skeleton,
    text,
    value,
  ])

  if (!value) {
    return null
  }

  return <mark className="dnb-slider__marker" {...params} />
}
