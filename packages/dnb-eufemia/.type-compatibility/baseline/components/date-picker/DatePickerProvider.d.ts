/**
 * Web DatePicker Provider
 *
 */
import type { ReactNode } from 'react';
import type { DatePickerEventAttributes, DatePickerAllProps } from './DatePicker';
import type { DatePickerContextValue } from './DatePickerContext';
import type { DatePickerDates } from './hooks/useDates';
import type { DatePickerInvalidDates } from './DatePickerInput';
type DatePickerProviderProps = DatePickerAllProps & {
    setReturnObject: (func: DatePickerContextValue['getReturnObject']) => DatePickerContextValue['getReturnObject'];
    hidePicker?: DatePickerContextValue['hidePicker'];
    attributes?: DatePickerEventAttributes;
    children: ReactNode;
};
export type DatePickerChangeEvent<E> = DatePickerDates & DatePickerInvalidDates & {
    nr?: number;
    hidePicker?: boolean;
    event?: E;
};
export type GetReturnObjectParams<E> = DatePickerDates & DatePickerInvalidDates & {
    event?: E;
};
export type DatePickerReturnObject<E> = DatePickerInvalidDates & {
    event?: E;
    attributes?: Record<string, unknown>;
    daysBetween?: number;
    date?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    isValid?: boolean;
    isValidStartDate?: boolean;
    isValidEndDate?: boolean;
};
declare function DatePickerProvider(props: DatePickerProviderProps): import("react").JSX.Element;
export default DatePickerProvider;
