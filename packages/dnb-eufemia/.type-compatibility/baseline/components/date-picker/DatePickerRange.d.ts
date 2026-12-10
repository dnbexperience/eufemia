/**
 * Web DatePicker Component
 *
 */
import type { HTMLProps, KeyboardEvent, MouseEvent } from 'react';
import type { DatePickerCalendarProps } from './DatePickerCalendar';
import type { DatePickerChangeEvent } from './DatePickerProvider';
type DatePickerRangeProps = Omit<HTMLProps<HTMLElement>, 'onChange'> & DatePickerCalendarProps & {
    id?: string;
    isRange?: boolean;
    isLink?: boolean;
    isSync?: boolean;
    onlyMonth?: boolean;
    hideNavigation?: boolean;
    onPickerChange?: (event: DatePickerChangeEvent<MouseEvent<HTMLSpanElement> | KeyboardEvent<HTMLTableElement>>) => void;
};
declare function DatePickerRange({ disabled, onPickerChange, ...props }: DatePickerRangeProps): import("react").JSX.Element;
export default DatePickerRange;
