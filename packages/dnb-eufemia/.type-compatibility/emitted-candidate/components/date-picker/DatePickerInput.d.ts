/**
 * Web DatePicker Component
 *
 */
import type { ChangeEvent, FocusEvent, HTMLProps, MouseEvent } from 'react';
import type { ButtonProps } from '../Button';
import type { InputElement, InputSize } from '../Input';
import type { FormStatusBaseProps } from '../FormStatus';
import type { SkeletonShow } from '../Skeleton';
import type { DatePickerReturnObject } from './DatePickerProvider';
import type { DatePickerProps } from './DatePicker';
type DatePickerInputProps = Omit<HTMLProps<HTMLInputElement>, 'children' | 'ref' | 'value' | 'size' | 'onFocus' | 'onBlur' | 'onSubmit' | 'label'> & FormStatusBaseProps & {
    maskOrder?: DatePickerProps['maskOrder'];
    maskPlaceholder?: DatePickerProps['maskPlaceholder'];
    separatorRegExp?: RegExp;
    submitProps?: Record<string, unknown>;
    isRange?: boolean;
    /**
     * The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default` / `null`.
     */
    size?: InputSize;
    /**
     * Gives you the possibility to use a plain/vanilla `<input />` HTML element by defining it as a string `inputElement="input"`, a React element, or a render function `inputElement={(internalProps) => (<Return />)}`. Can also be used in circumstances where the masked input should not be used, e.g. in testing environments. Defaults to custom masked input.
     */
    inputElement?: InputElement;
    /**
     * If set to `true`, an overlaying skeleton with animation will be shown.
     */
    skeleton?: SkeletonShow;
    /**
     * To open the date-picker by default. Defaults to `false`.
     */
    open?: boolean;
    showInput?: boolean;
    onSubmit?: (event: MouseEvent<HTMLButtonElement>) => void;
    onChange?: (event: DatePickerReturnObject<ChangeEvent<HTMLInputElement>>) => void;
    /**
     * Will be called once the input gets focus.
     */
    onFocus?: (event: DatePickerReturnObject<FocusEvent<HTMLInputElement>>) => void;
    /**
     * Will be called once the input loses focus.
     */
    onBlur?: (event: DatePickerReturnObject<FocusEvent<HTMLInputElement>>) => void;
    triggerProps?: Partial<Pick<ButtonProps, 'variant' | 'text' | 'icon' | 'iconPosition' | 'size'>>;
    /** @internal */
    _omitInputShellClass?: boolean;
};
export type DatePickerInvalidDates = {
    invalidDate?: string;
    invalidStartDate?: string;
    invalidEndDate?: string;
};
declare function DatePickerInput(externalProps: DatePickerInputProps): import("react").JSX.Element;
export default DatePickerInput;
