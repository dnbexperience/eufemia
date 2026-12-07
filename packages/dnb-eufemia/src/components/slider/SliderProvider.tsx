import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { RefObject } from 'react'
import { pickFormElementProps } from '../../shared/helpers/filterValidProps'
import {
  dispatchCustomElementEvent,
  getStatusState,
  extendPropsWithContext,
} from '../../shared/component-helper'
import useId from '../../shared/helpers/useId'

import Context from '../../shared/Context'
import {
  clamp,
  closestIndex,
  getFormattedNumber,
  getNumberFormatWithLocale,
  getUpdatedValues,
  roundValue,
} from './SliderHelpers'

import type {
  SliderValue,
  SliderOnChangeParams,
  SliderAllProps,
  SliderContextValue,
  SliderThumbState,
} from './types'

const sliderDefaultProps: Partial<SliderAllProps> = {
  statusState: 'error',
  min: 0,
  max: 100,
  multiThumbBehavior: 'swap',
}

type SliderDragState = {
  removeEvents?: () => void
  isTouch?: boolean
  isDisabled?: boolean
  hasPressedButton?: boolean
}

// Keeps the drag storage out of the exported SliderContextValue type
type SliderInternalContextValue = SliderContextValue & {
  dragRef: RefObject<SliderDragState>
}

export const SliderContext =
  createContext<SliderInternalContextValue>(null)

export function SliderProvider(localProps: SliderAllProps) {
  const context = useContext(Context)
  const allProps = extendPropsWithContext(
    localProps,
    sliderDefaultProps,
    { skeleton: context?.skeleton },
    pickFormElementProps(context?.formElement),
    context?.getTranslation(localProps).Slider,
    context?.Slider
  )

  const _id = useId(allProps.id)
  if (!allProps.id) {
    allProps.id = _id
  }

  const {
    step,
    label,
    labelDirection,
    labelSrOnly,
    status,
    statusState,
    statusProps,
    statusNoAnimation,
    globalStatus,
    stretch,
    suffix,
    thumbTitle: title,
    subtractTitle,
    addTitle,
    hideButtons,
    multiThumbBehavior,
    numberFormat: _numberFormat,
    tooltip,
    alwaysShowTooltip,
    skeleton,
    max,
    min,
    extensions,
    disabled,
    className,
    id,
    onChange,
    onDragStart,
    onDragEnd,
    vertical: _vertical,
    reverse: _reverse,
    value: _value = min,
    children: _children,

    ...attributes // Find a DOM element to forwards props too when multi buttons are supported
  } = allProps

  const numberFormat = getNumberFormatWithLocale(
    _numberFormat,
    context?.locale
  )
  allProps.numberFormat = numberFormat

  const [value, setValue] = useState<SliderValue>(_value)
  const [externValue, updateExternValue] = useState<SliderValue>(_value)
  const realtimeValue = useRef<SliderValue>(_value)
  const [thumbState, setThumbState] = useState<SliderThumbState>('initial')
  const thumbIndex = useRef<number>(-1)
  const [shouldAnimate, updateAnimateState] = useState<boolean>(false)
  const [isVertical] = useState(_vertical)
  const [isReverse] = useState(isVertical ? !_reverse : _reverse)
  const isMulti = Array.isArray(value)
  const setThumbIndex = (index: number) => {
    if (!isNaN(index)) {
      thumbIndex.current = index
    }
  }

  const getAndUpdateCurrentIndex = (currentValue: number) => {
    let currentIndex: number

    if (thumbIndex.current > -1) {
      currentIndex = thumbIndex.current
    } else {
      currentIndex = closestIndex(currentValue, value as Array<number>)
      setThumbIndex(currentIndex)
    }

    return currentIndex
  }

  const updateValue = (value: SliderValue) => {
    setValue(value)
    realtimeValue.current = value
  }

  const emitChange = (
    event: MouseEvent | TouchEvent,
    rawValue: number,
    upperLimit = max,
    mode?: 'exact'
  ) => {
    if (disabled || skeleton) {
      return
    }

    let numberValue =
      mode === 'exact'
        ? clamp(rawValue, min, upperLimit)
        : roundValue(rawValue, { step, min, max: upperLimit })
    let multiValues: SliderValue = numberValue

    if (numberValue >= min) {
      if (isMulti) {
        const currentIndex =
          mode === 'exact'
            ? closestIndex(numberValue, realtimeValue.current as number[])
            : getAndUpdateCurrentIndex(numberValue)
        const lower = realtimeValue.current[currentIndex - 1]
        const upper = realtimeValue.current[currentIndex + 1]

        if (multiThumbBehavior === 'omit') {
          if (numberValue < lower) {
            numberValue = lower
          }
          if (numberValue > upper) {
            numberValue = upper
          }
        }

        multiValues = getUpdatedValues(
          multiThumbBehavior === 'push'
            ? (realtimeValue.current as Array<number>)
            : value,
          currentIndex,
          numberValue
        )

        if (multiThumbBehavior === 'push') {
          if (typeof lower !== 'undefined' && numberValue < lower) {
            multiValues[currentIndex - 1] = numberValue
          }
          if (typeof upper !== 'undefined' && numberValue >= upper) {
            multiValues[currentIndex + 1] = numberValue
          }
        }

        if (numberValue === realtimeValue.current[currentIndex]) {
          return // stop here
        }
      } else if (numberValue === realtimeValue.current) {
        return // stop here
      }

      if (typeof onChange === 'function') {
        const obj: SliderOnChangeParams = {
          value: multiValues,
          rawValue,
          event,
          number: null,
        }

        if (numberFormat) {
          obj.number = getFormattedNumber(numberValue, numberFormat).number
        }

        dispatchCustomElementEvent(allProps, 'onChange', obj)
      }

      updateValue(multiValues)
    }
  }

  useEffect(() => {
    if (isMulti) {
      const hasChanged = (_value as Array<number>).some((val, i) => {
        return val !== externValue[i]
      })

      if (hasChanged) {
        updateValue(_value)
        updateExternValue(_value)
      } else {
        const isMovedOutOfRange = (val: number, i: number) =>
          (val > max || val < min) && val !== (_value as Array<number>)[i]

        // Thumbs moved away from the given value should stay within a new min or max.
        if ((value as Array<number>).some(isMovedOutOfRange)) {
          updateValue(
            (value as Array<number>).map((val, i) =>
              isMovedOutOfRange(val, i)
                ? Math.min(max, Math.max(min, val))
                : val
            )
          )
        }
      }
    } else if (
      _value !== externValue ||
      (typeof value === 'number' &&
        (value > max || value < min) &&
        (allProps.value === undefined || value !== _value))
    ) {
      // A new min or max should not discard a selection the app does not own that still fits.
      const nextValue =
        (allProps.value === undefined || _value === externValue) &&
        typeof value === 'number' &&
        value !== externValue
          ? roundValue(Math.min(max, Math.max(min, value)), {
              step,
              min,
              max,
            })
          : _value
      updateValue(nextValue)
      updateExternValue(_value)
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [_value, isMulti, min, max])

  const trackRef = useRef<HTMLElement>(undefined)
  const dragRef = useRef<SliderDragState>({})

  const animationTimeout = useRef<NodeJS.Timeout>(undefined)
  const setShouldAnimate = (state: boolean) => {
    updateAnimateState(state)
    clearTimeout(animationTimeout.current)
    if (state) {
      animationTimeout.current = setTimeout(
        () => updateAnimateState(false),
        250
      )
    }
  }

  const showStatus = getStatusState(status)
  const showButtons = !isMulti && !hideButtons
  const values = (isMulti ? value : [value]) as Array<number>

  return (
    <SliderContext
      value={{
        isMulti,
        isReverse,
        isVertical,
        shouldAnimate,
        value,
        values,
        setValue,
        attributes,
        showStatus,
        showButtons,
        thumbState,
        setThumbState,
        thumbIndex,
        setThumbIndex,
        emitChange,
        allProps,
        trackRef,
        dragRef,
        setShouldAnimate,
        animationTimeout,
      }}
    >
      {localProps.children}
    </SliderContext>
  )
}
