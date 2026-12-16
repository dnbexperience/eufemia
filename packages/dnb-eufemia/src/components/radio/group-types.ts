/**
 * Types for RadioGroup
 *
 * Separate from `types.ts` so Radio and RadioGroup each export only their own
 * types.
 */

import type { CSSProperties, ReactNode, SyntheticEvent } from 'react'
import type { SkeletonShow } from '../Skeleton'
import type {
  FormStatusBaseProps,
  FormStatusState,
  FormStatusText,
} from '../FormStatus'
import type { FormElementProps } from '../../shared/helpers/filterValidProps'
import type { SpacingProps } from '../../shared/types'

export type RadioGroupLabelPosition = 'left' | 'right'

export type RadioGroupSize = 'default' | 'medium' | 'large'

export type RadioGroupSuffix = string | ReactNode

export type RadioGroupLayoutDirection = 'column' | 'row'

export type RadioGroupAttributes = string | Record<string, unknown>

export type RadioGroupChildren = string | ReactNode

export type RadioGroupChangeEvent = {
  value: string
  event: SyntheticEvent
}

export type RadioGroupProps = {
  /**
   * Use either the `label` property or provide a custom one.
   */
  label?: ReactNode
  /**
   * To define the `label` layout direction on how the next element should be placed on. Can be either `vertical` or `horizontal`. Defaults to `vertical`.
   */
  labelDirection?: FormElementProps['labelDirection']
  /**
   * Use `true` to make the label only readable by screen readers.
   */
  labelSrOnly?: boolean
  /**
   * Defines the position of the `label` of each Radio button in the group. Use either `left` or `right`. Defaults to `right`.
   */
  labelPosition?: RadioGroupLabelPosition
  /**
   * The `title` attribute of the element that wraps the Radio buttons.
   */
  title?: string
  /**
   * If set to `true`, all Radio buttons in the group are disabled. A Radio button with `disabled={false}` stays enabled.
   */
  disabled?: boolean
  /**
   * If set to `true`, the selected Radio button cannot be changed, and the group tells assistive technology that it is read-only. Defaults to `false`.
   */
  readOnly?: boolean
  /**
   * If set to `true`, an overlaying skeleton with animation will be shown on the label and all radio buttons. Set it to `false` to show them as normal, also when a surrounding `Provider` or `Skeleton` turns on the skeleton.
   */
  skeleton?: SkeletonShow
  /**
   * The `id` of the element that wraps the Radio buttons. Defaults to a random id.
   */
  id?: string
  /**
   * Custom grouping name. Defaults to a random name.
   */
  name?: string
  /**
   * The size of the Radio button. For now there are `medium` (default) and `large`.
   */
  size?: RadioGroupSize
  /**
   * Uses the `form-status` component to show failure messages.
   */
  status?: FormStatusText
  /**
   * Defines the state of the status. Can be `error`, `warning`, `information`, `success` or `marketing`. Defaults to `error`.
   */
  statusState?: FormStatusState
  /**
   * Use an object to define additional FormStatus properties.
   */
  statusProps?: FormStatusBaseProps
  /**
   * Set to `false` to animate the status message when it is shown or hidden. Otherwise, the status is not animated.
   */
  statusNoAnimation?: boolean
  /**
   * The [configuration](/web/components/global-status/properties/#configuration-object) used for the target [GlobalStatus](/web/components/global-status).
   */
  globalStatus?: FormStatusBaseProps['globalStatus']
  /**
   * Text describing the content of the Radio.Group more than the label. You can also send in a React component, so it gets wrapped inside the Radio.Group component.
   */
  suffix?: RadioGroupSuffix
  /**
   * Will force both `direction` and `labelDirection` to be `vertical` if set to `true`.
   */
  vertical?: boolean
  /**
   * Define the layout direction of the Radio buttons. Can be either `column` or `row`. Defaults to `row`.
   */
  layoutDirection?: RadioGroupLayoutDirection
  /**
   * Defines the pre-selected Radio button. The value has to match the one provided in the Radio button. Use a string value.
   */
  value?: string
  /**
   * An object with HTML attributes to set on the element that wraps the Radio buttons.
   */
  attributes?: RadioGroupAttributes
  style?: CSSProperties
  className?: string
  /**
   * The Radio buttons of the group.
   */
  children?: RadioGroupChildren
  /**
   * Will be called once a Radio button changes the state. Returns an object `{ value, event }`.
   */
  onChange?: (event: RadioGroupChangeEvent) => void
} & SpacingProps
