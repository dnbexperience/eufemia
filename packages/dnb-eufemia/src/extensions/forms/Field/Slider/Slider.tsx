import { useCallback, useContext, useEffect, useMemo, useRef } from 'react'
import type { MouseEvent } from 'react'
import type { FieldBlockProps, FieldBlockWidth } from '../../FieldBlock'
import FieldBlock from '../../FieldBlock'
import { useFieldProps } from '../../hooks'
import type { FieldProps, Path } from '../../types'
import {
  getFormattedNumber,
  getNumberFormatWithLocale,
} from '../../../../components/slider/SliderHelpers'
import type { SliderProps } from '../../../../components/Slider'
import Slider from '../../../../components/Slider'
import { pickSpacingProps } from '../../../../components/flex/utils'
import type { ContextState } from '../../DataContext/Context'
import DataContext from '../../DataContext/Context'
import useDataValue from '../../hooks/useDataValue'
import { isPath } from '../../utils/json-pointer'
import { useTranslation as useSharedTranslation } from '../../../../shared'
import SharedContext from '../../../../shared/Context'
import mergeProps from '../../../../shared/helpers/mergeProps'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type SliderVisibilityEvent = MouseEvent<HTMLButtonElement> & {
  value: string
}

export type SliderValue = number | Array<number>
export type FieldSliderProps = FieldProps<SliderValue> & {
  /**
   * Define an array with JSON Pointer paths for multiple thumb buttons.
   */
  paths?: Array<Path>
  /**
   * The steps the slider takes on changing the value. Can also be a JSON Pointer path to a value in the data context. Defaults to `1`.
   */
  step?: SliderProps['step'] | Path
  /**
   * The minimum value. Can be a negative number as well, or a JSON Pointer path to a value in the data context. Defaults to `0`.
   */
  min?: SliderProps['min'] | Path
  /**
   * The maximum value. Can also be a JSON Pointer path to a value in the data context. Defaults to `100`.
   */
  max?: SliderProps['max'] | Path
  vertical?: SliderProps['vertical']
  reverse?: SliderProps['reverse']
  hideButtons?: SliderProps['hideButtons']
  multiThumbBehavior?: SliderProps['multiThumbBehavior']
  thumbTitle?: SliderProps['thumbTitle']
  subtractTitle?: SliderProps['subtractTitle']
  addTitle?: SliderProps['addTitle']
  numberFormat?: SliderProps['numberFormat']
  tooltip?: SliderProps['tooltip']
  alwaysShowTooltip?: SliderProps['alwaysShowTooltip']
  extensions?: SliderProps['extensions']

  /**
   * `false` for no width (use browser default), `small`, `medium` or `large` for predefined standard widths, `stretch` to fill available width. Defaults to `stretch`.
   */
  width?: FieldBlockWidth
}

function SliderComponent(props: FieldSliderProps) {
  const dataContextRef = useRef<ContextState>(undefined)
  dataContextRef.current = useContext<ContextState>(DataContext)
  const {
    Slider: { addTitle: addTitleLabel, subtractTitle: subtractTitleLabel },
  } = useSharedTranslation()

  const subscriptionPaths = useMemo(() => {
    const paths = [props.step, props.min, props.max].filter(isPath)

    if (Array.isArray(props.paths)) {
      paths.push(...props.paths)
    }

    return paths
  }, [props.max, props.min, props.paths, props.step])
  const { getSourceValue } = useDataValue(subscriptionPaths)
  const getValues = useCallback(
    (source: SliderValue | Path | Array<Path>) => {
      if (Array.isArray(source)) {
        return source.map((s) => getSourceValue(s) || 0)
      }

      return getSourceValue(source) || 0
    },
    [getSourceValue]
  )
  const preparedProps = {
    ...props,
    step: getSourceValue(props.step),
    min: getSourceValue(props.min),
    max: getSourceValue(props.max),
    provideAdditionalArgs: (v: SliderValue) => ({ value: v }),
  }

  const {
    fieldBlockProps: sharedFieldBlockProps,
    id,
    path,
    itemPath,
    value,
    label,
    step = 1,
    min = 0,
    max = 100,
    width = 'stretch',
    hasError,
    disabled,
    vertical,
    reverse,
    hideButtons,
    multiThumbBehavior = 'swap',
    thumbTitle,
    subtractTitle = subtractTitleLabel,
    addTitle = addTitleLabel,
    numberFormat,
    tooltip,
    alwaysShowTooltip,
    extensions,
    htmlAttributes,
    handleChange,
    handleFocus,
    handleBlur,
    setDisplayValue,
  } = useFieldProps(preparedProps, {
    omitMultiplePathWarning: true,
  })

  // Ensure we use the useFieldProps value (with transformIn/toInput) for single-path usage,
  // while still supporting multiple paths via props.paths
  const sliderValue: SliderProps['value'] = Array.isArray(props.paths)
    ? getValues(props.paths)
    : (value as SliderValue)

  const locale = useContext(SharedContext)?.locale

  useEffect(() => {
    if ((path || itemPath) && numberFormat) {
      const { number } = getFormattedNumber(
        (sliderValue as number) ?? 0,
        getNumberFormatWithLocale(numberFormat, locale)
      )
      setDisplayValue(number)
    }
  }, [itemPath, locale, numberFormat, path, setDisplayValue, sliderValue])

  const handleLocalChange = useCallback(
    ({ value }: { value: number | number[] }) => {
      if (Array.isArray(props.paths) && Array.isArray(value)) {
        value.forEach((value, i) => {
          dataContextRef.current.updateDataValue(props.paths[i], value)
        })
      }

      // For single-path usage, delegate to useFieldProps so transformOut and validations apply
      if (!Array.isArray(props.paths)) {
        handleChange?.(value as number)
      }
    },
    [handleChange, props.paths]
  )

  const fieldBlockProps: FieldBlockProps = {
    ...sharedFieldBlockProps,
    id: id,
    forId: `${id}-slider-thumb-0`,
    className: props.className,
    width,
    ...pickSpacingProps(props),
  }

  const sliderProps: SliderProps = {
    ...mergeProps(
      {
        onChange: handleLocalChange,
        onDragStart: handleFocus,
        onDragEnd: handleBlur,

        // The label's "for" only reaches the first thumb
        'aria-labelledby':
          label && Array.isArray(sliderValue) ? `${id}-label` : undefined,
      },
      htmlAttributes
    ),
    id: `${id}-slider`,
    value: sliderValue,
    step,
    min,
    max,
    disabled,
    status: hasError ? 'error' : undefined,
    vertical,
    reverse,
    hideButtons,
    multiThumbBehavior,
    // The label names the thumbs through its "for" or aria-labelledby
    thumbTitle: label ? undefined : thumbTitle,
    subtractTitle,
    addTitle,
    numberFormat,
    tooltip,
    alwaysShowTooltip,
    extensions,
    stretch: true,
  }

  return (
    <FieldBlock {...fieldBlockProps}>
      <Slider {...sliderProps} />
    </FieldBlock>
  )
}

export default SliderComponent

withComponentMarkers(SliderComponent, { _supportsSpacingProps: true })
