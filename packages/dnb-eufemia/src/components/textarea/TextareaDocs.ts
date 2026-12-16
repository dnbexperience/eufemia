import type { PropertiesTableProps } from '../../shared/types'

export const TextareaProperties: PropertiesTableProps = {
  value: {
    doc: 'The content value of the Textarea.',
    type: 'string',
    status: 'optional',
  },
  children: {
    doc: 'Text content used as the Textarea value. Takes precedence over `value` when it contains text. Can also be a function that returns the text.',
    type: ['string', 'function'],
    status: 'optional',
  },
  id: {
    doc: 'The `id` of the textarea element. Also used to connect the label, status and suffix to the textarea. If not given, a random ID is created.',
    type: 'string',
    status: 'optional',
  },
  align: {
    doc: 'Defines the `text-align` of the Textarea. Can be `left`, `center`, `right`, or `justify`. Defaults to `left`.',
    type: ['"left"', '"center"', '"right"', '"justify"'],
    status: 'optional',
  },
  stretch: {
    doc: 'If set to `true`, then the Textarea field will be 100% in `width`.',
    type: 'boolean',
    status: 'optional',
  },
  rows: {
    doc: 'The number of visible text lines. Set as the `rows` attribute on the textarea element.',
    type: ['number', 'string'],
    status: 'optional',
  },
  cols: {
    doc: 'The visible width in average character widths. Set as the `cols` attribute on the textarea element.',
    type: ['number', 'string'],
    status: 'optional',
  },
  disabled: {
    doc: 'If set to `true`, the Textarea will be disabled, together with its label.',
    type: 'boolean',
    status: 'optional',
  },
  readOnly: {
    doc: 'If set to `true`, the Textarea value cannot be changed by the user. Sets `readOnly` and `aria-readonly` on the textarea element. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  placeholder: {
    doc: 'The placeholder which shows up once the Textarea value is empty.',
    type: 'string',
    status: 'optional',
  },
  keepPlaceholder: {
    doc: 'Use `true` to keep the placeholder visible even when the Textarea has focus. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  label: {
    doc: 'Prepends the Form Label component. If no ID is provided, a random ID is created.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  labelDirection: {
    doc: 'Use `labelDirection="horizontal"` to change the label layout direction. Defaults to `vertical`.',
    type: ['"horizontal"', '"vertical"'],
    status: 'optional',
  },
  suffix: {
    doc: 'Text describing the content of the Textarea more than the label. You can also send in a React component, so it gets wrapped inside the Textarea component.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  labelSrOnly: {
    doc: 'Use `true` to make the label only readable by screen readers.',
    type: 'boolean',
    status: 'optional',
  },
  autoResize: {
    doc: 'Use `true` to make the Textarea grow and shrink depending on how many lines the user has filled.',
    type: 'boolean',
    status: 'optional',
  },
  hideResizeHandle: {
    doc: 'Use `true` to hide the resize handle and prevent users from manually resizing the Textarea. The handle is hidden automatically on touch-primary devices. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  autoResizeMaxRows: {
    doc: 'Set a number to define how many rows the Textarea can auto grow.',
    type: 'number',
    status: 'optional',
  },
  locale: {
    doc: 'Locale used for the `characterCounter` messages. Inherited from the [Provider](/web/styling-and-themes/configuration/provider) if not set.',
    type: 'string',
    status: 'optional',
  },
  characterCounter: {
    doc: 'Use a number to define the displayed max length. You can also use an object defining the [TextCounter](/web/components/fragments/text-counter/) `variant` or properties. When the max length is exceeded, the Textarea shows the error state, together with the counter message. Only an error `status` takes precedence. A `status` of `false`, or a `status` with another `statusState`, like `warning` or `information`, does not hide it. Please avoid using `maxLength` for accessibility reasons.',
    type: ['number', 'object'],
    status: 'optional',
  },
  size: {
    doc: 'The sizes you can choose for 1 row are `small` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `small`.',
    type: ['"small"', '"medium"', '"large"'],
    status: 'optional',
  },
  status: {
    doc: 'Text with a status message. The style defaults to an error message. You can use `true` to only get the status color, without a message. A color change alone is not enough, so then show the message yourself, for example in a [FormStatus](/web/components/form-status/) or a [GlobalStatus](/web/components/global-status/).',
    type: ['"error"', '"information"', 'boolean'],
    status: 'optional',
  },
  statusState: {
    doc: 'Defines the state of the status. Defaults to `error`.',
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
  textareaClassName: {
    doc: 'In case we have to set a custom class on the textarea element.',
    type: 'string',
    status: 'optional',
  },
  textareaElement: {
    doc: 'By providing a new element we can change the internally used textarea element. Can also be a function that receives the textarea attributes and the ref, and returns the element.',
    type: ['React.ReactNode', 'function'],
    status: 'optional',
  },
  textareaState: {
    doc: 'To control the visual focus state as a property, like `focus` or `blur`.',
    type: 'string',
    status: 'optional',
  },
  ref: {
    doc: 'By providing a `React.Ref` we can get the internally used Textarea element (DOM), e.g. `ref={myRef}` by using `React.useRef(null)`.',
    type: 'React.RefObject',
    status: 'optional',
  },
  skeleton: {
    doc: 'If set to `true`, an overlaying skeleton with animation will be shown.',
    type: 'boolean',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}

export const TextareaEvents: PropertiesTableProps = {
  onChange: {
    doc: 'Will be called on value changes made by the user. Returns an object with a string value and the native event: `{ value, rows, event }`.',
    type: 'function',
    status: 'optional',
  },
  onFocus: {
    doc: 'Will be called on the focus set by the user. Returns `{ value, event }`.',
    type: 'function',
    status: 'optional',
  },
  onBlur: {
    doc: 'Will be called on blur set by the user. Returns `{ value, event }`.',
    type: 'function',
    status: 'optional',
  },
  onKeyDown: {
    doc: 'Will be called during every keystroke. Returns `{ value, rows, event }`.',
    type: 'function',
    status: 'optional',
  },
}
