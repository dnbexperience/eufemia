import { InputProperties } from '../../../../components/input/InputDocs'
import type { PropertiesTableProps } from '../../../../shared/types'

export const StringProperties: PropertiesTableProps = {
  multiline: {
    doc: 'True to be able to write in multiple lines (switching from input-element to textarea-element).',
    type: 'boolean',
    status: 'optional',
  },
  type: {
    doc: 'HTML input type attribute, e.g. `text`, `password`, `search`. Defaults to `text`.',
    type: 'string',
    status: 'optional',
  },
  placeholder: {
    doc: 'Text showing in place of the value if no value is given.',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  leftIcon: {
    doc: 'For icon at the left side of the text input. Can be either a string defining a primary icon or a Component using an SVG icon of either 16px or 24px. Only one of `leftIcon` or `rightIcon` can be used at the same time.',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  rightIcon: {
    doc: 'For icon at the right side of the text input. Can be either a string defining a primary icon or a Component using an SVG icon of either 16px or 24px. Only one of `leftIcon` or `rightIcon` can be used at the same time.',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  capitalize: {
    doc: 'When set to `true`, it will capitalize the first letter of every word, transforming the rest to lower case.',
    type: 'boolean',
    status: 'optional',
  },
  trim: {
    doc: 'When `true`, it will trim leading and trailing whitespaces on blur, triggering `onChange` if the value changes.',
    type: 'boolean',
    status: 'optional',
  },
  inputMode: {
    doc: 'Define an [inputmode](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inputmode).',
    type: [
      '"none"',
      '"text"',
      '"tel"',
      '"url"',
      '"email"',
      '"numeric"',
      '"decimal"',
      '"search"',
    ],
    status: 'optional',
  },
  autoComplete: {
    doc: 'For HTML [autocomplete](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete) attributes.',
    type: ['"on"', 'string'],
    status: 'optional',
  },
  autoCorrect: {
    doc: 'Controls browser autocorrect behavior.',
    type: 'string',
    status: 'optional',
  },
  spellCheck: {
    doc: 'Controls browser spell-checking behavior.',
    type: 'boolean',
    status: 'optional',
  },
  autoCapitalize: {
    doc: 'Controls text auto-capitalization on touch devices.',
    type: [
      '"off"',
      '"none"',
      '"on"',
      '"sentences"',
      '"words"',
      '"characters"',
    ],
    status: 'optional',
  },
  autoFocus: {
    doc: 'If `true`, the input receives focus when the component mounts.',
    type: 'boolean',
    status: 'optional',
  },
  minLength: {
    doc: 'Validation for minimum length of the text (number of characters).',
    type: 'number',
    status: 'optional',
  },
  maxLength: {
    doc: 'Validation for maximum length of the text (number of characters).',
    type: 'number',
    status: 'optional',
  },
  pattern: {
    doc: 'Validation based on regex pattern.',
    type: 'string',
    status: 'optional',
  },
  width: {
    doc: '`false` for no width (use browser default), `small`, `medium` or `large` for predefined standard widths, `stretch` to fill available width. You can also set a custom width `{number}rem`.',
    type: ['string', 'false'],
    status: 'optional',
  },

  // - Input props
  size: {
    ...InputProperties.size,
    doc: `${InputProperties.size.doc} Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).`,
  },
  align: InputProperties.align,
  selectAll: InputProperties.selectAll,
  clear: {
    doc: 'If `true`, shows a clear button inside the input.',
    type: 'boolean',
    status: 'optional',
  },
  keepPlaceholder: InputProperties.keepPlaceholder,

  // - InputMasked props
  mask: {
    doc: 'Input mask, in the same format as the `mask` property of [InputMasked](/web/components/input-masked/properties).',
    type: ['RegExp', 'Array<RegExp | string>'],
    status: 'optional',
  },
  allowOverflow: {
    doc: 'If `true`, allows typing beyond the defined mask boundaries.',
    type: 'boolean',
    status: 'optional',
  },

  // - Textarea props
  rows: {
    doc: 'To be used together with `multiline`. Set how many rows of text can be shown by default. Defaults to `2`.',
    type: 'number',
    status: 'optional',
  },
  autoResizeMaxRows: {
    doc: 'To be used together with `multiline`. Set how many rows of text can be shown at max. Defaults to `6`.',
    type: 'number',
    status: 'optional',
  },
  characterCounter: {
    doc: "To be used together with `multiline`. Use a number to define the displayed max length e.g. `40` or `{ max: 40, variant: 'down' }`. When the max length is exceeded, the field shows the error state together with the counter message. Use `maxLength` to validate the length, so an error message is shown on blur or submit.",
    type: ['number', 'object'],
    status: 'optional',
  },
  autoResize: {
    doc: 'To be used together with `multiline`. Set true to expand when writing longer texts. Defaults to `true`.',
    type: 'boolean',
    status: 'optional',
  },
  hideResizeHandle: {
    doc: 'To be used together with `multiline`. Hide the resize handle and prevent users from manually resizing the field. The handle is hidden automatically on touch-primary devices. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },

  // - Additional props
  inputClassName: {
    doc: 'Class name set on the input wrapper (`.dnb-input`, or `.dnb-textarea` when `multiline` is used) that contains the `<input>` or `<textarea>` element.',
    type: 'string',
    status: 'optional',
  },
  ref: {
    doc: 'By providing a `React.Ref` we can get the internally used input element (DOM).',
    type: 'React.RefObject',
    status: 'optional',
  },
  submitElement: {
    doc: 'Accepts a React element which will show up where the "submit button" would do.',
    type: 'React.Element',
    status: 'optional',
  },
}

export const StringEvents: PropertiesTableProps = {
  onKeyDown: {
    doc: 'Will be called when a key is pressed while the input has focus. Call `event.preventDefault()` to keep the key from being typed, e.g. to set the value with a keyboard shortcut. Check `event.metaKey` and `event.ctrlKey` to leave browser shortcuts alone.',
    type: '(event: React.KeyboardEvent<HTMLInputElement>) => void',
    status: 'optional',
  },
}
