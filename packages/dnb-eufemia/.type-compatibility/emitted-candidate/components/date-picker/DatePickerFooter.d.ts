/**
 * Web DatePicker Component
 *
 */
import type { HTMLProps, MouseEvent } from 'react';
import type { DatePickerDates } from './hooks/useDates';
type DatePickerFooterEvent = MouseEvent<HTMLButtonElement> & DatePickerDates & {
    event: MouseEvent<HTMLButtonElement>;
};
type DatePickerFooterProps = Omit<HTMLProps<HTMLElement>, 'onSubmit' | 'onCancel' | 'onReset'> & {
    isRange: boolean;
    onSubmit?: (event: DatePickerFooterEvent) => void;
    onCancel?: (event: DatePickerFooterEvent) => void;
    onReset?: (event: DatePickerFooterEvent) => void;
    submitButtonText?: string;
    cancelButtonText?: string;
    resetButtonText?: string;
};
declare function DatePickerFooter({ isRange, submitButtonText, cancelButtonText, resetButtonText, onSubmit, onCancel, onReset, }: DatePickerFooterProps): import("react").JSX.Element;
export default DatePickerFooter;
