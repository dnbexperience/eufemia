import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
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
  const { isReverse, isVertical, values, trackRef, allProps } =
    useSliderProps()
  const { min, max, numberFormat, skeleton } = allProps
  const markerId = useId()
  const [trackLength, setTrackLength] = useState<number>()

  useEffect(() => {
    if (!trackRef.current || typeof ResizeObserver === 'undefined') {
      return undefined
    }

    const observer = new ResizeObserver(([{ contentRect }]) => {
      setTrackLength(isVertical ? contentRect.height : contentRect.width)
    })
    observer.observe(trackRef.current)
    return () => observer.disconnect()
  }, [isVertical, trackRef])

  const params = useMemo(() => {
    const { number, aria } = getFormattedNumber(value, numberFormat || {})

    return {
      id: markerId,
      tabIndex: skeleton ? -1 : 0,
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
  }, [markerId, numberFormat, skeleton, text, value])

  if (!value) {
    return null
  }

  const getPercent = (value: number) =>
    clamp(((value - min) * 100) / (max - min))
  const percent = getPercent(value)
  const distance = Math.min(
    ...values.map((thumbValue) =>
      Math.abs(getPercent(thumbValue) - percent)
    )
  )
  const offset = distance === 0 ? 0 : (distance / 100) * trackLength
  const style = {
    [isVertical ? 'top' : 'left']:
      `${isReverse ? 100 - percent : percent}%`,
    '--slider-marker-offset': Number.isFinite(offset)
      ? `${offset}px`
      : undefined,
  } as CSSProperties

  return <mark className="dnb-slider__marker" {...params} style={style} />
}
