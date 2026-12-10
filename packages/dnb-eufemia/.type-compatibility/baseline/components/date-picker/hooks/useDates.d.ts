import type { DatePickerDateType } from '../DatePickerContext';
export type DatePickerDateProps = {
    date?: DatePickerDateType;
    startDate?: DatePickerDateType;
    endDate?: DatePickerDateType;
    startMonth?: DatePickerDateType;
    endMonth?: DatePickerDateType;
    minDate?: DatePickerDateType;
    maxDate?: DatePickerDateType;
};
type UseDatesOptions = {
    dateFormat: string;
    isRange: boolean;
    rangeSingleCalendar?: boolean;
};
export type DatePickerDates = {
    date?: DatePickerDateType;
    startDate?: Date;
    endDate?: Date;
    minDate?: Date;
    maxDate?: Date;
    startMonth?: Date;
    endMonth?: Date;
};
export default function useDates(dateProps: DatePickerDateProps, { dateFormat, isRange, rangeSingleCalendar, }: UseDatesOptions): {
    readonly dates: DatePickerDates;
    readonly updateDates: (newDates: DatePickerDates, callback?: (dates: DatePickerDates) => void) => void;
    readonly previousDateProps: DatePickerDateProps;
};
export declare function isSameDate(date?: Date, otherDate?: Date): boolean;
export {};
