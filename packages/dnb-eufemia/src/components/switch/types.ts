/**
 * Types for Switch
 *
 */

import type {
  HTMLProps,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  RefObject,
} from 'react'
import type { FormStatusBaseProps } from '../form-status/FormStatus'
import type { SkeletonShow } from '../Skeleton'
import type { SpacingProps } from '../../shared/types'

export type SwitchLabelPosition = 'left' | 'right'

export type SwitchSize = 'default' | 'medium' | 'large'

export type SwitchAttributes = string | Record<string, unknown>

export type SwitchOnChangeParams = {
  /**
   * Determine whether the switch is checked or not. The default will be `false`.
   */
  checked: boolean
  event: MouseEvent | TouchEvent | KeyboardEvent
}

export type SwitchOnClickParams = MouseEvent<HTMLInputElement> & {
  /**
   * Determine whether the switch is checked or not. The default will be `false`.
   */
  checked: boolean
  event: MouseEvent<HTMLInputElement>
}

export type SwitchOnChange = (args: SwitchOnChangeParams) => void

export type SwitchProps = {
  /**
   * Use either the `label` property or provide a custom one.
   */
  label?: ReactNode
  /**
   * Defines the position of the `label`. Use either `left` or `right`. Defaults to `right`.
   */
  labelPosition?: SwitchLabelPosition
  /**
   * Use `true` to make the label only readable by screen readers.
   */
  labelSrOnly?: boolean
  /**
   * The `title` of the input - describing it a bit further for accessibility reasons.
   */
  title?: string
  /**
   * Determine whether the switch is checked or not. The default will be `false`.
   */
  checked?: boolean
  /**
   * If set to `true`, the switch and its label are disabled.
   */
  disabled?: boolean
  /**
   * The `id` of the `input` element, which is also used as its `name`. Defaults to a generated `id`.
   */
  id?: string
  /**
   * The size of the switch. For now there are `medium` (default) and `large`.
   */
  size?: SwitchSize
  /**
   * Text describing the content of the Switch more than the label. You can also send in a React component, so it gets wrapped inside the Switch component.
   */
  suffix?: ReactNode
  /**
   * The `value` of the `input` element when the switch is checked. When unchecked, the value is an empty string.
   */
  value?: string
  /**
   * An object with additional HTML attributes that are set on the `input` element.
   */
  attributes?: SwitchAttributes
  /**
   * If set to `true`, the user cannot change the switch, and `aria-readonly` is set on the `input` element.
   */
  readOnly?: boolean
  /**
   * If set to `true`, an overlaying skeleton with animation will be shown.
   */
  skeleton?: SkeletonShow
  className?: string
  /**
   * @internal
   */
  children?: ReactNode
  /**
   * Will be called on state changes made by the user.
   */
  onChange?: SwitchOnChange
  /**
   * Will be called on click, and when the user presses Space or Enter. Call `preventDefault()` to keep the switch from changing.
   */
  onClick?: (args: SwitchOnClickParams) => void
  /**
   * Will be called on state changes made by the user, but with a delay. This way the user sees the animation before e.g. an error will be removed. Returns a boolean { checked, event }.
   */
  onChangeEnd?: SwitchOnChange
  /**
   * By providing a `React.Ref` we can get the internally used input element (DOM), e.g. `ref={myRef}` by using `React.useRef(null)`.
   */
  ref?: RefObject<HTMLInputElement> | ((elem: HTMLInputElement) => void)
} & FormStatusBaseProps &
  Omit<
    HTMLProps<HTMLElement>,
    'ref' | 'size' | 'onChange' | 'onClick' | 'label'
  > &
  SpacingProps
