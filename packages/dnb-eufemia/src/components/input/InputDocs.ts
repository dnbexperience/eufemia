import type { PropertiesTableProps } from '../../shared/types'

export const InputProperties: PropertiesTableProps = {
  value: {
    doc: 'The content value of the input.',
    type: ['string', 'number'],
    status: 'optional',
  },
  children: {
    doc: 'Text content used as the input value. Takes precedence over `value` when it contains text.',
    type: ['string', 'number'],
    status: 'optional',
  },
  id: {
    doc: 'The `id` of the input element. Also used to connect the label, status and suffix to the input. If not given, a random ID is created.',
    type: 'string',
    status: 'optional',
  },
  align: {
    doc: 'Defines the text alignment of the input. Can be `left`, `right` or `center`. Defaults to `left`.',
    type: ['"left"', '"center"', '"right"'],
    status: 'optional',
  },
  label: {
    doc: 'Prepends the Form Label component. If no ID is provided, a random ID is created.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  labelSrOnly: {
    doc: 'Use `true` to make the label only readable by screen readers.',
    type: 'boolean',
    status: 'optional',
  },
  labelDirection: {
    doc: 'Use `labelDirection="horizontal"` to change the label layout direction. Defaults to `vertical`.',
    type: 'string',
    status: 'optional',
  },
  status: {
    doc: 'Text with a status message. The style defaults to an error message. You can use `true` to only get the status color, without a message. A color change alone is not enough, so then show the message yourself, for example in a [FormStatus](/web/components/form-status/) or a [GlobalStatus](/web/components/global-status/).',
    type: ['"error"', '"information"', 'boolean'],
    status: 'optional',
  },
  statusState: {
    doc: 'Defines the state of the status. Can be `error`, `warning`, `information`, `success` or `marketing`. Defaults to `error`.',
    type: [
      '"error"',
      '"warning"',
      '"information"',
      '"success"',
      '"marketing"',
    ],
    status: 'optional',
  },
  statusProps: {
    doc: 'Use an object to define additional FormStatus properties.',
    type: 'object',
    status: 'optional',
  },
  globalStatus: {
    doc: 'The [configuration](/web/components/global-status/properties/#configuration-object) used for the target [GlobalStatus](/web/components/global-status).',
    type: 'object',
    status: 'optional',
  },
  placeholder: {
    doc: 'The placeholder which shows up once the input value is empty.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  icon: {
    doc: 'Icon to show before or after the input / placeholder. Can be either a string defining a primary icon or a Component using an SVG icon of either 16px or 24px.',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  iconPosition: {
    doc: 'Defines the position of icon inside the input. Set to `left` or `right`. Defaults to `left` if not set.',
    type: 'string',
    status: 'optional',
  },
  iconSize: {
    doc: 'The size of the icon. Defaults to `default`.',
    type: 'string',
    status: 'optional',
  },
  keepPlaceholder: {
    doc: 'Set to `true` in case the `placeholder` has to be kept during focus. By default, the placeholder disappears on focus.',
    type: 'boolean',
    status: 'optional',
  },
  inputClassName: {
    doc: 'In case we have to set a custom class on the input element.',
    type: 'string',
    status: 'optional',
  },

  type: {
    doc: 'Choose between `text`, `number`, `email`, `password`, `url`, `tel` and `search`. `search` shows a loupe icon by default when no submit button is shown.',
    type: 'string',
    status: 'optional',
  },
  autocomplete: {
    doc: 'Defaults to `off`. Set to `on` or any of [allowed `attributes`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input#autocomplete). Keep in mind, 1. you may have to define a `name`, 2. have the input as a descendant of a `<form>` element, 3. and have a submit button inside the form.',
    type: 'string',
    status: 'optional',
  },
  submitButtonTitle: {
    doc: 'Title attribute for the submit button. Only relevant when `showSubmitButton` is used.',
    type: 'string',
    status: 'optional',
  },
  submitButtonVariant: {
    doc: 'The [Button](/web/components/button) variant of the submit button. Only relevant when `showSubmitButton` is used. Defaults to `secondary`.',
    type: ['"primary"', '"secondary"', '"tertiary"', '"unstyled"'],
    status: 'optional',
  },
  submitButtonIcon: {
    doc: 'The icon of the submit button. Can be either a string defining a primary icon or a Component. Only relevant when `showSubmitButton` is used. Defaults to `loupe`.',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  submitButtonStatus: {
    doc: 'If set, the submit button gets the status color defined by `statusState`, also when no `status` is given. Only relevant when `showSubmitButton` is used.',
    type: 'string',
    status: 'optional',
  },
  clearButtonTitle: {
    doc: 'The `aria-label` and tooltip of the clear button. Only relevant when `showClearButton` is used. Defaults to a translated text, like `Clear value`.',
    type: 'string',
    status: 'optional',
  },
  suffix: {
    doc: 'Content displayed after the input, such as contextual help, a unit or currency. It is not label metadata such as optional or required status. You can also provide a React component.',
    type: ['string', 'React.ReactNode'],
    status: 'optional',
  },
  size: {
    doc: 'The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default` / `null`. Also, if you define a number like `size={2}` then it will be forwarded as the input element attribute.',
    type: ['string', 'number'],
    status: 'optional',
  },
  selectAll: {
    doc: 'If set to `true`, then the whole input value gets selected on the entry focus. A second click will place the cursor on the wanted position.',
    type: 'boolean',
    status: 'optional',
  },
  showClearButton: {
    doc: 'If set to `true`, then a clear button will be shown which lets the user clear any given input value.',
    type: 'boolean',
    status: 'optional',
  },
  showSubmitButton: {
    doc: 'If set to `true`, then a submit button will be shown when `type="search"`.',
    type: 'boolean',
    status: 'optional',
  },
  stretch: {
    doc: 'If set to `true`, then the input field will be 100% in `width`.',
    type: 'boolean',
    status: 'optional',
  },
  disabled: {
    doc: 'If set to `true`, the input will be disabled, together with its label, clear button and submit button.',
    type: 'boolean',
    status: 'optional',
  },
  readOnly: {
    doc: 'If set to `true`, the input value cannot be changed by the user. Sets `readOnly` and `aria-readonly` on the input element. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  skeleton: {
    doc: 'If set to `true`, an overlaying skeleton with animation will be shown.',
    type: 'boolean',
    status: 'optional',
  },
  inputAttributes: {
    doc: 'Provide the Input element with any attributes by using an Object `inputAttributes={{size:\'2\'}}` or a JSON Object `inputAttributes=\'{"size":"2"}\'`. **NB:** Keep in mind, that also every not listed component property will be sent along and set as an Input element attribute.',
    type: 'object',
    status: 'optional',
  },
  inputState: {
    doc: 'Defines a custom visual state of the input. Use it only if you have to simulate a custom state. There are currently three statuses `virgin`, `focus` and `dirty`. Defaults to `null`.',
    type: 'string',
    status: 'optional',
  },
  submitElement: {
    doc: 'Accepts a React element which will show up where the "submit button" would do.',
    type: ['string', 'React.Element'],
    status: 'optional',
  },
  ref: {
    doc: 'By providing a `React.Ref` we can get the internally used input element (DOM), e.g. `ref={myRef}` by using `React.useRef(null)`.',
    type: 'React.RefObject',
    status: 'optional',
  },
  inputElement: {
    doc: 'By providing a new component we can change the internally used element. Also supports a string only, like `inputElement="input"`.',
    type: ['string', 'React.Element'],
    status: 'internal',
  },
  innerElement: {
    doc: 'By providing a new component to be rendered inside the "shell" – we can add a freely customizable internal element. Used by the Autocomplete component.',
    type: ['string', 'React.Element'],
    status: 'internal',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}

export const InputEvents: PropertiesTableProps = {
  onChange: {
    doc: 'Will be called on value changes made by the user. Returns an object with the value as a string and the native event: `{ value, event }`.',
    type: 'function',
    status: 'optional',
  },
  onFocus: {
    doc: 'Will be called on focus set by the user. Returns `{ value, event }`.',
    type: 'function',
    status: 'optional',
  },
  onKeyDown: {
    doc: 'Will be called on key down by the user. Returns `{ value, event }`.',
    type: 'function',
    status: 'optional',
  },
  onBlur: {
    doc: 'Will be called on blur set by the user. Returns `{ value, event }`.',
    type: 'function',
    status: 'optional',
  },
  onSubmit: {
    doc: 'Will be called on enter key press, and on submit button click when a submit button is shown. Returns `{ value, event }`.',
    type: 'function',
    status: 'optional',
  },
  onSubmitFocus: {
    doc: 'Will be called on submit button focus. Only relevant when a submit button is shown. Returns `{ value, event }`. Not called in Safari, which only focuses buttons on Tab or click when "Press Tab to highlight each item on a web page" is enabled in the Advanced settings in Safari.',
    type: 'function',
    status: 'optional',
  },
  onSubmitBlur: {
    doc: 'Will be called on submit button blur. Only relevant when a submit button is shown. Returns `{ value, event }`. Not called in Safari, which only focuses buttons on Tab or click when "Press Tab to highlight each item on a web page" is enabled in the Advanced settings in Safari.',
    type: 'function',
    status: 'optional',
  },
  onClear: {
    doc: 'Will be called on a clear button click. Returns `{ value, previousValue, event }`.',
    type: 'function',
    status: 'optional',
  },
}
