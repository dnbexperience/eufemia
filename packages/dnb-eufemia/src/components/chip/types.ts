import type {
  DOMAttributes,
  HTMLAttributes,
  ReactNode,
  Ref,
  SyntheticEvent,
} from 'react'
import type { CheckboxProps } from '../checkbox/Checkbox'
import type { RadioGroupProps } from '../radio/group-types'
import type { IconIcon } from '../icon/Icon'
import type { FlexGap } from '../flex/types'

export type ChipVariant =
  | 'default'
  | 'addable'
  | 'removable'
  | 'radio'
  | 'checkbox'
export type ChipSize = 'default' | 'small' | 'medium' | 'large'
export type ChipValue = string | number
export type ChipElement = HTMLInputElement | HTMLButtonElement

export type ChipChangeEvent = {
  checked: boolean
  value: ChipValue
  event: SyntheticEvent<ChipElement>
}

export type ChipRemoveEvent = {
  value: ChipValue
  event: SyntheticEvent<ChipElement>
}

export type ChipGroupChangeEvent = ChipChangeEvent & {
  values: ChipValue[]
}

export type ChipGroupProps = Omit<
  RadioGroupProps,
  'labelPosition' | 'size' | 'value' | 'onChange'
> &
  Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> & {
    /** Select one option using `value`, or several options using `values`. Defaults to `single`. */
    selectionMode?: 'single' | 'multiple'
    /** The selected values with `selectionMode="multiple"`. User interaction updates the selection, and a new array synchronizes it. Keep the array in state and update it in `onChange`, because an inline array replaces the selection on every render. Use an empty array to clear the selection. */
    values?: ChipValue[]
    /**
     * The selected chip value with `selectionMode="single"` (the default). Must match the value and type of a nested Chip. User interaction updates the selection, and a changed `value` property synchronizes it. Set it to `undefined` to clear the selection.
     */
    value?: ChipValue
    /**
     * Shared size. Each Chip can override it. Omit `size` to use `default`
     * for most layouts, including filter groups. Reserve `small` for compact
     * layouts where each chip is still easy to tap.
     */
    size?: ChipSize
    /** Shared appearance. Each Chip can override it. Defaults to `default`. */
    variant?: ChipVariant
    /** Spacing between rows of chips. Use `false` for no row spacing. Defaults to `small` in a row layout and `x-small` in a column layout. */
    rowGap?: FlexGap
    /**
     * Preserves the selection while keeping the chips focusable and included in form submission. Each Chip can override it.
     */
    readOnly?: boolean
    /**
     * Called once when the user changes the selection. Returns `{ value, values, checked, event }`. `value` identifies the changed chip; `values` contains all selected values. In single selection mode, `checked` is always true.
     */
    onChange?: (event: ChipGroupChangeEvent) => void
    /**
     * Returns the element that gets focus when the user removes the last removable chip, such as a search field or the button that adds chips. When a chip that is not the last one is removed, focus moves to the next chip, or to the previous one.
     */
    getFocusAfterLastChip?: () => HTMLElement | null | undefined
  }

export type ChipProps = Omit<
  CheckboxProps,
  | 'element'
  | 'type'
  | 'role'
  | 'size'
  | 'value'
  | 'label'
  | 'labelPosition'
  | 'indeterminate'
  | 'defaultChecked'
  | 'children'
  | 'onChange'
  | 'onClick'
  | 'ref'
  | keyof DOMAttributes<ChipElement>
> &
  Omit<DOMAttributes<ChipElement>, 'children' | 'onChange' | 'onClick'> & {
    /** The native input or, for addable chips outside single selection groups, the button. */
    ref?: Ref<ChipElement>
    /**
     * When omitted, inherits from Chip.Group or falls back to `default`.
     * Prefer `default` for most layouts. Reserve `small` for compact layouts
     * where each chip is still easy to tap.
     * The minimum heights for `default`, `small`, `medium`, and `large`
     * are 2.5, 1.5, 2, and 3 rem respectively.
     */
    size?: ChipSize
    /**
     * The option identifier. Events preserve its string or number type; native form submission uses a string. Defaults to an empty string. Give every option in Chip.Group a unique value, including after conversion to a string.
     */
    value?: ChipValue
    /**
     * The visible name of the chip. Takes precedence over `children`. Use text and decorative content only.
     */
    text?: ReactNode
    /**
     * The visible name when `text` is not provided.
     */
    children?: ReactNode
    /**
     * Choose the appearance. Chip.Group controls single or multiple selection independently of the appearance. Defaults to `default`. Addable chips use native toggle buttons with `aria-pressed`, except in single selection groups, which retain radio inputs. The icon switches between add and remove; the chip stays visible. Removable chips are plain buttons for selected items that the user can remove; handle `onRemove` and remove the chip.
     */
    variant?: ChipVariant
    /**
     * Optional decorative icon, flag, or logo before the text. Accepts an [Icon](/web/components/icon/) name or React element.
     */
    icon?: IconIcon
    /** Additional information shown on hover or keyboard focus. Accepts text, React content, or a [Tooltip](/web/components/tooltip/) component for configuration. A tooltip that repeats the chip name is not announced twice. */
    tooltip?: ReactNode
    /**
     * Called once when the user changes the selection. Returns `{ checked, value, event }`. For single selection, use Chip.Group onChange to receive the selected value.
     */
    onChange?: (event: ChipChangeEvent) => void
    /**
     * Called when the user removes a chip with `variant="removable"`, by click, `Enter`, `Space`, `Delete`, or `Backspace`. Returns `{ value, event }`.
     */
    onRemove?: (event: ChipRemoveEvent) => void
  }
