import { useCallback, useContext, useEffect, useMemo, useRef } from 'react'
import type {
  HTMLAttributes,
  KeyboardEvent,
  KeyboardEventHandler,
  RefObject,
} from 'react'
import { clsx } from 'clsx'
import { Input, Textarea } from '../../../../components'
import type { InputProps } from '../../../../components/input/Input'
import type { InputMaskedProps } from '../../../../components/InputMasked'
import InputMasked from '../../../../components/InputMasked'
import type { TextareaProps } from '../../../../components/Textarea'
import DataContext from '../../DataContext/Context'
import FieldBlockContext from '../../FieldBlock/FieldBlockContext'
import type { FieldBlockProps, FieldBlockWidth } from '../../FieldBlock'
import FieldBlock from '../../FieldBlock'
import { useFieldProps } from '../../hooks'
import { pickSpacingProps } from '../../../../components/flex/utils'
import { toCapitalized } from '../../../../shared/component-helper'
import type { TextCounterProps } from '../../../../fragments/TextCounter'
import type { FieldProps, Schema } from '../../types'
import type { ZodSchema } from '../../utils'
import mergeProps from '../../../../shared/helpers/mergeProps'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type FieldStringProps = FieldProps<string, undefined | string> & {
  /**
   * True to be able to write in multiple lines (switching from input-element to textarea-element).
   */
  multiline?: boolean
  /**
   * Class name set on the input wrapper (`.dnb-input`, or `.dnb-textarea` when `multiline` is used) that contains the `<input>` or `<textarea>` element.
   */
  inputClassName?: string
  /**
   * By providing a `React.Ref` we can get the internally used input element (DOM).
   */
  ref?: RefObject<HTMLInputElement | HTMLTextAreaElement>
  /**
   * `false` for no width (use browser default), `small`, `medium` or `large` for predefined standard widths, `stretch` to fill available width. You can also set a custom width `{number}rem`.
   */
  width?: FieldBlockWidth
  /**
   * The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default` / `null`. Also, if you define a number like `size={2}` then it will be forwarded as the input element attribute. Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).
   */
  size?: InputProps['size'] | TextareaProps['size']
  /**
   * Set to `true` in case the `placeholder` has to be kept during focus. By default, the placeholder disappears on focus.
   */
  keepPlaceholder?: InputProps['keepPlaceholder']

  // - Validation
  /**
   * Validation for minimum length of the text (number of characters).
   */
  minLength?: number
  /**
   * Validation for maximum length of the text (number of characters).
   */
  maxLength?: number
  /**
   * Validation based on regex pattern.
   */
  pattern?: string

  // - Input props
  /** HTML input type attribute, e.g. `text`, `password`, `search`. Defaults to `text`. */
  type?: InputProps['type']
  /**
   * Defines the text alignment of the input. Can be `left`, `right` or `center`. Defaults to `left`.
   */
  align?: InputProps['align']
  /**
   * If set to `true`, then the whole input value gets selected on the entry focus. A second click will place the cursor on the wanted position.
   */
  selectAll?: InputProps['selectAll']
  /** If `true`, shows a clear button inside the input. */
  clear?: boolean
  /**
   * Input mask, in the same format as the `mask` property of [InputMasked](/web/components/input-masked/properties).
   */
  mask?: InputMaskedProps['mask']
  /** If `true`, allows typing beyond the defined mask boundaries. */
  allowOverflow?: InputMaskedProps['allowOverflow']
  /**
   * For icon at the left side of the text input. Can be either a string defining a primary icon or a Component using an SVG icon of either 16px or 24px. Only one of `leftIcon` or `rightIcon` can be used at the same time.
   */
  leftIcon?: InputProps['icon']
  /**
   * For icon at the right side of the text input. Can be either a string defining a primary icon or a Component using an SVG icon of either 16px or 24px. Only one of `leftIcon` or `rightIcon` can be used at the same time.
   */
  rightIcon?: InputProps['icon']
  /**
   * Accepts a React element which will show up where the "submit button" would do.
   */
  submitElement?: InputProps['submitElement']
  /**
   * When set to `true`, it will capitalize the first letter of every word, transforming the rest to lower case.
   */
  capitalize?: boolean
  /**
   * When `true`, it will trim leading and trailing whitespaces on blur, triggering `onChange` if the value changes.
   */
  trim?: boolean

  // - Textarea props
  /**
   * To be used together with `multiline`. Set how many rows of text can be shown by default. Defaults to `2`.
   */
  rows?: TextareaProps['rows']
  /**
   * To be used together with `multiline`. Set how many rows of text can be shown at max. Defaults to `6`.
   */
  autoResizeMaxRows?: TextareaProps['autoResizeMaxRows']
  /**
   * To be used together with `multiline`. Set true to expand when writing longer texts. Defaults to `true`.
   */
  autoResize?: TextareaProps['autoResize']
  /**
   * To be used together with `multiline`. Hide the resize handle and prevent users from manually resizing the field. The handle is hidden automatically on touch-primary devices. Defaults to `false`.
   */
  hideResizeHandle?: TextareaProps['hideResizeHandle']
  /**
   * To be used together with `multiline`. Use a number to define the displayed max length e.g. `40` or `{ max: 40, variant: 'down' }`. When the max length is exceeded, the field shows the error state together with the counter message. Use `maxLength` to validate the length, so an error message is shown on blur or submit.
   */
  characterCounter?: Omit<TextCounterProps, 'text'> | number

  // - Html props
  /**
   * For HTML [autocomplete](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete) attributes.
   */
  autoComplete?: HTMLInputElement['autocomplete']
  /**
   * Define an [inputmode](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inputmode).
   */
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode']
  /** Controls browser autocorrect behavior. */
  autoCorrect?: HTMLAttributes<HTMLInputElement>['autoCorrect']
  /** Controls browser spell-checking behavior. */
  spellCheck?: HTMLAttributes<HTMLInputElement>['spellCheck']
  /** If `true`, the input receives focus when the component mounts. */
  autoFocus?: HTMLAttributes<HTMLInputElement>['autoFocus']
  /** Controls text auto-capitalization on touch devices. */
  autoCapitalize?: HTMLAttributes<HTMLInputElement>['autoCapitalize']

  // - Events
  /**
   * Will be called when a key is pressed while the input has focus. Call `event.preventDefault()` to keep the key from being typed, e.g. to set the value with a keyboard shortcut. Check `event.metaKey` and `event.ctrlKey` to leave browser shortcuts alone.
   */
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>
}

// Returns the same issues as `z.string()` with these rules, without bundling Zod
function createStringSchema(props: FieldStringProps): ZodSchema {
  const safeParse = (value: unknown) => {
    const issues = getStringIssues(value, props)
    return issues.length > 0
      ? { success: false, error: { issues } }
      : { success: true, data: value }
  }

  return { safeParse } as unknown as ZodSchema
}

function getStringIssues(value: unknown, props: FieldStringProps) {
  if (typeof value !== 'string') {
    return [
      {
        code: 'invalid_type',
        expected: 'string',
        message: `Invalid input: expected string, received ${getTypeName(value)}`,
      },
    ]
  }

  const { minLength, maxLength, pattern } = props
  const issues: Array<Record<string, unknown>> = []

  if (minLength !== undefined && value.length < minLength) {
    issues.push({
      code: 'too_small',
      minimum: minLength,
      type: 'string',
      inclusive: true,
      origin: 'string',
      message: 'StringField.errorMinLength',
      messageValues: { minLength: String(minLength) },
    })
  }
  if (maxLength !== undefined && value.length > maxLength) {
    issues.push({
      code: 'too_big',
      maximum: maxLength,
      type: 'string',
      inclusive: true,
      origin: 'string',
      message: 'StringField.errorMaxLength',
      messageValues: { maxLength: String(maxLength) },
    })
  }
  if (pattern && !new RegExp(pattern, 'u').test(value)) {
    issues.push({
      code: 'invalid_format',
      validation: 'regex',
      format: 'regex',
      message: 'Field.errorPattern',
      messageValues: { pattern },
    })
  }

  return issues
}

// The type names Zod uses in its "received ..." message
function getTypeName(value: unknown) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? 'number' : String(value)
  }
  if (value === null) {
    return 'null'
  }
  if (Array.isArray(value)) {
    return 'array'
  }
  if (
    typeof value === 'object' &&
    Object.getPrototypeOf(value) !== Object.prototype &&
    value.constructor
  ) {
    return value.constructor.name
  }
  return typeof value
}

function StringComponent(props: FieldStringProps) {
  const dataContext = useContext(DataContext)
  const fieldBlockContext = useContext(FieldBlockContext)

  const schema = useMemo<Schema<string>>(() => {
    return (
      // Use a factory so the schema is created using the current props
      // at validation time (min/max/pattern). This keeps rules in sync
      // with dynamic prop changes and avoids stale closures.
      props.schema ?? ((p: FieldStringProps) => createStringSchema(p))
    )

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.schema, props.minLength, props.maxLength, props.pattern])
  const fromInput = useCallback(
    (event: { value: string; cleanedValue?: string }) => {
      if (typeof event === 'string') {
        event = { value: event }
      }
      if (event?.value === '') {
        return props.emptyValue
      }
      // Cleaned value for masked
      return event?.cleanedValue ?? event?.value
    },
    [props.emptyValue]
  )
  const toEvent = useCallback(
    (value: string, type: string) => {
      if (props.trim && type === 'onBlur' && typeof value === 'string') {
        const trimmed = value.trim()
        if (trimmed !== value) {
          value = trimmed
          handleChange(value)
        }
      }
      return value
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.trim]
  )
  const transform = props.transformValue
  const transformValue = useCallback(
    (value: string) => {
      if (props.capitalize) {
        value = toCapitalized(String(value || ''))
      }
      return transform?.(value) || value
    },
    [props.capitalize, transform]
  )

  const ref = useRef<HTMLInputElement>(undefined)
  const preparedProps: FieldStringProps = {
    ...props,
    schema,
    fromInput: props.fromInput ?? fromInput,
    toEvent,
    transformValue,
    width:
      props.width ??
      (fieldBlockContext?.composition ? 'stretch' : 'large'),
    ref: props.ref ?? ref,
  }

  const {
    fieldBlockProps: sharedFieldBlockProps,
    id,
    name,
    className,
    ref: inputRef,
    inputClassName,
    placeholder,
    value,
    hasError,
    disabled,
    multiline,
    mask,
    allowOverflow,
    leftIcon,
    rightIcon,
    width,
    htmlAttributes,
    submitElement,

    // - Input props
    type,
    clear,
    align,
    size,
    selectAll,
    keepPlaceholder,

    // - Textarea props
    rows,
    autoResizeMaxRows = 6,
    autoResize = true,
    hideResizeHandle,
    characterCounter,

    // - Html props
    autoComplete,
    inputMode,
    autoCorrect,
    spellCheck,
    autoFocus,
    autoCapitalize,

    // - Events
    handleFocus,
    handleBlur,
    handleChange,
    setDisplayValue,
    onKeyDown,
  } = useFieldProps(preparedProps)

  useEffect(() => {
    // Use getElementById to read the current DOM input value
    const input = id ? document.getElementById(id) : null
    setDisplayValue((input as HTMLInputElement)?.value)
  }, [id, setDisplayValue, value])

  const transformInstantly = useCallback(
    (value: string) => (props.capitalize ? toCapitalized(value) : value),
    [props.capitalize]
  )

  const { handleSubmit } = dataContext ?? {}
  const handleKeyDown = useCallback(
    ({ event }: { event: KeyboardEvent<HTMLInputElement> }) => {
      if (
        !multiline &&
        dataContext?.props?.isolate &&
        event.key === 'Enter'
      ) {
        handleSubmit() // So we commit the data to the outer context
        event.preventDefault?.() // And prevent the default form submit
      }

      // InputMasked also calls onKeyDown with the beforeinput event on Android
      if (event.type === 'keydown') {
        onKeyDown?.(event)
      }
    },
    [handleSubmit, dataContext?.props?.isolate, multiline, onKeyDown]
  )

  const cn = clsx('dnb-forms-field-string__input', inputClassName)

  const sharedProps = {
    ...mergeProps(
      {
        id,
        name,
        autoComplete,
        autoCorrect,
        spellCheck,
        autoFocus,
        autoCapitalize,
        inputMode,
        className: cn,
        placeholder,
        onFocus: handleFocus,
        onBlur: handleBlur,
        onChange: handleChange,
        onKeyDown: handleKeyDown as any,
        disabled,
      },
      htmlAttributes
    ),
    stretch: Boolean(width),
    ref: inputRef as any,
    status: hasError ? 'error' : undefined,
    value: transformInstantly(value?.toString() ?? ''),
  }

  const textareaProps: TextareaProps = {
    keepPlaceholder,
    rows,
    autoResizeMaxRows: autoResizeMaxRows,
    autoResize,
    hideResizeHandle,
    characterCounter,
  }

  const inputProps = {
    type,
    showClearButton: clear,
    size,
    align,
    selectAll,
    icon: leftIcon ?? rightIcon,
    iconPosition: rightIcon && !leftIcon ? ('right' as const) : undefined,
    submitElement: submitElement,
    keepPlaceholder: keepPlaceholder,
  }

  const fieldBlockProps: FieldBlockProps = {
    ...sharedFieldBlockProps,
    forId: id,
    className: clsx('dnb-forms-field-string', className),
    width:
      width === 'stretch' || fieldBlockContext?.composition
        ? width
        : undefined,
    contentWidth: width !== false ? width : undefined,
    ...pickSpacingProps(props),
  }

  return (
    <FieldBlock {...fieldBlockProps}>
      {multiline ? (
        <Textarea {...sharedProps} {...textareaProps} />
      ) : mask ? (
        <InputMasked
          {...sharedProps}
          {...inputProps}
          mask={mask}
          allowOverflow={allowOverflow}
        />
      ) : (
        <Input {...sharedProps} {...inputProps} />
      )}
    </FieldBlock>
  )
}

withComponentMarkers(StringComponent, {
  _supportsSpacingProps: true,
})

export default StringComponent
