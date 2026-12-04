import { useContext } from 'react'
import type {
  FormEvent,
  KeyboardEvent,
  SyntheticEvent,
  MouseEvent as ReactMouseEvent,
  TouchEvent as ReactTouchEvent,
} from 'react'
import {
  dispatchCustomElementEvent,
  warn,
} from '../../../shared/component-helper'
import {
  calculatePercent,
  percentToValue,
  snapToStep,
} from '../SliderHelpers'
import { SliderContext } from '../SliderProvider'

export function useSliderEvents() {
  const {
    isReverse,
    isMulti,
    emitChange,
    trackRef,
    isVertical,
    setShouldAnimate,
    setThumbState,
    setThumbIndex,
    allProps,
  } = useContext(SliderContext)
  const { min, max, onDragStart, onDragEnd } = allProps

  const onTrackMouseDownHandler = (
    event: MouseEvent | TouchEvent | ReactMouseEvent | ReactTouchEvent
  ) => {
    onThumbMouseDownHandler(event)

    const nativeEvent = 'nativeEvent' in event ? event.nativeEvent : event

    // A press on a marker selects the exact value the marker represents
    const marker = (event.target as HTMLElement)?.closest?.(
      '.dnb-slider__marker'
    ) as HTMLElement
    const markerValue = parseFloat(marker?.dataset.value)

    const value = isNaN(markerValue)
      ? percentToValue(
          calculatePercent(
            trackRef.current,
            nativeEvent as MouseEvent | TouchEvent,
            isVertical
          ),
          min,
          max,
          isReverse
        )
      : markerValue

    emitChange(nativeEvent as MouseEvent | TouchEvent, value)
    setShouldAnimate(true)
  }

  const onThumbMouseDownHandler = (
    event: MouseEvent | TouchEvent | SyntheticEvent
  ) => {
    const target = event.target as HTMLButtonElement

    setThumbIndex(parseFloat(target.dataset.index))
    setThumbState('activated')

    if (typeof onDragStart === 'function') {
      dispatchCustomElementEvent(allProps, 'onDragStart', {
        event,
      })
    }

    if (typeof document !== 'undefined') {
      try {
        document.body.addEventListener('touchmove', onBodyMouseMoveHandler)
        document.body.addEventListener('touchend', onBodyMouseUpHandler)
        document.body.addEventListener('mousemove', onBodyMouseMoveHandler)
        document.body.addEventListener('mouseup', onBodyMouseUpHandler)
      } catch (e) {
        warn('Slider: Failed to add drag event listeners:', e)
      }
    }
  }

  const onThumbMouseUpHandler = () => {
    setThumbState('released')
  }

  const removeEvents = () => {
    if (typeof document !== 'undefined') {
      try {
        document.body.removeEventListener(
          'touchmove',
          onBodyMouseMoveHandler
        )
        document.body.removeEventListener('touchend', onBodyMouseUpHandler)
        document.body.removeEventListener(
          'mousemove',
          onBodyMouseMoveHandler
        )
        document.body.removeEventListener('mouseup', onBodyMouseUpHandler)
      } catch (e) {
        warn('Slider: Failed to remove drag event listeners:', e)
      }
    }
  }

  const onBodyMouseUpHandler = (event: MouseEvent | TouchEvent) => {
    removeEvents()

    setThumbIndex(-1)
    setThumbState('normal')

    if (typeof onDragEnd === 'function') {
      dispatchCustomElementEvent(allProps, 'onDragEnd', {
        event,
      })
    }
  }

  const onBodyMouseMoveHandler = (event: MouseEvent | TouchEvent) => {
    event.preventDefault() // ensures correct cursor in Safari (desktop)

    const elem = trackRef.current

    if (elem) {
      const percent = calculatePercent(elem, event, isVertical)
      emitChange(event, percentToValue(percent, min, max, isReverse))
    }

    setShouldAnimate(false)
  }

  const getLastFullStep = () =>
    snapToStep(max, min, allProps.step, Math.floor)

  const onHelperKeyDownHandler = (
    event: KeyboardEvent<HTMLInputElement>
  ) => {
    const { step, valueAsNumber } = event.currentTarget

    // The browser's increment for step="any" can be larger than one step.
    if (
      step === 'any' &&
      (event.key === 'ArrowLeft' || event.key === 'ArrowDown')
    ) {
      event.preventDefault()
      handleHelperValue(event, getLastFullStep())
      return // stop here
    }

    // The browser stops at the last full step, below an off-step maximum.
    const lastFullStep = getLastFullStep()
    if (
      step !== 'any' &&
      lastFullStep < max &&
      (event.key === 'End' ||
        (valueAsNumber >= lastFullStep &&
          (event.key === 'ArrowRight' ||
            event.key === 'ArrowUp' ||
            event.key === 'PageUp')))
    ) {
      event.preventDefault()
      handleHelperValue(event, max)
    }
  }

  const onHelperChangeHandler = (event: FormEvent<HTMLInputElement>) => {
    handleHelperValue(event, parseFloat(event.currentTarget.value))
  }

  const handleHelperValue = (
    event: SyntheticEvent<HTMLInputElement>,
    currentValue: number
  ) => {
    const emitEvent = event as unknown
    const currentIndex = parseFloat(event.currentTarget.dataset.index)

    // From an off-step maximum, return to the native grid on the first decrease.
    const upperLimit =
      event.currentTarget.step === 'any' && currentValue < max
        ? getLastFullStep()
        : max
    emitChange(emitEvent as MouseEvent, currentValue, upperLimit)

    if (isMulti) {
      const thumbs: NodeListOf<HTMLInputElement> =
        trackRef.current.querySelectorAll(
          'input.dnb-slider__button-helper'
        )

      Array.from(thumbs).some((element, indexA) => {
        if (indexA !== currentIndex) {
          const value = parseFloat(element.value)
          if (
            (indexA > currentIndex && currentValue >= value) ||
            (indexA < currentIndex && currentValue <= value)
          ) {
            element.focus()
            return true
          }
        }

        return false
      })
    }
  }

  const onHelperFocusHandler = (event: FormEvent<HTMLInputElement>) => {
    const target = event.target as HTMLInputElement
    setThumbIndex(parseFloat(target.dataset.index))
  }

  return {
    onThumbMouseDownHandler,
    onThumbMouseUpHandler,
    onTrackMouseDownHandler,
    onHelperChangeHandler,
    onHelperKeyDownHandler,
    onHelperFocusHandler,
    removeEvents,
  }
}
