/**
 * Types for ToggleButtonGroup
 *
 * Separate from `types.ts` so ToggleButton and ToggleButtonGroup each export
 * only their own types.
 */

import type { HTMLProps, ReactNode, SyntheticEvent } from 'react'
import type { FormElementProps } from '../../shared/helpers/filterValidProps'
import type { ButtonSize } from '../Button'
import type { FormStatusBaseProps } from '../FormStatus'
import type { SkeletonShow } from '../Skeleton'
import type { SpaceType, SpacingProps } from '../../shared/types'

export type ToggleButtonGroupVariant = 'default' | 'checkbox' | 'radio'

export type ToggleButtonGroupSuffix =
  | string
  | (() => ReactNode)
  | ReactNode

export type ToggleButtonGroupLayoutDirection = 'column' | 'row'

export type ToggleButtonGroupValue =
  | string
  | number
  | Record<string, unknown>
  | unknown[]

export type ToggleButtonGroupValues = string | ToggleButtonGroupValue[]

export type ToggleButtonGroupChildren =
  | string
  | (() => ReactNode)
  | ReactNode

export type ToggleButtonGroupChangeEvent = {
  value: ToggleButtonGroupValue
  values: ToggleButtonGroupValues
  event: SyntheticEvent
}

export type ToggleButtonGroupProps = Omit<
  HTMLProps<HTMLElement>,
  'label' | 'value' | 'children' | 'onChange' | 'size'
> &
  Omit<SpacingProps, 'top' | 'right' | 'bottom' | 'left'> &
  FormStatusBaseProps & {
    /**
     * Use either the `label` property or provide a custom one.
     */
    label?: string | ReactNode
    /**
     * To define the `label` layout direction on how the next element should be placed on. Can be either `vertical` or `horizontal`. Defaults to `vertical`.
     */
    labelDirection?: FormElementProps['labelDirection']
    /**
     * Use `true` to make the label only readable by screen readers.
     */
    labelSrOnly?: boolean
    /**
     * The `title` of group, describing it a bit further for accessibility reasons.
     */
    title?: string
    /**
     * Determine whether the ToggleButtonGroup is checked or not. The default will be `false`.
     */
    checked?: boolean
    /**
     * Use `checkbox` or `radio` to show a checkbox or radio button in front of the text of every button. With `radio`, the group gets the `radiogroup` role. Defaults to `default`.
     */
    variant?: ToggleButtonGroupVariant
    /**
     * Custom content shown in front of the text of every button, when `variant` is `default`.
     */
    leftComponent?: ReactNode
    /**
     * If set to `true`, all ToggleButton buttons in the group will be disabled. A ToggleButton can override it with its own `disabled` property.
     */
    disabled?: boolean
    /**
     * If set to `true`, an overlaying skeleton with animation will be shown on the label and all buttons. Set it to `false` to show them as normal, also when a surrounding `Provider` or `Skeleton` turns on the skeleton.
     */
    skeleton?: SkeletonShow
    /**
     * The `id` of the element that wraps the ToggleButton buttons. Also used to connect the label, status and suffix to the group. If not given, a random ID is created.
     */
    id?: string
    /**
     * Text describing the content of the ToggleButtonGroup more than the label. You can also send in a React component, so it gets wrapped inside the ToggleButtonGroup component.
     */
    suffix?: ToggleButtonGroupSuffix
    /**
     * Defines the pre-selected ToggleButton button. The value has to match the one provided in the ToggleButton button. Use a string value.
     */
    value?: ToggleButtonGroupValue
    /**
     * The size of the buttons. There is `default`, `small`, `medium` and `large`.
     */
    size?: ButtonSize
    /**
     * Define the layout direction of the ToggleButton buttons. Can be either `column` or `row`. Defaults to `row`.
     */
    layoutDirection?: ToggleButtonGroupLayoutDirection
    /**
     * Defines the pre-selected ToggleButton buttons in `multiselect` mode. The values have to match the one provided in the ToggleButton buttons. Use array, either as JS or JSON string.
     */
    values?: ToggleButtonGroupValues
    /**
     * Is not passed on to the ToggleButton buttons. Set `readOnly` on each ToggleButton to keep its checked state from changing.
     */
    readOnly?: boolean
    className?: string
    /**
     * The ToggleButton buttons of the group.
     */
    children?: ToggleButtonGroupChildren
    /**
     * Will be called once a ToggleButton button changes the state. Returns an object `{ value, values, event }`. <br /><br /> **NB**: `values` is only available if `multiselect` is used / true.
     */
    onChange?: (event: ToggleButtonGroupChangeEvent) => void
    // Additional properties that are used in tests
    top?: SpaceType
    right?: SpaceType
    bottom?: SpaceType
    left?: SpaceType
    /**
     * Defines if the ToggleButtons should act as a multi-selectable list of toggle buttons. Defaults to `false`.
     */
    multiselect?: boolean
    /**
     * The name of the group. It is not set as a `name` attribute on the buttons. Defaults to a random name.
     */
    name?: string
    /**
     * Will force both `direction` and `labelDirection` to be `vertical` if set to `true`.
     */
    vertical?: boolean
  }
