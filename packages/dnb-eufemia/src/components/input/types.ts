/**
 * Types for Input
 *
 */

import type {
  ChangeEvent,
  ChangeEventHandler,
  ComponentType,
  FocusEvent,
  FocusEventHandler,
  HTMLProps,
  KeyboardEvent,
  KeyboardEventHandler,
  MouseEvent,
  ReactNode,
  Ref,
  RefObject,
  SyntheticEvent,
} from 'react'
import type { FormElementProps } from '../../shared/helpers/filterValidProps'
import type {
  ButtonIconPosition,
  ButtonSize,
  ButtonVariant,
} from '../Button'
import type { FormStatusBaseProps } from '../FormStatus'
import type { IconIcon, IconSize } from '../Icon'
import type { SkeletonShow } from '../Skeleton'
import type { SpacingProps } from '../../shared/types'

export type InputSize = 'default' | 'small' | 'medium' | 'large' | number

export type InputValue = string | number

export type InputSuffix = ReactNode

export type InputAlign = 'left' | 'center' | 'right'

export type InputInputAttributes = string | Record<string, unknown>

export type InputElementRenderProps = {
  className: string
  autoComplete: string
  /**
   * Choose between `text`, `number`, `email`, `password`, `url`, `tel` and `search`. `search` shows a loupe icon by default when no submit button is shown.
   */
  type: string
  /**
   * The `id` of the input element. Also used to connect the label, status and suffix to the input. If not given, a random ID is created.
   */
  id: string
  /**
   * If set to `true`, the input will be disabled, together with its label, clear button and submit button.
   */
  disabled: boolean
  name: string
  /**
   * The content value of the input.
   */
  value: string | number | null
  /**
   * Will be called on value changes made by the user. Returns an object with the value as a string and the native event: `{ value, event }`.
   */
  onChange: ChangeEventHandler<HTMLInputElement>
  /**
   * Will be called on key down by the user. Returns `{ value, event }`.
   */
  onKeyDown: KeyboardEventHandler<HTMLInputElement>
  /**
   * Will be called on focus set by the user. Returns `{ value, event }`.
   */
  onFocus: FocusEventHandler<HTMLInputElement>
  /**
   * Will be called on blur set by the user. Returns `{ value, event }`.
   */
  onBlur: FocusEventHandler<HTMLInputElement>
  [key: string]: unknown
}

export type InputElement =
  | ComponentType
  | ReactNode
  | ((
      params: InputElementRenderProps,
      ref: RefObject<HTMLInputElement | null>
    ) => ReactNode)

export type InputSubmitElement = ComponentType | ReactNode

export type InputSubmitButtonIcon = string | ReactNode

export type InputChildren = ReactNode

export type InputEvent<E = SyntheticEvent> = {
  /**
   * The content value of the input.
   */
  value: string
  event: E
}

export type InputChangeEvent = InputEvent<
  ChangeEvent<HTMLInputElement> | MouseEvent
>

export type InputFocusEvent = InputEvent<FocusEvent<HTMLInputElement>>

export type InputKeyDownEvent = InputEvent<KeyboardEvent<HTMLInputElement>>

export type InputClearEvent = {
  /**
   * The content value of the input.
   */
  value: string
  previousValue: string | number | null
  event: MouseEvent
}

export type InputProps = Omit<
  HTMLProps<HTMLInputElement>,
  | 'ref'
  | 'children'
  | 'onChange'
  | 'onKeyDown'
  | 'onSubmit'
  | 'onFocus'
  | 'onBlur'
  | 'size'
  | 'label'
  | 'placeholder'
> &
  SpacingProps &
  FormStatusBaseProps & {
    /**
     * Choose between `text`, `number`, `email`, `password`, `url`, `tel` and `search`. `search` shows a loupe icon by default when no submit button is shown.
     */
    type?: string
    /**
     * The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default` / `null`. Also, if you define a number like `size={2}` then it will be forwarded as the input element attribute.
     */
    size?: InputSize
    /**
     * The content value of the input.
     */
    value?: InputValue
    /**
     * The `id` of the input element. Also used to connect the label, status and suffix to the input. If not given, a random ID is created.
     */
    id?: string
    /**
     * Prepends the Form Label component. If no ID is provided, a random ID is created.
     */
    label?: ReactNode
    /**
     * Use `labelDirection="horizontal"` to change the label layout direction. Defaults to `vertical`.
     */
    labelDirection?: FormElementProps['labelDirection']
    /**
     * Use `true` to make the label only readable by screen readers.
     */
    labelSrOnly?: boolean
    /**
     * Defines a custom visual state of the input. Use it only if you have to simulate a custom state. There are currently three statuses `virgin`, `focus` and `dirty`. Defaults to `null`.
     */
    inputState?: string
    /**
     * Defaults to `off`. Set to `on` or any of [allowed `attributes`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input#autocomplete). Keep in mind, 1. you may have to define a `name`, 2. have the input as a descendant of a `<form>` element, 3. and have a submit button inside the form.
     */
    autocomplete?: string
    /**
     * Title attribute for the submit button. Only relevant when `showSubmitButton` is used.
     */
    submitButtonTitle?: string
    /**
     * The `aria-label` and tooltip of the clear button. Only relevant when `showClearButton` is used. Defaults to a translated text, like `Clear value`.
     */
    clearButtonTitle?: string
    /**
     * The placeholder which shows up once the input value is empty.
     */
    placeholder?: ReactNode
    /**
     * If set to `true`, then a clear button will be shown which lets the user clear any given input value.
     */
    showClearButton?: boolean
    /**
     * Set to `true` in case the `placeholder` has to be kept during focus. By default, the placeholder disappears on focus.
     */
    keepPlaceholder?: boolean
    /**
     * Content displayed after the input, such as contextual help, a unit or currency. It is not label metadata such as optional or required status. You can also provide a React component.
     */
    suffix?: InputSuffix
    /**
     * Defines the text alignment of the input. Can be `left`, `right` or `center`. Defaults to `left`.
     */
    align?: InputAlign
    /**
     * If set to `true`, then the whole input value gets selected on the entry focus. A second click will place the cursor on the wanted position.
     */
    selectAll?: boolean
    /**
     * If set to `true`, then the input field will be 100% in `width`.
     */
    stretch?: boolean
    /**
     * If set to `true`, the input will be disabled, together with its label, clear button and submit button.
     */
    disabled?: boolean
    /**
     * If set to `true`, an overlaying skeleton with animation will be shown.
     */
    skeleton?: SkeletonShow
    /**
     * In case we have to set a custom class on the input element.
     */
    inputClassName?: string
    /**
     * Provide the Input element with any attributes by using an Object `inputAttributes={{size:'2'}}` or a JSON Object `inputAttributes='{"size":"2"}'`. **NB:** Keep in mind, that also every not listed component property will be sent along and set as an Input element attribute.
     */
    inputAttributes?: InputInputAttributes
    /**
     * By providing a new component we can change the internally used element. Also supports a string only, like `inputElement="input"`.
     */
    inputElement?: InputElement
    /**
     * If set to `true`, the Input's internal "__shell" and "__border" class element will be omitted.
     * @internal
     */
    _omitInputShellClass?: boolean
    /**
     * Icon to show before or after the input / placeholder. Can be either a string defining a primary icon or a Component using an SVG icon of either 16px or 24px.
     */
    icon?: IconIcon
    /**
     * The size of the icon. Defaults to `default`.
     */
    iconSize?: IconSize
    /**
     * Defines the position of icon inside the input. Set to `left` or `right`. Defaults to `left` if not set.
     */
    iconPosition?: ButtonIconPosition
    /**
     * By providing a `React.Ref` we can get the internally used input element (DOM), e.g. `ref={myRef}` by using `React.useRef(null)`.
     */
    ref?: Ref<HTMLInputElement>
    /**
     * If set to `true`, the input value cannot be changed by the user. Sets `readOnly` and `aria-readonly` on the input element. Defaults to `false`.
     */
    readOnly?: boolean
    /**
     * By providing a new component to be rendered inside the "shell" – we can add a freely customizable internal element. Used by the Autocomplete component.
     */
    innerElement?: ReactNode
    /**
     * If set to `true`, then a submit button will be shown when `type="search"`.
     */
    showSubmitButton?: boolean
    /**
     * Accepts a React element which will show up where the "submit button" would do.
     */
    submitElement?: InputSubmitElement
    /**
     * The [Button](/web/components/button) variant of the submit button. Only relevant when `showSubmitButton` is used. Defaults to `secondary`.
     */
    submitButtonVariant?: ButtonVariant
    /**
     * The icon of the submit button. Can be either a string defining a primary icon or a Component. Only relevant when `showSubmitButton` is used. Defaults to `loupe`.
     */
    submitButtonIcon?: InputSubmitButtonIcon
    /**
     * If set, the submit button gets the status color defined by `statusState`, also when no `status` is given. Only relevant when `showSubmitButton` is used.
     */
    submitButtonStatus?: string
    /**
     * Text content used as the input value. Takes precedence over `value` when it contains text.
     */
    children?: InputChildren
    /**
     * Will be called on value changes made by the user. Returns an object with the value as a string and the native event: `{ value, event }`.
     */
    onChange?: (event: InputChangeEvent) => void
    /**
     * Will be called on key down by the user. Returns `{ value, event }`.
     */
    onKeyDown?: (event: InputKeyDownEvent) => void
    /**
     * Will be called on enter key press, and on submit button click when a submit button is shown. Returns `{ value, event }`.
     */
    onSubmit?: (event: InputEvent) => void
    /**
     * Will be called on focus set by the user. Returns `{ value, event }`.
     */
    onFocus?: (event: InputFocusEvent) => void
    /**
     * Will be called on blur set by the user. Returns `{ value, event }`.
     */
    onBlur?: (event: InputFocusEvent) => void
    /**
     * Will be called on submit button focus. Only relevant when a submit button is shown. Returns `{ value, event }`. Not called in Safari, which only focuses buttons on Tab or click when "Press Tab to highlight each item on a web page" is enabled in the Advanced settings in Safari.
     */
    onSubmitFocus?: (event: InputEvent<FocusEvent>) => void
    /**
     * Will be called on submit button blur. Only relevant when a submit button is shown. Returns `{ value, event }`. Not called in Safari, which only focuses buttons on Tab or click when "Press Tab to highlight each item on a web page" is enabled in the Advanced settings in Safari.
     */
    onSubmitBlur?: (event: InputEvent<FocusEvent>) => void
    /**
     * Will be called on a clear button click. Returns `{ value, previousValue, event }`.
     */
    onClear?: (event: InputClearEvent) => void
  }

export type InputSubmitButtonProps = Omit<
  HTMLProps<HTMLButtonElement>,
  'ref' | 'size' | 'onSubmit'
> &
  FormStatusBaseProps & {
    /**
     * The `id` of the input element. Also used to connect the label, status and suffix to the input. If not given, a random ID is created.
     */
    id?: string
    /**
     * The content value of the input.
     */
    value?: string
    title?: string
    variant?: ButtonVariant
    /**
     * The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default` / `null`. Also, if you define a number like `size={2}` then it will be forwarded as the input element attribute.
     */
    size?: ButtonSize
    /**
     * If set to `true`, the input will be disabled, together with its label, clear button and submit button.
     */
    disabled?: boolean
    /**
     * If set to `true`, an overlaying skeleton with animation will be shown.
     */
    skeleton?: SkeletonShow
    /**
     * Icon to show before or after the input / placeholder. Can be either a string defining a primary icon or a Component using an SVG icon of either 16px or 24px.
     */
    icon?: IconIcon
    /**
     * The size of the icon. Defaults to `default`.
     */
    iconSize?: IconSize
    /**
     * Will be called on enter key press, and on submit button click when a submit button is shown. Returns `{ value, event }`.
     */
    onSubmit?: (event: InputEvent) => void
    /**
     * Will be called on submit button focus. Only relevant when a submit button is shown. Returns `{ value, event }`. Not called in Safari, which only focuses buttons on Tab or click when "Press Tab to highlight each item on a web page" is enabled in the Advanced settings in Safari.
     */
    onSubmitFocus?: (event: InputEvent<FocusEvent>) => void
    /**
     * Will be called on submit button blur. Only relevant when a submit button is shown. Returns `{ value, event }`. Not called in Safari, which only focuses buttons on Tab or click when "Press Tab to highlight each item on a web page" is enabled in the Advanced settings in Safari.
     */
    onSubmitBlur?: (event: InputEvent<FocusEvent>) => void
  }
