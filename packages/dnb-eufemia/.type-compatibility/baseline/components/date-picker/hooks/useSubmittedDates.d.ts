import type { DatePickerDates } from './useDates';
export type DatePickerSubmittedDates = Pick<DatePickerDates, 'startDate' | 'endDate'>;
export default function useSubmittedDates(): {
    submittedDatesRef: import("react").RefObject<DatePickerSubmittedDates>;
    setSubmittedDates: (dates: DatePickerSubmittedDates) => void;
};
