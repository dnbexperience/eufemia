import type { FocusEvent, HTMLProps, ReactNode, RefObject } from 'react'
import type { InputProps } from '../../Input'
import type { FormStatusState, FormStatusText } from '../../FormStatus'
import type { SpacingProps } from '../../../shared/types'
import type { FormElementProps } from '../../../shared/helpers/filterValidProps'

export type OverwriteMode = 'shift' | 'replace'

export type SegmentedFieldSpinButton = {
  /**
   * Minimum numeric value for the section.
   */
  min: number
  /**
   * Maximum numeric value for the section.
   */
  max: number
  /**
   * Increment or decrement step size. Defaults to `1`.
   */
  step?: number
  /**
   * Whether stepping past `max` or below `min` should wrap around.
   */
  wrap?: boolean
  /**
   * Returns the numeric value used when spinbutton stepping starts from an empty section.
   */
  getInitialValue?: () => number | undefined
  /**
   * Formats the numeric value back to a display string after stepping.
   */
  formatValue?: (value: number) => string
  /**
   * Parses the current section string into a numeric value before stepping.
   */
  parseValue?: (value: string) => number | undefined
}

export type SegmentedFieldItem<T extends string> = {
  id: T
  label: ReactNode
  mask: RegExp[]
  spinButton?: SegmentedFieldSpinButton
} & Omit<HTMLProps<HTMLInputElement>, 'onChange' | 'ref'>

export type SegmentedFieldValue<T extends string> = {
  [_K in T]: string
}

export type SegmentedFieldProps<T extends string> = {
  /**
   * Optional `legend` describing the grouped sections.
   */
  label?: ReactNode
  /**
   * Controls the legend layout direction. Defaults to `vertical`.
   */
  labelDirection?: FormElementProps['labelDirection']
  /**
   * Array of SegmentedField input definitions, e.g. for a month/year expiry field, you would define two inputs with ids "month" and "year".
   */
  inputs: SegmentedFieldItem<T>[]
  /**
   * Values for the sections. Expects an object with keys matching the `id` values defined in `inputs`.
   */
  values?: SegmentedFieldValue<T>
  /**
   * Controls how typed characters overwrite existing content. Defaults to `shift`.
   */
  overwriteMode?: OverwriteMode
  /**
   * String rendered between the sections.
   */
  delimiter?: string
  /**
   * Runs when a section value changes. Returns an object with keys matching the `id` values defined in `inputs`, for example `{ month: string, year: string }`.
   */
  onChange?: (values: SegmentedFieldValue<T>) => void
  /**
   * Runs when focus enters the segmented field group. Returns the current section values object.
   */
  onFocus?: (values: SegmentedFieldValue<T>) => void
  /**
   * Runs when focus leaves the segmented field group. Returns the current section values object.
   */
  onBlur?: (values: SegmentedFieldValue<T>) => void
  /**
   * Status message shown below the field. You can also use `true` to show only the state styling. A color change alone is not enough, so then show the message yourself, for example in a [FormStatus](/web/components/form-status/) or a [GlobalStatus](/web/components/global-status/).
   */
  status?: FormStatusText
  /**
   * Visual status state passed to the wrapped `Input` component.
   */
  statusState?: FormStatusState
  /**
   * Set to `true` to stretch the wrapped `Input` to the available width.
   */
  stretch?: boolean
  /**
   * Optional suffix content rendered by the wrapped `Input` component.
   */
  suffix?: ReactNode
  _omitInputShellClass?: boolean
  /**
   * Custom ref used as the selection and keyboard navigation scope for the grouped sections.
   */
  scopeRef?: RefObject<HTMLElement | null>
  /**
   * Receives internal options currently used by the field, such as the resolved `overwriteMode`.
   */
  optionsEnhancer?: (options: {
    /**
     * Controls how typed characters overwrite existing content. Defaults to `shift`.
     */
    overwriteMode?: OverwriteMode
  }) => unknown
} & Omit<
  HTMLProps<HTMLInputElement>,
  | 'onChange'
  | 'onFocus'
  | 'onBlur'
  | 'ref'
  | 'value'
  | 'label'
  | 'placeholder'
  | 'size'
  | 'onSubmit'
  | 'onKeyDown'
> &
  SpacingProps &
  Pick<InputProps, 'size' | 'skeleton'>

export type SectionSelectionMode = 'all' | 'caret'

export type SegmentedFieldInputConfig = {
  id: string
  mask: RegExp[]
}

export type SegmentedFieldSectionProps = {
  groupId: string
  inputId: string
  itemProps: Omit<SegmentedFieldItem<string>, 'id' | 'mask' | 'label'>
  value: string
  overwriteMode: OverwriteMode
  delimiter?: string
  groupDelimiter?: string
  disabled: boolean
  valuesRef: RefObject<Record<string, string>>
  inputs: SegmentedFieldInputConfig[]
  scopeRef: RefObject<HTMLElement | null>
  sectionRefs: RefObject<Record<string, HTMLSpanElement | null>>
  caretPositionsRef: RefObject<Record<string, number>>
  sectionSelectionModeRef: RefObject<Record<string, SectionSelectionMode>>
  wholeGroupSelectionUi: boolean
  clearGroupSelection: () => void
  clearSectionSelection: () => void
  selectWholeGroup: (inputId: string) => void
  selectSection: (inputId: string) => void
  setSectionCaret: (inputId: string, position: number) => void
  focusSection: (inputId: string, mode: 'all' | 'start' | 'end') => void
  onChange: (inputId: string, value: string) => void
  onGroupFocus: () => void
  onGroupBlur: (event: FocusEvent<HTMLSpanElement>) => void
} & Omit<
  HTMLProps<HTMLInputElement>,
  'onChange' | 'onFocus' | 'onBlur' | 'value'
>
