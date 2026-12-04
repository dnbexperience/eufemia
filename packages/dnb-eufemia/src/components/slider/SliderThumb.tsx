import BorderGlow from '../../shared/internal/BorderGlow'
import { useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  combineDescribedBy,
  combineLabelledBy,
  validateDOMAttributes,
} from '../../shared/component-helper'
import Button from '../button/Button'
import Tooltip from '../tooltip/Tooltip'
import { useSliderEvents } from './hooks/useSliderEvents'
import { useSliderProps } from './hooks/useSliderProps'
import { clamp, getFormattedNumber, snapToStep } from './SliderHelpers'

export function SliderThumb() {
  const { values } = useSliderProps()

  return (
    <>
      {values.map((value, i) => {
        return <Thumb key={i} value={value} currentIndex={i} />
      })}
    </>
  )
}

type ThumbProps = {
  value: number
  currentIndex: number
}

function Thumb({ value, currentIndex }: ThumbProps) {
  const {
    thumbIndex,
    isVertical,
    isReverse,
    showStatus,
    attributes,
    allProps,
    shouldAnimate,
  } = useSliderProps()

  const {
    id,
    label,
    min,
    max,
    step,
    skeleton,
    disabled,
    suffix,
    numberFormat,
    tooltip,
    alwaysShowTooltip,
    thumbTitle,
  } = allProps

  const index = thumbIndex.current
  let percent = clamp(((value - min) * 100) / (max - min))

  if (isReverse) {
    percent = 100 - percent
  }

  const style = {
    zIndex: index === currentIndex ? 4 : 3,
    [`${isVertical ? 'top' : 'left'}`]: `${percent}%`,
  } as CSSProperties

  const {
    onThumbMouseDownHandler,
    onThumbMouseUpHandler,
    onHelperChangeHandler,
    onHelperKeyDownHandler,
    onHelperFocusHandler,
  } = useSliderEvents()

  const { number, aria } = getFormattedNumber(value, numberFormat)

  const helperParams: Record<string, unknown> = {}
  const thumbParams: Record<string, unknown> = {}

  // The range input has focus but no pointer events (see dnb-slider.scss)
  for (const [key, val] of Object.entries(attributes)) {
    if (
      /^on(Key|Focus|Blur)/.test(key) ||
      (key.startsWith('aria-') && key !== 'aria-hidden')
    ) {
      helperParams[key] = val
    } else {
      thumbParams[key] = val
    }
  }

  if (label) {
    helperParams['aria-labelledby'] = combineLabelledBy(
      helperParams,
      id + '-label'
    )
  } else if (
    thumbTitle &&
    !helperParams['aria-label'] &&
    !helperParams['aria-labelledby']
  ) {
    helperParams['aria-label'] = thumbTitle
  }

  if (showStatus || suffix) {
    helperParams['aria-describedby'] = combineDescribedBy(
      helperParams,
      showStatus ? id + '-status' : null,
      suffix ? id + '-suffix' : null
    )
  }

  const elemRef = useRef<HTMLElement>(undefined)
  const [forceActive, setForceActive] = useState(false)
  validateDOMAttributes(allProps, thumbParams) // because we send along rest attributes

  const { onFocus, onBlur, onKeyDown, ...restHelperParams } =
    helperParams as Record<string, (event: unknown) => void>

  return (
    <span
      className="dnb-slider__thumb dnb-indicator-border-glow__target dnb-indicator-border-glow__target--circle dnb-indicator-border-glow__target--slider"
      style={style}
    >
      <BorderGlow />
      <input
        {...restHelperParams}
        id={`${id}-thumb-${currentIndex}`}
        type="range"
        className="dnb-slider__button-helper"
        min={min}
        max={max}
        // A range would round an off-step endpoint back to its last full step.
        step={
          value === max && step > 0 && snapToStep(max, min, step) !== max
            ? 'any'
            : step
        }
        value={value}
        disabled={disabled || skeleton}
        onChange={onHelperChangeHandler}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          onHelperKeyDownHandler(event)
        }}
        onFocus={(event) => {
          onHelperFocusHandler(event)
          setForceActive(true)
          onFocus?.(event)
        }}
        onBlur={(event) => {
          setForceActive(false)
          onBlur?.(event)
        }}
        onMouseDown={onThumbMouseDownHandler}
        onMouseUp={onThumbMouseUpHandler}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={aria ? aria : undefined}
        aria-orientation={isVertical ? 'vertical' : 'horizontal'}
        data-index={currentIndex}
      />

      <Button
        id={`${id}-button-${currentIndex}`}
        element="span"
        type="" // avoid getting type="button"
        variant="secondary"
        disabled={disabled}
        skeleton={skeleton}
        ref={elemRef}
        {...thumbParams}
      />

      {tooltip && !skeleton && (
        <Tooltip
          key={`group-${currentIndex}`}
          targetElement={elemRef}
          open={alwaysShowTooltip || forceActive || undefined}
          targetRefreshKey={value}
          showDelay={1}
          hideDelay={300}
          omitDescribedBy
          // The range input already gives screen readers the value
          aria-hidden
        >
          {number || value}
          {
            shouldAnimate /* Use "shouldAnimate" only in order to update the position after the thumb animation */
          }
        </Tooltip>
      )}
    </span>
  )
}
