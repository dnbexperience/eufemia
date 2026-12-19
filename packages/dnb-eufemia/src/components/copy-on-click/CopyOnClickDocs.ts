import type { PropertiesTableProps } from '../../shared/types'

export const CopyOnClickProperties: PropertiesTableProps = {
  showCursor: {
    doc: 'Define if the copy cursor should be visible. Defaults to `true`.',
    type: 'boolean',
    status: 'optional',
  },
  disabled: {
    doc: 'If `true`, the copy functionality and copy cursor will be omitted. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  copyContent: {
    doc: 'Contents to copy. Used when the copied value should differ from the visually shown value(`children`).',
    type: 'React.ReactNode',
    status: 'optional',
  },
  tooltipContent: {
    doc: 'The message shown in the tooltip when the content is copied. Defaults to the translation `CopyOnClick.clipboardCopy`.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  children: {
    doc: 'Contents.',
    type: 'React.ReactNode',
    status: 'required',
  },
}

export const CopyOnClickButtonProperties: PropertiesTableProps = {
  copyContent: {
    doc: 'The text to copy.',
    type: ['string', 'number'],
    status: 'required',
  },
  title: {
    doc: 'Describes what the button copies, such as "Copy account number". When the button has no text, it is also used as the `aria-label` and defaults to the translation `CopyOnClick.buttonTitle`.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  tooltipContent: {
    doc: 'The message shown in the tooltip when the content is copied. Defaults to the translation `CopyOnClick.clipboardCopy`.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  icon: {
    doc: 'Icon displayed on the button. Defaults to the `copy` icon.',
    type: 'IconIcon',
    status: 'optional',
  },
  variant: {
    doc: 'Button variant. Defaults to `tertiary`.',
    type: ['"primary"', '"secondary"', '"tertiary"', '"unstyled"'],
    status: 'optional',
  },
  '[Button](/web/components/button/properties)': {
    doc: 'All button properties. A `tooltip` is hidden while the copy confirmation is shown.',
    type: 'Various',
    status: 'optional',
  },
}
