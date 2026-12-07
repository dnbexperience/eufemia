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
    if (
      event.target instanceof Element &&
      event.target.closest('.dnb-slider__marker')
    ) {
      return
    }

    onThumbMouseDownHandler(event)

    const nativeEvent = 'nativeEvent' in event ? event.nativeEvent : event
    const percent = calculatePercent(
      trackRef.current,
      nativeEvent as MouseEvent | TouchEvent,
      isVertical
    )

    emitChange(
      nativeEvent as MouseEvent | TouchEvent,
      percentToValue(percent, min, max, isReverse)
    )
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

  const rangeStep = allProps.step > 0 ? allProps.step : 1
  const getLastFullStep = () => snapToStep(max, min, rangeStep, Math.floor)

  const onHelperKeyDownHandler = (
    event: KeyboardEvent<HTMLInputElement>
  ) => {
    const { step, valueAsNumber } = event.currentTarget
    const { key } = event
    const decreases = key === 'ArrowLeft' || key === 'ArrowDown'
    const increases = key === 'ArrowRight' || key === 'ArrowUp'

    // After selecting an off-step value, the next arrow press goes to the step grid.
    if (step === 'any' && (decreases || increases)) {
      const round = decreases ? Math.floor : Math.ceil
      event.preventDefault()
      handleHelperValue(
        event,
        Math.min(max, snapToStep(valueAsNumber, min, rangeStep, round))
      )
      return
    }

    // The browser stops at the last full step, below an off-step maximum.
    const lastFullStep = getLastFullStep()
    if (
      allProps.step > 0 &&
      step !== 'any' &&
      lastFullStep < max &&
      (key === 'End' ||
        (valueAsNumber >= lastFullStep && (increases || key === 'PageUp')))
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

    // Keep the first move from an off-step value on the native grid.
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
