import type { KeyboardEventHandler, RefObject } from 'react';
import type { InputMaskedProps } from '../../../../components/InputMasked';
import type { InputAlign, InputSize } from '../../../../components/Input';
import type { FieldBlockWidth } from '../../FieldBlock';
import type { FieldProps } from '../../types';
export type FieldNumberProps = FieldProps<number, undefined | number> & {
    /** Ref to the underlying input element. */
    ref?: RefObject<HTMLInputElement>;
    /** Class name set on the input wrapper (`.dnb-input`) that contains the `<input>` element. */
    inputClassName?: string;
    /**
     * Currency code (ISO 4217) or `true` to use the `currency` of the [Provider](/web/styling-and-themes/configuration/provider/), which is `NOK` unless set. Uses two decimals by default.
     */
    currency?: InputMaskedProps['asCurrency'];
    /** How to display the currency symbol: `code` (e.g., USD), `symbol` (e.g., $), `narrowSymbol`, or `name`. Use `false` to hide it. */
    currencyDisplay?: 'code' | 'symbol' | 'narrowSymbol' | 'name' | false;
    /**
     * Format a number as a percentage.
     */
    percent?: InputMaskedProps['asPercent'];
    /**
     * Input mask, in the same format as the `mask` property of [InputMasked](/web/components/input-masked/properties). When given, it is used instead of the default number mask. It has no effect together with `currency` or `percent`.
     */
    mask?: InputMaskedProps['mask'];
    /**
     * Determines step granularity when increasing/decreasing the value via step control buttons or arrow keys. Defaults to `1`.
     */
    step?: number;
    /**
     * When no `value` or `defaultValue` is given, start with a given value when increasing/decreasing the value via step control buttons or arrow keys. Defaults to `null`.
     */
    startWith?: number;
    /**
     * Max number of decimals. Values with more decimals will be rounded. Defaults to `12`.
     */
    decimalLimit?: number;
    /**
     * Whether or not to allow negative numbers. Defaults to `true`.
     */
    allowNegative?: boolean;
    /**
     * Whether or not to allow leading zeroes during typing. Defaults to `false`.
     */
    disallowLeadingZeroes?: boolean;
    /**
     * Text added before the value input. Can also be a function that receives the value and returns the text.
     */
    prefix?: string | ((value: number) => string);
    /**
     * Text added after the value input. Can also be a function that receives the value and returns the text.
     */
    suffix?: string | ((value: number) => string);
    /**
     * Validation for inclusive minimum number value (greater than or equal). Defaults to `Number.MIN_SAFE_INTEGER`.
     */
    minimum?: number;
    /**
     * Validation for inclusive maximum number value (less than or equal). Defaults to `Number.MAX_SAFE_INTEGER`.
     */
    maximum?: number;
    /**
     * Validation for exclusive minimum number value (greater than).
     */
    exclusiveMinimum?: number;
    /**
     * Validation for exclusive maximum number value (less than).
     */
    exclusiveMaximum?: number;
    /**
     * Validation that requires the number to be a multiple of a given value.
     */
    multipleOf?: number;
    /**
     * The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default`. Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).
     */
    size?: InputSize;
    /**
     * `false` for no width (use browser default), `small`, `medium` or `large` for predefined standard widths, `stretch` to fill available width. You can also set a custom width `{number}rem`.
     */
    width?: FieldBlockWidth;
    /**
     * Lateral alignment of contents of input field, one of `left` (default), `center`, or `right`.
     */
    align?: InputAlign;
    /**
     * Show buttons that increase/decrease the value by the step amount.
     */
    showStepControls?: boolean;
    /** Text showing in place of the value if no value is given. */
    placeholder?: string;
    /**
     * Will be called when a key is pressed while the input has focus. Call `event.preventDefault()` to keep the key from being typed, e.g. to set the value with a keyboard shortcut. Check `event.metaKey` and `event.ctrlKey` to leave browser shortcuts alone. With `showStepControls`, the arrow keys step the value before it is called.
     */
    onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
};
declare function NumberComponent(props: FieldNumberProps): import("react").JSX.Element;
export default NumberComponent;
