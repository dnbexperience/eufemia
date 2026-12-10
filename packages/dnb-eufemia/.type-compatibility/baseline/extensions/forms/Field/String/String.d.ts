import type { HTMLAttributes, KeyboardEventHandler, RefObject } from 'react';
import type { InputProps } from '../../../../components/input/Input';
import type { InputMaskedProps } from '../../../../components/InputMasked';
import type { TextareaProps } from '../../../../components/Textarea';
import type { FieldBlockWidth } from '../../FieldBlock';
import type { TextCounterProps } from '../../../../fragments/TextCounter';
import type { FieldProps } from '../../types';
export type FieldStringProps = FieldProps<string, undefined | string> & {
    /**
     * True to be able to write in multiple lines (switching from input-element to textarea-element).
     */
    multiline?: boolean;
    /**
     * Class name set on the `<input>` DOM element.
     */
    inputClassName?: string;
    /**
     * By providing a `React.Ref` we can get the internally used input element (DOM).
     */
    ref?: RefObject<HTMLInputElement | HTMLTextAreaElement>;
    /**
     * `false` for no width (use browser default), `small`, `medium` or `large` for predefined standard widths, `stretch` to fill available width. You can also set a custom width `{number}rem`.
     */
    width?: FieldBlockWidth;
    /**
     * The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default` / `null`. Also, if you define a number like `size={2}` then it will be forwarded as the input element attribute. Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).
     */
    size?: InputProps['size'] | TextareaProps['size'];
    /**
     * Set to `true` in case the `placeholder` has to be kept during focus. By default, the placeholder disappears on focus.
     */
    keepPlaceholder?: InputProps['keepPlaceholder'];
    /**
     * Validation for minimum length of the text (number of characters).
     */
    minLength?: number;
    /**
     * Validation for maximum length of the text (number of characters).
     */
    maxLength?: number;
    /**
     * Validation based on regex pattern.
     */
    pattern?: string;
    /** HTML input type attribute, e.g. `text`, `password`, `search`. Defaults to `text`. */
    type?: InputProps['type'];
    /**
     * Defines the text alignment of the input. Can be `left`, `right` or `center`. Defaults to `left`.
     */
    align?: InputProps['align'];
    /**
     * If set to `true`, then the whole input value gets selected on the entry focus. A second click will place the cursor on the wanted position.
     */
    selectAll?: InputProps['selectAll'];
    /** If `true`, shows a clear button inside the input. */
    clear?: boolean;
    /**
     * Input mask, in the same format as the `mask` property of [InputMasked](/web/components/input-masked/properties).
     */
    mask?: InputMaskedProps['mask'];
    /** If `true`, allows typing beyond the defined mask boundaries. */
    allowOverflow?: InputMaskedProps['allowOverflow'];
    /**
     * For icon at the left side of the text input. Only one of `leftIcon` or `rightIcon` can be used at the same time.
     */
    leftIcon?: string;
    /**
     * For icon at the right side of the text input. Only one of `leftIcon` or `rightIcon` can be used at the same time.
     */
    rightIcon?: string;
    /**
     * Accepts a React element which will show up where the "submit button" would do.
     */
    submitElement?: InputProps['submitElement'];
    /**
     * When set to `true`, it will capitalize the first letter of every word, transforming the rest to lower case.
     */
    capitalize?: boolean;
    /**
     * When `true`, it will trim leading and trailing whitespaces on blur, triggering `onChange` if the value changes.
     */
    trim?: boolean;
    /**
     * To be used together with `multiline`. Set how many rows of text can be shown by default. Defaults to `2`.
     */
    rows?: TextareaProps['rows'];
    /**
     * To be used together with `multiline`. Set how many rows of text can be shown at max. Defaults to `6`.
     */
    autoResizeMaxRows?: TextareaProps['autoResizeMaxRows'];
    /**
     * To be used together with `multiline`. Set true to expand when writing longer texts. Defaults to `true`.
     */
    autoResize?: TextareaProps['autoResize'];
    /**
     * To be used together with `multiline`. Hide the resize handle and prevent users from manually resizing the field. The handle is hidden automatically on touch-primary devices. Defaults to `false`.
     */
    hideResizeHandle?: TextareaProps['hideResizeHandle'];
    /**
     * To be used together with `multiline`. Use a number to define the displayed max length e.g. `40` or `{ max: 40, variant: 'down' }`. When the max length is exceeded, the field shows the error state together with the counter message. Use `maxLength` to validate the length, so an error message is shown on blur or submit.
     */
    characterCounter?: Omit<TextCounterProps, 'text'> | number;
    /**
     * For HTML [autocomplete](https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/autocomplete) attributes.
     */
    autoComplete?: HTMLInputElement['autocomplete'];
    /**
     * Define an [inputmode](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inputmode).
     */
    inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
    /** Controls browser autocorrect behavior. */
    autoCorrect?: HTMLAttributes<HTMLInputElement>['autoCorrect'];
    /** Controls browser spell-checking behavior. */
    spellCheck?: HTMLAttributes<HTMLInputElement>['spellCheck'];
    /** If `true`, the input receives focus when the component mounts. */
    autoFocus?: HTMLAttributes<HTMLInputElement>['autoFocus'];
    /** Controls text auto-capitalization on touch devices. */
    autoCapitalize?: HTMLAttributes<HTMLInputElement>['autoCapitalize'];
    /**
     * Will be called when a key is pressed while the input has focus. Call `event.preventDefault()` to keep the key from being typed, e.g. to set the value with a keyboard shortcut. Check `event.metaKey` and `event.ctrlKey` to leave browser shortcuts alone.
     */
    onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
};
declare function StringComponent(props: FieldStringProps): import("react").JSX.Element;
export default StringComponent;
